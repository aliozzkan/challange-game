// Ölçüm paneli: /panel sayfası ve onun okuduğu /panel/data ucu.
// Veri şifreyle korunur (PANEL_KEY, Cloudflare secret; `npx wrangler secret put PANEL_KEY`).
// Panel yalnızca toplu sayılar ve Geri Bildirim yazılarını gösterir; anonim cihaz kimliklerini göstermez.

import { RATINGS } from '../../src/shared/measure.ts';
import PANEL_HTML from './panel.html';

export interface PanelEnv {
    DB: D1Database;
    PANEL_KEY?: string;
}

const DAY_MS = 24 * 3600 * 1000;
const TZ_HOURS = 3; // günler Türkiye saatine göre
const TZ = `+${TZ_HOURS} hours`;
const TZ_OFFSET_MS = TZ_HOURS * 3600 * 1000;
const ONGOING_MS = 3 * 3600 * 1000; // bitişi olmayan ama 3 saatten yeni Maç "sürüyor" sayılır, "yarım kaldı" değil
const ROUND_BUCKET_S = 5; // Tur Süresi dağılımında kutu genişliği
const ROUND_BUCKETS = 24; // 0–120 sn, sonrası son kutuda
const ALL_TIME = 0;
const MAX_DAYS = 3650;

const PAGE_HEADERS = {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy':
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
};
const JSON_HEADERS = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
};

/** Panel isteğiyse cevabı döndürür, değilse null. */
export async function panel(request: Request, env: PanelEnv): Promise<Response | null> {
    const url = new URL(request.url);
    if (url.pathname !== '/panel' && url.pathname !== '/panel/data') return null;
    if (request.method !== 'GET') return new Response('yalnızca GET', { status: 405 });
    if (url.pathname === '/panel') return new Response(PANEL_HTML, { headers: PAGE_HEADERS });

    if (!env.PANEL_KEY) return new Response('panel kapalı: PANEL_KEY tanımlı değil', { status: 503 });
    if (!(await sameSecret(request.headers.get('Authorization') ?? '', `Bearer ${env.PANEL_KEY}`))) {
        return new Response('şifre yanlış', { status: 401, headers: JSON_HEADERS });
    }

    const days = Math.max(0, Math.min(MAX_DAYS, Number(url.searchParams.get('gun') ?? 30) || ALL_TIME));
    const withBots = url.searchParams.get('bot') === '1';
    return new Response(JSON.stringify(await stats(env.DB, days, withBots, Date.now())), { headers: JSON_HEADERS });
}

// Sabit sürede karşılaştırma: şifre harf harf tahmin edilemesin.
async function sameSecret(given: string, expected: string): Promise<boolean> {
    const encoder = new TextEncoder();
    const [a, b] = await Promise.all([given, expected].map(s => crypto.subtle.digest('SHA-256', encoder.encode(s))));
    return crypto.subtle.timingSafeEqual(a, b);
}

function quantile(sorted: number[], q: number): number | null {
    if (sorted.length === 0) return null;
    const at = (sorted.length - 1) * q;
    const low = Math.floor(at);
    return Math.round(sorted[low] + (sorted[Math.ceil(at)] - sorted[low]) * (at - low));
}

type Row = Record<string, number | string | null>;

async function stats(db: D1Database, days: number, withBots: boolean, now: number) {
    const since = days > 0 ? now - days * DAY_MS : 0;
    const bots = withBots ? 1 : 0;
    // Maç kapsamı: zaman aralığı ve (istenmedikçe) botsuz Maçlar. Tur, Etap ve oylar Maç üzerinden süzülür.
    const matchScope = 'm.started_at >= ?1 AND (m.has_bots = 0 OR ?2 = 1)';
    const q = (sql: string, ...binds: unknown[]) => db.prepare(sql).bind(...binds);

    const results = await db.batch<Row>([
        q(
            `SELECT COUNT(*) AS rooms,
                  SUM(EXISTS (SELECT 1 FROM matches m WHERE m.room_id = r.room_id AND (m.has_bots = 0 OR ?2 = 1))) AS rooms_with_match
           FROM rooms r WHERE r.opened_at >= ?1`,
            since,
            bots
        ),
        q(
            `SELECT COUNT(*) AS matches,
                  SUM(ended_at IS NOT NULL) AS ended,
                  SUM(ended_at IS NULL AND started_at < ?3) AS half_done,
                  AVG(CASE WHEN ended_at IS NOT NULL THEN ended_at - started_at END) AS avg_match_ms
           FROM matches m WHERE ${matchScope}`,
            since,
            bots,
            now - ONGOING_MS
        ),
        q(
            `SELECT COUNT(DISTINCT id) AS devices FROM (
               SELECT owner_id AS id FROM rooms WHERE opened_at >= ?1
               UNION SELECT player_id FROM room_players WHERE joined_at >= ?1
           ) WHERE ?2 = 1 OR id NOT LIKE 'bot-%'`,
            since,
            bots
        ),
        q(
            `SELECT AVG(rating) AS rating_avg, COUNT(rating) AS rating_count, COUNT(*) AS feedback_count
           FROM feedback WHERE received_at >= ?1`,
            since
        ),
        q(
            `SELECT date(opened_at / 1000, 'unixepoch', '${TZ}') AS day, COUNT(*) AS n FROM rooms
           WHERE opened_at >= ?1 GROUP BY day`,
            since
        ),
        q(
            `SELECT date(started_at / 1000, 'unixepoch', '${TZ}') AS day, COUNT(*) AS n FROM matches m
           WHERE ${matchScope} GROUP BY day`,
            since,
            bots
        ),
        q(
            `SELECT l.mini_game AS game, l.result AS result, l.leg_ms AS ms FROM legs l
           JOIN matches m USING (match_id) WHERE ${matchScope}`,
            since,
            bots
        ),
        q(
            `SELECT v.mini_game AS game, SUM(v.vote = 1) AS up, SUM(v.vote = -1) AS down FROM minigame_votes v
           JOIN matches m USING (match_id) WHERE ${matchScope} GROUP BY v.mini_game`,
            since,
            bots
        ),
        q(
            `SELECT r.round_ms AS ms, m.players_per_team AS size FROM rounds r
           JOIN matches m USING (match_id) WHERE ${matchScope}`,
            since,
            bots
        ),
        q(
            `SELECT team_count AS teams, players_per_team AS size, COUNT(*) AS n FROM matches m
           WHERE ${matchScope} GROUP BY teams, size ORDER BY n DESC`,
            since,
            bots
        ),
        q(
            `SELECT CASE WHEN end_reason IS NOT NULL THEN end_reason
                       WHEN started_at < ?3 THEN 'half_done' ELSE 'ongoing' END AS reason, COUNT(*) AS n
           FROM matches m WHERE ${matchScope} GROUP BY reason ORDER BY n DESC`,
            since,
            bots,
            now - ONGOING_MS
        ),
        q(
            `SELECT rating, COUNT(*) AS n FROM feedback WHERE received_at >= ?1 AND rating IS NOT NULL GROUP BY rating`,
            since
        ),
        q(
            `SELECT received_at AS at, kind, rating, body AS text, version FROM feedback
           WHERE received_at >= ?1 AND body IS NOT NULL ORDER BY received_at DESC LIMIT 50`,
            since
        )
    ]);
    const [
        roomsRow,
        matchesRow,
        devicesRow,
        ratingRow,
        roomDays,
        matchDays,
        legs,
        votes,
        rounds,
        layouts,
        reasons,
        ratings,
        recent
    ] = results.map(r => r.results);

    const kpi = { ...roomsRow[0], ...matchesRow[0], ...devicesRow[0], ...ratingRow[0] };
    return {
        range: { days, withBots },
        kpi: {
            rooms: kpi.rooms ?? 0,
            roomsWithMatch: kpi.rooms_with_match ?? 0,
            matches: kpi.matches ?? 0,
            ended: kpi.ended ?? 0,
            halfDone: kpi.half_done ?? 0,
            avgMatchMs: kpi.avg_match_ms,
            devices: kpi.devices ?? 0,
            ratingAvg: kpi.rating_avg,
            ratingCount: kpi.rating_count ?? 0,
            feedbackCount: kpi.feedback_count ?? 0
        },
        daily: dailySeries(roomDays, matchDays, days, now),
        miniGames: miniGameStats(legs, votes),
        rounds: roundStats(rounds),
        layouts: layouts.map(l => ({ teams: l.teams, size: l.size, count: l.n })),
        endReasons: reasons.map(r => ({ reason: r.reason, count: r.n })),
        ratings: RATINGS.map(rating => ({ rating, count: (ratings.find(r => r.rating === rating)?.n as number) ?? 0 })),
        recent
    };
}

// Boş günler 0 olarak doldurulur (yalnızca seçili aralık için; "tümü"nde ilk kayıttan bugüne).
function dailySeries(roomDays: Row[], matchDays: Row[], days: number, now: number) {
    const dayOf = (ms: number) => new Date(ms + TZ_OFFSET_MS).toISOString().slice(0, 10);
    const roomByDay = new Map(roomDays.map(r => [r.day as string, r.n as number]));
    const matchByDay = new Map(matchDays.map(r => [r.day as string, r.n as number]));
    const firstDay = [...roomByDay.keys(), ...matchByDay.keys()].sort()[0];
    const daily: { day: string; rooms: number; matches: number }[] = [];
    if (firstDay || days > 0) {
        const start = days > 0 ? now - (days - 1) * DAY_MS : Date.parse(`${firstDay}T00:00:00Z`);
        for (let t = start; dayOf(t) <= dayOf(now) && daily.length < 3660; t += DAY_MS) {
            const day = dayOf(t);
            daily.push({ day, rooms: roomByDay.get(day) ?? 0, matches: matchByDay.get(day) ?? 0 });
        }
    }
    return daily;
}

// Etap Süresi (yalnızca tamamlanan Etaplar) ve kesilme/kopma oranı.
function miniGameStats(legs: Row[], votes: Row[]) {
    const games = new Map<string, { legs: number; completed: number[]; roundOver: number; disconnected: number }>();
    legs.forEach(l => {
        const g = games.get(l.game as string) ?? { legs: 0, completed: [], roundOver: 0, disconnected: 0 };
        g.legs++;
        if (l.result === 'completed') g.completed.push(l.ms as number);
        else if (l.result === 'round_over') g.roundOver++;
        else g.disconnected++;
        games.set(l.game as string, g);
    });
    const voteByGame = new Map(votes.map(v => [v.game as string, { up: v.up as number, down: v.down as number }]));
    voteByGame.forEach((_, game) => {
        if (!games.has(game)) games.set(game, { legs: 0, completed: [], roundOver: 0, disconnected: 0 });
    });
    return [...games]
        .map(([game, g]) => {
            const sorted = g.completed.sort((a, b) => a - b);
            return {
                game,
                legs: g.legs,
                completed: sorted.length,
                p25Ms: quantile(sorted, 0.25),
                medianMs: quantile(sorted, 0.5),
                p75Ms: quantile(sorted, 0.75),
                roundOverPct: g.legs ? Math.round((100 * g.roundOver) / g.legs) : null,
                disconnectedPct: g.legs ? Math.round((100 * g.disconnected) / g.legs) : null,
                up: voteByGame.get(game)?.up ?? 0,
                down: voteByGame.get(game)?.down ?? 0
            };
        })
        .sort((a, b) => (b.medianMs ?? -1) - (a.medianMs ?? -1));
}

// Tur Süresi dağılımı ve Takım büyüklüğüne (= Turdaki Etap sayısı) göre ortanca.
function roundStats(rounds: Row[]) {
    const roundHist = Array.from({ length: ROUND_BUCKETS }, (_, i) => ({
        fromS: i * ROUND_BUCKET_S,
        toS: (i + 1) * ROUND_BUCKET_S,
        count: 0
    }));
    const bySize = new Map<number, number[]>();
    rounds.forEach(r => {
        const ms = r.ms as number;
        roundHist[Math.min(ROUND_BUCKETS - 1, Math.floor(ms / 1000 / ROUND_BUCKET_S))].count++;
        bySize.set(r.size as number, [...(bySize.get(r.size as number) ?? []), ms]);
    });
    const roundBySize = [...bySize]
        .sort((a, b) => a[0] - b[0])
        .map(([size, list]) => {
            const sorted = list.sort((a, b) => a - b);
            return { size, rounds: sorted.length, medianMs: quantile(sorted, 0.5) };
        });
    return { count: rounds.length, hist: roundHist, bySize: roundBySize };
}
