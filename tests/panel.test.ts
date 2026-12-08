// Ölçüm panelinin hesabı (worker/src/summary.ts): zaman aralığı ve sorgu satırlarından panel verisi.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    ALL_TIME,
    DEFAULT_DAYS,
    END_REASONS,
    MAX_DAYS,
    parseDays,
    rangeOf,
    summarize,
    type QueryRows
} from '../worker/src/summary.ts';

// 8 Aralık 2026, 23:00 Türkiye saati.
const NOW = Date.parse('2026-12-08T20:00:00Z');

// Hiç kayıt yokken D1'in döndürdüğü satırlar: COUNT 0, SUM ve AVG null.
const NO_ROWS: QueryRows = {
    rooms: [{ rooms: 0, roomsWithMatch: null }],
    matches: [{ matches: 0, ended: null, halfDone: null, avgMatchMs: null }],
    devices: [],
    feedback: [{ ratingAvg: null, ratingCount: 0, feedbackCount: 0 }],
    roomDays: [],
    matchDays: [],
    legs: [],
    votes: [],
    rounds: [],
    layouts: [],
    endReasons: [],
    ratings: [],
    recent: []
};
const rowsWith = (rows: Partial<QueryRows>): QueryRows => ({ ...NO_ROWS, ...rows });
const lastWeek = (rows: Partial<QueryRows>) => summarize(rowsWith(rows), { days: 7, withBots: false, now: NOW });
const allTime = (rows: Partial<QueryRows>) => summarize(rowsWith(rows), { days: ALL_TIME, withBots: false, now: NOW });

test('gun verilmezse varsayılan aralık, 0 bütün zamanlar', () => {
    assert.equal(parseDays(null), DEFAULT_DAYS);
    assert.equal(parseDays('0'), ALL_TIME);
    assert.equal(parseDays('7'), 7);
    assert.equal(parseDays(String(MAX_DAYS)), MAX_DAYS);
});

test('Bozuk, negatif ya da çok büyük gun geçersizdir; bütün zamanlara dönmez', () => {
    for (const given of ['', 'abc', '-5', '1.5', '7gün', String(MAX_DAYS + 1)]) {
        assert.equal(parseDays(given), null, given);
    }
});

test('Aralık bugün dahil son N gündür ve ilk günün Türkiye saatiyle gece yarısında başlar', () => {
    assert.deepEqual(rangeOf(7, NOW), { since: Date.parse('2026-12-01T21:00:00Z'), firstDay: '2026-12-02' });
});

test("Günü Türkiye saati belirler: UTC 22:30 Türkiye'de ertesi gündür", () => {
    assert.deepEqual(rangeOf(1, Date.parse('2026-12-08T22:30:00Z')), {
        since: Date.parse('2026-12-08T21:00:00Z'),
        firstDay: '2026-12-09'
    });
});

test('Bütün zamanlarda alt sınır yok, ilk gün veriden gelir', () => {
    assert.deepEqual(rangeOf(ALL_TIME, NOW), { since: 0, firstDay: null });
});

test('Kayıt yokken sayılar sıfır, ortalamalar boş', () => {
    assert.deepEqual(lastWeek({}).kpi, {
        rooms: 0,
        roomsWithMatch: 0,
        matches: 0,
        ended: 0,
        halfDone: 0,
        avgMatchMs: null,
        devices: 0,
        ratingAvg: null,
        ratingCount: 0,
        feedbackCount: 0
    });
});

test('Günlük grafik seçili aralığın her gününü gösterir; kaydı olmayan gün sıfırdır', () => {
    const daily = lastWeek({ roomDays: [{ day: '2026-12-04', n: 2 }], matchDays: [{ day: '2026-12-08', n: 1 }] }).daily;
    assert.deepEqual(daily, [
        { day: '2026-12-02', rooms: 0, matches: 0 },
        { day: '2026-12-03', rooms: 0, matches: 0 },
        { day: '2026-12-04', rooms: 2, matches: 0 },
        { day: '2026-12-05', rooms: 0, matches: 0 },
        { day: '2026-12-06', rooms: 0, matches: 0 },
        { day: '2026-12-07', rooms: 0, matches: 0 },
        { day: '2026-12-08', rooms: 0, matches: 1 }
    ]);
});

test('Kısmi ilk gün yok: grafiğin ilk günü sorguların başladığı gündür', () => {
    const { since, firstDay } = rangeOf(7, NOW);
    assert.equal(lastWeek({}).daily[0].day, firstDay);
    assert.equal(since, Date.parse(`${firstDay}T00:00:00+03:00`));
});

test('Bütün zamanlarda grafik ilk kaydın gününden bugüne uzanır', () => {
    const daily = allTime({ roomDays: [{ day: '2026-12-06', n: 1 }], matchDays: [{ day: '2026-12-07', n: 1 }] }).daily;
    assert.deepEqual(
        daily.map(({ day }) => day),
        ['2026-12-06', '2026-12-07', '2026-12-08']
    );
});

test('Bütün zamanlarda kayıt yoksa grafik boştur', () => {
    assert.deepEqual(allTime({}).daily, []);
});

test('Saati ileri cihazın gelecekteki kaydı grafiğe çizilmez', () => {
    const daily = lastWeek({ roomDays: [{ day: '2027-01-15', n: 1 }] }).daily;
    assert.equal(daily.at(-1)?.day, '2026-12-08');
    assert.equal(
        daily.reduce((sum, { rooms }) => sum + rooms, 0),
        0
    );
});

test('Her puan gösterilir; hiç verilmeyen puan sıfırdır', () => {
    assert.deepEqual(lastWeek({ ratings: [{ rating: 4, n: 3 }] }).ratings, [
        { rating: 1, count: 0 },
        { rating: 2, count: 0 },
        { rating: 3, count: 0 },
        { rating: 4, count: 3 },
        { rating: 5, count: 0 }
    ]);
});

test("Tur Süresi dağılımı 5 sn'lik kovalardır; son kova açık uçludur ve uzun Turları toplar", () => {
    const rounds = lastWeek({
        rounds: [
            { ms: 4_999, size: 2 },
            { ms: 115_000, size: 2 },
            { ms: 600_000, size: 3 }
        ]
    }).rounds;
    assert.equal(rounds.bucketS, 5);
    assert.deepEqual(rounds.hist[0], { fromS: 0, toS: 5, count: 1 });
    assert.deepEqual(rounds.hist.at(-1), { fromS: 115, toS: null, count: 2 });
});

test('Tur Süresinin ortancası Takım büyüklüğüne göre, küçükten büyüğe', () => {
    const rounds = lastWeek({
        rounds: [
            { ms: 30_000, size: 3 },
            { ms: 10_000, size: 2 },
            { ms: 20_000, size: 2 }
        ]
    }).rounds;
    assert.deepEqual(rounds.bySize, [
        { size: 2, rounds: 2, medianMs: 15_000 },
        { size: 3, rounds: 1, medianMs: 30_000 }
    ]);
});

test('Bot cihazları tekil cihaz sayısına girmez; Botlu Maçlar istenince girer', () => {
    const devices = [{ id: 'mxf4jg143wskfeoh' }, { id: 'bot-mxehasvc9dhfncf6' }, { id: 'bot-mxehasvcmtunfneh' }];
    assert.equal(lastWeek({ devices }).kpi.devices, 1);
    assert.equal(summarize(rowsWith({ devices }), { days: 7, withBots: true, now: NOW }).kpi.devices, 3);
});

test('Mini Oyunun Etap Süresi yalnızca tamamlanan Etaplardan; kesilme ve kopma bütün Etaplara oranlanır', () => {
    const [stroop] = lastWeek({
        legs: [
            { game: 'StroopPrototype', result: 'completed', ms: 10_000 },
            { game: 'StroopPrototype', result: 'completed', ms: 20_000 },
            { game: 'StroopPrototype', result: 'round_over', ms: 90_000 },
            { game: 'StroopPrototype', result: 'disconnected', ms: 1_000 }
        ],
        votes: [{ game: 'StroopPrototype', up: 2, down: 1 }]
    }).miniGames;
    assert.deepEqual(stroop, {
        game: 'StroopPrototype',
        legs: 4,
        completed: 2,
        p25Ms: 12_500,
        medianMs: 15_000,
        p75Ms: 17_500,
        roundOverPct: 25,
        disconnectedPct: 25,
        up: 2,
        down: 1
    });
});

test('Yalnızca oy alan Mini Oyun da listelenir; Mini Oyunlar en yavaştan en hızlıya', () => {
    const games = lastWeek({
        legs: [
            { game: 'Hizli', result: 'completed', ms: 5_000 },
            { game: 'Yavas', result: 'completed', ms: 50_000 }
        ],
        votes: [{ game: 'Oylanan', up: 1, down: 0 }]
    }).miniGames;
    assert.deepEqual(
        games.map(({ game, legs }) => [game, legs]),
        [
            ['Yavas', 1],
            ['Hizli', 1],
            ['Oylanan', 0]
        ]
    );
});

test('Panel sayfası her Maç bitiş nedeninin adını bilir', () => {
    const html = readFileSync(new URL('../worker/src/panel.html', import.meta.url), 'utf8');
    const reasonLabels = html.match(/const REASONS = \{([^}]*)\}/)?.[1] ?? '';
    for (const reason of END_REASONS) assert.match(reasonLabels, new RegExp(`\\b${reason}:`), reason);
});
