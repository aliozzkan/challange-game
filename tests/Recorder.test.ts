// Kayıt üretici (Recorder): Odanın art arda gelen hâllerinden Oda, Maç, Tur ve Etap kayıtlarını çıkarır.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Recorder } from '../src/game/online/Recorder.ts';
import { RoomState } from '../src/game/online/RoomState.ts';
import { parseRecord, type MeasureRecord } from '../src/shared/measure.ts';
import { matchOf } from './fixtures.ts';

// Sözleşme testi: Recorder'ın ürettiği her kayıt Worker'ın kabul ettiği biçimdedir. Her senaryonun bütün
// çıktıları buradan geçer. Testler kayıtların alanlarına türüne bakmadan erişir.
type AnyRecord = MeasureRecord & Record<string, unknown>;
function accepted(records: MeasureRecord[]): AnyRecord[] {
    records.forEach(record => assert.deepEqual(parseRecord(JSON.parse(JSON.stringify(record))), { record }));
    return records;
}

// İki Takım (Kırmızı 0, Mavi 1), Takım başına iki Oyuncu. Peer kimlikleri p1..p4, cihaz kimlikleri d1..d4.
// Maç Odadan ayrı kurulur (RoomState.startMatch ile değil): Oyuncuların bağlantısı birlikte kopabilsin diye
// (leave). Oda yalnızca katılma ve ayrılma kayıtları içindir.
function setup({
    teams = [
        ['p1', 'p2'],
        ['p3', 'p4']
    ],
    target = 2,
    durationMin = null as number | null,
    bots = [] as string[]
} = {}) {
    const devices: Record<string, string> = { owner: 'd0', p1: 'd1', p2: 'd2', p3: 'd3', p4: 'd4' };
    const recorder = new Recorder({
        roomId: 'room1',
        version: 'v1',
        countdownMs: 3000,
        deviceOf: peer => devices[peer] ?? `d-${peer}`
    });
    const room = new RoomState({ id: 'owner', name: 'owner' });
    let fixture: ReturnType<typeof matchOf> | null = null;
    let now = 1_800_000_000_000;

    const snapshot = () => ({ ...room.snapshot(), match: fixture?.match.snapshot() ?? null });
    // Oda yalnızca Oda Sahibiyle açılır; diğerleri hemen ardından katılır.
    const opened = accepted(recorder.opened('owner', snapshot(), now));
    teams.flat().forEach(id => room.add({ id, name: id, bot: bots.includes(id) }));
    const joined = accepted(recorder.observe(snapshot(), now));
    return {
        opened,
        joined,
        room,
        tick: (ms: number) => {
            now += ms;
            return now;
        },
        get now() {
            return now;
        },
        /** Maç Tur Açılışıyla başlar; race true ise Tur Açılışı hemen biter ve yarış başlar. */
        start({ race = true } = {}) {
            fixture = matchOf(teams, { target, durationMin });
            const records = accepted(recorder.observe(snapshot(), now));
            if (race) {
                fixture.match.beginRace();
                recorder.observe(snapshot(), now);
            }
            return records;
        },
        get match() {
            return fixture!.match;
        },
        /** Oyuncular Odadan birlikte ayrılır: Maç ayrılışları ancak hepsinin bağlantısı koptuktan sonra görür. */
        leave(...ids: string[]) {
            ids.forEach(id => {
                room.remove(id);
                fixture!.online.delete(id);
            });
            ids.forEach(id => fixture!.match.playerLeft(id));
        },
        observe: () => accepted(recorder.observe(snapshot(), now)),
        closed: () => accepted(recorder.closed(now)),
        recorder
    };
}

// Oyuncunun Odaya katılma/ayrılma kayıtları dışındakiler.
const raceOnly = (records: AnyRecord[]) => records.filter(r => !r.type.startsWith('player_'));

test('Maç başlayınca Takımlar cihaz kimlikleriyle kaydedilir', () => {
    const s = setup();
    const records = s.start();
    assert.deepEqual(records, [
        {
            type: 'match_started',
            match: s.match.id,
            room: 'room1',
            at: s.now,
            teams: [
                { team: 0, players: ['d1', 'd2'] },
                { team: 1, players: ['d3', 'd4'] }
            ],
            targetScore: 2,
            hasBots: 0,
            version: 'v1'
        }
    ]);
});

test('Tamamlanan Etap, Oyuncunun kendi ölçtüğü Etap Süresiyle kaydedilir', () => {
    const s = setup();
    s.start();
    const assignedAt = s.now;
    s.tick(9000);
    s.match.completeLeg('p1', 5800);
    assert.deepEqual(s.observe(), [
        {
            type: 'leg_ended',
            match: s.match.id,
            round: 1,
            leg: 1,
            team: 0,
            player: 'd1',
            miniGame: 'Stroop',
            startedAt: assignedAt,
            legMs: 5800,
            result: 'completed',
            progress: 1 // Turun ilk Etabı: geri sayımı Tur Açılışınınki
        }
    ]);
});

test('Devirden sonraki Etap, Mini Oyunun geri sayımı bitince başlar', () => {
    const s = setup();
    s.start();
    s.tick(5000);
    s.match.completeLeg('p1');
    s.observe();
    const handedAt = s.now;
    s.tick(7000);
    s.match.completeLeg('p2');
    const [record] = s.observe();
    assert.equal(record.player, 'd2');
    assert.equal(record.startedAt, handedAt + 3000);
    assert.equal(record.legMs, 4000);
});

test('Tur bitince Tur kaydı yazılır, diğer Takımın süren Etabı ilerlemesiyle "kesildi" olarak kaydedilir', () => {
    const s = setup();
    s.start();
    const roundStart = s.now;
    s.tick(8000);
    s.match.completeLeg('p1');
    s.observe();
    const blueSince = roundStart; // Mavi'nin ilk Etabı Maç başından beri sürüyor
    s.match.setProgress('p3', 0.4);
    s.observe();
    s.tick(7000);
    s.match.completeLeg('p2');
    const records = s.observe();
    assert.deepEqual(
        records.map(r => [r.type, r.result ?? '']),
        [
            ['leg_ended', 'completed'],
            ['leg_ended', 'round_over'],
            ['round_ended', '']
        ]
    );
    assert.deepEqual(records[1], {
        type: 'leg_ended',
        match: s.match.id,
        round: 1,
        leg: 1,
        team: 1,
        player: 'd3',
        miniGame: 'Stroop',
        startedAt: blueSince,
        legMs: 15000,
        result: 'round_over',
        progress: 0.4
    });
    assert.deepEqual(records[2], {
        type: 'round_ended',
        match: s.match.id,
        round: 1,
        startedAt: roundStart,
        roundMs: 15000,
        winner: 0,
        points: 1
    });
});

test('Etabı oynayan Oyuncu kopunca Etap "koptu" olarak kaydedilir, devralanın süresi devraldığı andan sayılır', () => {
    const s = setup();
    s.start();
    const since = s.now;
    s.match.setProgress('p3', 0.5);
    s.observe();
    s.tick(6000);
    s.leave('p3');
    assert.deepEqual(raceOnly(s.observe()), [
        {
            type: 'leg_ended',
            match: s.match.id,
            round: 1,
            leg: 1,
            team: 1,
            player: 'd3',
            miniGame: 'Stroop',
            startedAt: since,
            legMs: 6000,
            result: 'disconnected',
            progress: 0.5
        }
    ]);

    const takeover = s.now;
    s.tick(10000);
    s.match.completeLeg('p4');
    const [record] = s.observe();
    assert.equal(record.player, 'd4');
    assert.equal(record.result, 'completed');
    assert.equal(record.startedAt, takeover + 3000); // devralan Mini Oyunu geri sayımla açar
});

const ended = (records: AnyRecord[]) => records.find(r => r.type === 'match_ended');

test('Hedef Sayıya ulaşan Takımla biten Maç, bitiş nedeni ve kazananla kaydedilir', () => {
    const s = setup({ teams: [['p1'], ['p3']], target: 1 });
    s.start();
    s.tick(5000);
    s.match.completeLeg('p1');
    assert.deepEqual(ended(s.observe()), {
        type: 'match_ended',
        match: s.match.id,
        at: s.now,
        reason: 'target_reached',
        winner: 0
    });
});

test('Tek Takım kalınca biten Maçta kalan Takım kazanan kaydedilir, onun süren Etabı da kesilir', () => {
    const s = setup({ teams: [['p1'], ['p3']] });
    s.start();
    s.leave('p3');
    const records = raceOnly(s.observe());
    assert.deepEqual(
        records.map(r => [r.type, r.result ?? r.reason]),
        [
            ['leg_ended', 'disconnected'],
            ['leg_ended', 'round_over'],
            ['match_ended', 'last_team']
        ]
    );
    assert.equal(ended(records)!.winner, 0);
});

test('Hiç Takım kalmayınca biten Maç kazanansız kaydedilir', () => {
    const s = setup({ teams: [['p1'], ['p3']] });
    s.start();
    s.leave('p1', 'p3');
    assert.deepEqual(ended(s.observe()), { type: 'match_ended', match: s.match.id, at: s.now, reason: 'no_team' });
});

test('Yeni Turda Etaplar o Turun başladığı andan sayılır', () => {
    const s = setup({ teams: [['p1'], ['p3']], target: 2 });
    s.start();
    s.tick(5000);
    s.match.completeLeg('p1');
    s.observe();
    s.tick(4000); // Tur Sonu
    s.match.startRound();
    assert.deepEqual(s.observe(), []);
    s.tick(5000); // Tur Açılışı
    s.match.beginRace();
    assert.deepEqual(s.observe(), []);
    const round2 = s.now;
    s.tick(6000);
    s.match.completeLeg('p3');
    const records = s.observe();
    assert.deepEqual(
        records.map(r => [r.type, r.team ?? r.winner, r.round, r.startedAt]),
        [
            ['leg_ended', 1, 2, round2], // Mavi bitirdi
            ['leg_ended', 0, 2, round2], // Kırmızı'nınki kesildi
            ['round_ended', 1, 2, round2]
        ]
    );
});

test('Tur Süresi ve Turun ilk Etapları Tur Açılışı bitince, ayrı bir geri sayım olmadan başlar', () => {
    const s = setup({ teams: [['p1'], ['p3']], target: 2 });
    s.start({ race: false });
    s.tick(5000); // Tur Açılışı
    s.match.beginRace();
    s.observe();
    const raceStart = s.now;
    s.tick(6000);
    s.match.completeLeg('p1');
    const records = s.observe();
    assert.deepEqual(
        records.map(r => [r.type, r.startedAt]),
        [
            ['leg_ended', raceStart], // Kırmızı bitirdi
            ['leg_ended', raceStart], // Mavi'ninki kesildi
            ['round_ended', raceStart]
        ]
    );
    assert.equal(records[2].roundMs, 6000);
});

test('Oda açılınca Oda Sahibinin cihazıyla kaydedilir', () => {
    const s = setup({ teams: [['p1'], ['p3']] });
    assert.deepEqual(s.opened, [{ type: 'room_opened', room: 'room1', owner: 'd0', at: s.now, version: 'v1' }]);
});

test('Odaya katılan Oyuncular kaydedilir', () => {
    const s = setup({ teams: [['p1'], ['p3']] });
    assert.deepEqual(s.joined, [
        { type: 'player_joined', room: 'room1', player: 'd1', at: s.now },
        { type: 'player_joined', room: 'room1', player: 'd3', at: s.now }
    ]);
    s.tick(1000);
    s.room.add({ id: 'p9', name: 'p9' });
    assert.deepEqual(s.observe(), [{ type: 'player_joined', room: 'room1', player: 'd-p9', at: s.now }]);
});

test('Odadan ayrılan Oyuncular kaydedilir', () => {
    const s = setup({ teams: [['p1'], ['p3']] });
    s.tick(1000);
    s.room.remove('p1');
    assert.deepEqual(s.observe(), [{ type: 'player_left', room: 'room1', player: 'd1', at: s.now }]);
});

test('Oda kapanınca en kalabalık hâli kaydedilir', () => {
    const s = setup({ teams: [['p1'], ['p3']] });
    s.room.add({ id: 'p9', name: 'p9' });
    s.observe();
    s.room.remove('p9');
    s.room.remove('p1');
    s.observe();
    s.tick(1000);
    assert.deepEqual(s.closed(), [{ type: 'room_closed', room: 'room1', at: s.now, maxPlayers: 4 }]);
});

test('Tur Açılışının bitip yarışın başlaması kayıt üretmez', () => {
    const s = setup();
    s.start({ race: false });
    s.tick(5000);
    s.match.beginRace();
    assert.deepEqual(s.observe(), []);
});

test('Bot Oyuncu içeren Maç işaretlenir', () => {
    const s = setup({ bots: ['p4'] });
    assert.equal(s.start()[0].hasBots, 1);
});

test('Maç Süresi seçiliyse match_started kaydında dakika olarak yer alır', () => {
    const s = setup({ durationMin: 10 });
    const [started] = s.start();
    assert.equal(started.type === 'match_started' && started.matchDurationMin, 10);
});
