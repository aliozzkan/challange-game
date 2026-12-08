// Ölçüm panelinin hesabı: zaman aralığı ve sorgu satırlarından panel verisi (panel.ts sorguları çalıştırır).
// D1'e ve isteğe dokunmaz; testler yükleyebilsin diye panel.ts'ten ayrı.

import { isBotDevice, MATCH_END_REASONS, RATINGS, type LegResult } from '../../src/shared/measure.ts';

export const ALL_TIME = 0;
export const DEFAULT_DAYS = 30;
export const MAX_DAYS = 3650;

/** Günler Türkiye saatine göre sayılır (UTC+3, yaz saati yok). */
export const TZ_HOURS = 3;
const SECOND_MS = 1000;
const SECONDS_PER_HOUR = 3600;
const HOURS_PER_DAY = 24;
const HOUR_MS = SECONDS_PER_HOUR * SECOND_MS;
const DAY_MS = HOURS_PER_DAY * HOUR_MS;
const TZ_OFFSET_MS = TZ_HOURS * HOUR_MS;

const ONGOING_HOURS = 3;
/** Bitiş kaydı olmayan Maç bu süreden eskiyse "yarım kaldı", daha yeniyse "sürüyor" sayılır. */
export const ONGOING_MS = ONGOING_HOURS * HOUR_MS;
const PERCENT = 100;
const QUARTILE = { first: 0.25, median: 0.5, third: 0.75 };
export const HALF_DONE = 'half_done';
export const ONGOING = 'ongoing';
/** Panelin gösterdiği Maç bitiş nedenleri: kaydedilenler ve bitiş kaydı olmayanlar için HALF_DONE, ONGOING. */
export const END_REASONS = [...MATCH_END_REASONS, HALF_DONE, ONGOING] as const;
export type EndReason = (typeof END_REASONS)[number];

const ROUND_BUCKET_S = 5;
// Son kova açık uçludur: (ROUND_BUCKETS - 1) × ROUND_BUCKET_S saniye ve üstü.
const ROUND_BUCKETS = 24;

/** Türkiye saatine göre gün: 'YYYY-MM-DD'. */
export type Day = string;
const DAY_LENGTH = 'YYYY-MM-DD'.length;
type DayCount = { day: Day; n: number };

/**
 * panel.ts'teki sorguların satırları, sorgu adıyla. Toplam sorguları (rooms, matches, feedback) tek satır döndürür;
 * hiç kayıt yokken COUNT 0, SUM ve AVG null'dır. devices: aralıkta Oda kuran ya da Odaya katılan tekil cihazlar.
 */
export type QueryRows = {
    rooms: [{ rooms: number; roomsWithMatch: number | null }];
    matches: [{ matches: number; ended: number | null; halfDone: number | null; avgMatchMs: number | null }];
    devices: { id: string }[];
    feedback: [{ ratingAvg: number | null; ratingCount: number; feedbackCount: number }];
    roomDays: DayCount[];
    matchDays: DayCount[];
    legs: { game: string; result: LegResult; ms: number }[];
    votes: { game: string; up: number; down: number }[];
    rounds: { ms: number; size: number }[];
    layouts: { teams: number; size: number; n: number }[];
    endReasons: { reason: EndReason; n: number }[];
    ratings: { rating: number; n: number }[];
    recent: { at: number; kind: string; rating: number | null; text: string; version: string }[];
};

/** Panelin `gun` parametresi: yoksa DEFAULT_DAYS. ALL_TIME (0) ile MAX_DAYS arası tam sayı değilse null. */
export function parseDays(param: string | null): number | null {
    if (param === null) return DEFAULT_DAYS;
    if (!/^\d+$/.test(param)) return null;
    const days = Number(param);
    return days <= MAX_DAYS ? days : null;
}

/**
 * Seçili aralık: bugün dahil son `days` gün. since, ilk günün (firstDay) Türkiye saatiyle gece yarısıdır; sorgular
 * since'ten, günlük grafik firstDay'den başladığı için ikisi aynı kayıtları kapsar. ALL_TIME'da alt sınır yoktur ve
 * firstDay null'dır (grafik ilk kayıttan başlar).
 */
export function rangeOf(days: number, now: number): { since: number; firstDay: Day | null } {
    if (days === ALL_TIME) return { since: 0, firstDay: null };
    const firstDay = dayOf(now - (days - 1) * DAY_MS);
    return { since: startOf(firstDay), firstDay };
}

/**
 * Sorgu satırlarından panel verisi. withBots false ise bot cihazları tekil cihaz sayısına girmez (botlu Maçları
 * sorgular zaten süzer).
 */
export function summarize(rows: QueryRows, options: { days: number; withBots: boolean; now: number }) {
    const { days, withBots, now } = options;
    const [rooms] = rows.rooms;
    const [matches] = rows.matches;
    const [feedback] = rows.feedback;
    return {
        range: { days, withBots },
        kpi: {
            rooms: rooms.rooms,
            roomsWithMatch: rooms.roomsWithMatch ?? 0,
            matches: matches.matches,
            ended: matches.ended ?? 0,
            halfDone: matches.halfDone ?? 0,
            avgMatchMs: matches.avgMatchMs,
            devices: rows.devices.filter(({ id }) => withBots || !isBotDevice(id)).length,
            ratingAvg: feedback.ratingAvg,
            ratingCount: feedback.ratingCount,
            feedbackCount: feedback.feedbackCount
        },
        daily: dailySeries(rows, chartStart(rows, days, now), dayOf(now)),
        miniGames: miniGameStats(rows.legs, rows.votes),
        rounds: roundStats(rows.rounds),
        layouts: rows.layouts.map(({ teams, size, n }) => ({ teams, size, count: n })),
        endReasons: rows.endReasons.map(({ reason, n }) => ({ reason, count: n })),
        ratings: RATINGS.map(rating => ({ rating, count: rows.ratings.find(r => r.rating === rating)?.n ?? 0 })),
        recent: rows.recent
    };
}

function chartStart(rows: QueryRows, days: number, now: number): Day | null {
    const { firstDay } = rangeOf(days, now);
    if (firstDay !== null) return firstDay;
    const firstRecordDay = [...rows.roomDays, ...rows.matchDays].map(({ day }) => day).sort()[0];
    if (firstRecordDay === undefined) return null;
    // Saati yanlış eski bir kayıt grafiği on yıllarca uzatmasın.
    const oldestDrawnDay = dayOf(now - (MAX_DAYS - 1) * DAY_MS);
    return firstRecordDay > oldestDrawnDay ? firstRecordDay : oldestDrawnDay;
}

// Kaydı olmayan günler 0'dır. Bugünden sonraki günlere ait kayıtlar (saati ileri cihaz) çizilmez.
function dailySeries(rows: QueryRows, firstDay: Day | null, today: Day) {
    const daily: { day: Day; rooms: number; matches: number }[] = [];
    if (firstDay === null) return daily;
    const roomsOn = new Map(rows.roomDays.map(({ day, n }) => [day, n]));
    const matchesOn = new Map(rows.matchDays.map(({ day, n }) => [day, n]));
    for (let at = startOf(firstDay); dayOf(at) <= today; at += DAY_MS) {
        const day = dayOf(at);
        daily.push({ day, rooms: roomsOn.get(day) ?? 0, matches: matchesOn.get(day) ?? 0 });
    }
    return daily;
}

type GameLegs = { legs: number; completedMs: number[]; roundOver: number; disconnected: number };
const noLegs = (): GameLegs => ({ legs: 0, completedMs: [], roundOver: 0, disconnected: 0 });

// Etap Süresi yalnızca tamamlanan Etaplardan; kesilme ve kopma oranı bütün Etaplardan.
function miniGameStats(legs: QueryRows['legs'], votes: QueryRows['votes']) {
    const games = new Map<string, GameLegs>();
    const legsOf = (game: string) => {
        if (!games.has(game)) games.set(game, noLegs());
        return games.get(game)!;
    };
    legs.forEach(({ game, result, ms }) => {
        const stats = legsOf(game);
        stats.legs++;
        if (result === 'completed') stats.completedMs.push(ms);
        else if (result === 'round_over') stats.roundOver++;
        else stats.disconnected++;
    });
    votes.forEach(({ game }) => legsOf(game));
    const percentOfLegs = (count: number, total: number) => (total ? Math.round((PERCENT * count) / total) : null);
    return [...games]
        .map(([game, stats]) => {
            const sorted = stats.completedMs.sort((a, b) => a - b);
            const vote = votes.find(v => v.game === game);
            return {
                game,
                legs: stats.legs,
                completed: sorted.length,
                p25Ms: quantile(sorted, QUARTILE.first),
                medianMs: quantile(sorted, QUARTILE.median),
                p75Ms: quantile(sorted, QUARTILE.third),
                roundOverPct: percentOfLegs(stats.roundOver, stats.legs),
                disconnectedPct: percentOfLegs(stats.disconnected, stats.legs),
                up: vote?.up ?? 0,
                down: vote?.down ?? 0
            };
        })
        .sort((a, b) => (b.medianMs ?? -1) - (a.medianMs ?? -1));
}

// Tur Süresi dağılımı ve Takım büyüklüğüne (= Turdaki Etap sayısı) göre ortanca.
function roundStats(rounds: QueryRows['rounds']) {
    const lastBucket = ROUND_BUCKETS - 1;
    const hist = Array.from({ length: ROUND_BUCKETS }, (_, i) => ({
        fromS: i * ROUND_BUCKET_S,
        toS: i === lastBucket ? null : (i + 1) * ROUND_BUCKET_S,
        count: 0
    }));
    const msBySize = new Map<number, number[]>();
    rounds.forEach(({ ms, size }) => {
        hist[Math.min(lastBucket, Math.floor(ms / SECOND_MS / ROUND_BUCKET_S))].count++;
        if (msBySize.has(size)) msBySize.get(size)!.push(ms);
        else msBySize.set(size, [ms]);
    });
    const bySize = [...msBySize]
        .sort(([a], [b]) => a - b)
        .map(([size, list]) => {
            const sorted = list.sort((a, b) => a - b);
            return { size, rounds: sorted.length, medianMs: quantile(sorted, QUARTILE.median) };
        });
    return { count: rounds.length, bucketS: ROUND_BUCKET_S, hist, bySize };
}

// Doğrusal aradeğerlemeli yüzdelik; sorted küçükten büyüğe sıralı olmalı.
function quantile(sorted: number[], q: number): number | null {
    if (sorted.length === 0) return null;
    const at = (sorted.length - 1) * q;
    const low = Math.floor(at);
    return Math.round(sorted[low] + (sorted[Math.ceil(at)] - sorted[low]) * (at - low));
}

function dayOf(ms: number): Day {
    return new Date(ms + TZ_OFFSET_MS).toISOString().slice(0, DAY_LENGTH);
}

function startOf(day: Day): number {
    return Date.parse(`${day}T00:00:00Z`) - TZ_OFFSET_MS;
}
