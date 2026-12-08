// Ölçüm paneli: /panel sayfası ve onun okuduğu /panel/data ucu (yönlendirme index.ts'te). Hesap summary.ts'te.
// Veri şifreyle korunur (PANEL_KEY, Cloudflare secret; `npx wrangler secret put PANEL_KEY`).
// Panel yalnızca toplu sayılar ve Geri Bildirim yazılarını gösterir; anonim cihaz kimliklerini göstermez.

import PANEL_HTML from './panel.html';
import {
    HALF_DONE,
    MAX_DAYS,
    ONGOING,
    ONGOING_MS,
    parseDays,
    rangeOf,
    summarize,
    TZ_HOURS,
    type QueryRows
} from './summary.ts';

export interface PanelEnv {
    DB: D1Database;
    PANEL_KEY?: string;
}

const RECENT_FEEDBACK_LIMIT = 50;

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

export function panelPage(request: Request): Response {
    if (request.method !== 'GET') return onlyGet();
    return new Response(PANEL_HTML, { headers: PAGE_HEADERS });
}

/**
 * Panel verisi. Parametreler: gun (seçili aralık, gün; 0 bütün zamanlar, yoksa varsayılan), bot=1 (botlu Maçlar da
 * sayılsın). Şifre `Authorization: Bearer <PANEL_KEY>` ile gelir.
 */
export async function panelData(request: Request, env: PanelEnv): Promise<Response> {
    if (request.method !== 'GET') return onlyGet();
    if (!env.PANEL_KEY) return new Response('panel kapalı: PANEL_KEY tanımlı değil', { status: 503 });
    if (!(await sameSecret(request.headers.get('Authorization') ?? '', `Bearer ${env.PANEL_KEY}`))) {
        return new Response('şifre yanlış', { status: 401, headers: JSON_HEADERS });
    }

    const params = new URL(request.url).searchParams;
    const days = parseDays(params.get('gun'));
    if (days === null) return new Response(`gun 0–${MAX_DAYS} arası bir tam sayı olmalı`, { status: 400 });
    const withBots = params.get('bot') === '1';
    const now = Date.now();
    const rows = await fetchRows(env.DB, {
        since: rangeOf(days, now).since,
        bots: withBots ? 1 : 0,
        unfinishedBefore: now - ONGOING_MS
    });
    return new Response(JSON.stringify(summarize(rows, { days, withBots, now })), { headers: JSON_HEADERS });
}

function onlyGet() {
    return new Response('yalnızca GET', { status: 405 });
}

// Sabit sürede karşılaştırma: şifre harf harf tahmin edilemesin.
async function sameSecret(given: string, expected: string): Promise<boolean> {
    const encoder = new TextEncoder();
    const [a, b] = await Promise.all([given, expected].map(s => crypto.subtle.digest('SHA-256', encoder.encode(s))));
    return crypto.subtle.timingSafeEqual(a, b);
}

/**
 * Sorguların kapsamı. since: aralığın başı; bots: 1 ise botlu Maçlar da; unfinishedBefore: bundan önce başlayıp
 * bitiş kaydı gelmeyen Maç yarım kalmıştır.
 */
type Scope = { since: number; bots: 0 | 1; unfinishedBefore: number };
type Query = [sql: string, ...binds: unknown[]];

const TZ = `'+${TZ_HOURS} hours'`;
// Maç kapsamı: zaman aralığı ve (istenmedikçe) botsuz Maçlar. Tur, Etap ve oylar Maç üzerinden süzülür.
const MATCH_SCOPE = 'm.started_at >= ?1 AND (m.has_bots = 0 OR ?2 = 1)';
const IS_HALF_DONE = 'ended_at IS NULL AND started_at < ?3';

// Sütun adları QueryRows'un alanlarıdır; satırlar summary.ts'e olduğu gibi gider.
const QUERIES: { [Name in keyof QueryRows]: (scope: Scope) => Query } = {
    rooms: ({ since, bots }) => [
        `SELECT COUNT(*) AS rooms,
                SUM(EXISTS (SELECT 1 FROM matches m WHERE m.room_id = r.room_id AND (m.has_bots = 0 OR ?2 = 1)))
                    AS roomsWithMatch
         FROM rooms r WHERE r.opened_at >= ?1`,
        since,
        bots
    ],
    matches: ({ since, bots, unfinishedBefore }) => [
        `SELECT COUNT(*) AS matches,
                SUM(ended_at IS NOT NULL) AS ended,
                SUM(${IS_HALF_DONE}) AS halfDone,
                AVG(CASE WHEN ended_at IS NOT NULL THEN ended_at - started_at END) AS avgMatchMs
         FROM matches m WHERE ${MATCH_SCOPE}`,
        since,
        bots,
        unfinishedBefore
    ],
    devices: ({ since }) => [
        `SELECT owner_id AS id FROM rooms WHERE opened_at >= ?1
         UNION SELECT player_id FROM room_players WHERE joined_at >= ?1`,
        since
    ],
    feedback: ({ since }) => [
        `SELECT AVG(rating) AS ratingAvg, COUNT(rating) AS ratingCount, COUNT(*) AS feedbackCount
         FROM feedback WHERE received_at >= ?1`,
        since
    ],
    roomDays: ({ since }) => [
        `SELECT date(opened_at / 1000, 'unixepoch', ${TZ}) AS day, COUNT(*) AS n FROM rooms
         WHERE opened_at >= ?1 GROUP BY day`,
        since
    ],
    matchDays: ({ since, bots }) => [
        `SELECT date(started_at / 1000, 'unixepoch', ${TZ}) AS day, COUNT(*) AS n FROM matches m
         WHERE ${MATCH_SCOPE} GROUP BY day`,
        since,
        bots
    ],
    legs: ({ since, bots }) => [
        `SELECT l.mini_game AS game, l.result AS result, l.leg_ms AS ms FROM legs l
         JOIN matches m USING (match_id) WHERE ${MATCH_SCOPE}`,
        since,
        bots
    ],
    votes: ({ since, bots }) => [
        `SELECT v.mini_game AS game, SUM(v.vote = 1) AS up, SUM(v.vote = -1) AS down FROM minigame_votes v
         JOIN matches m USING (match_id) WHERE ${MATCH_SCOPE} GROUP BY v.mini_game`,
        since,
        bots
    ],
    rounds: ({ since, bots }) => [
        `SELECT r.round_ms AS ms, m.players_per_team AS size FROM rounds r
         JOIN matches m USING (match_id) WHERE ${MATCH_SCOPE}`,
        since,
        bots
    ],
    layouts: ({ since, bots }) => [
        `SELECT team_count AS teams, players_per_team AS size, COUNT(*) AS n FROM matches m
         WHERE ${MATCH_SCOPE} GROUP BY teams, size ORDER BY n DESC`,
        since,
        bots
    ],
    endReasons: ({ since, bots, unfinishedBefore }) => [
        `SELECT CASE WHEN end_reason IS NOT NULL THEN end_reason
                     WHEN ${IS_HALF_DONE} THEN '${HALF_DONE}' ELSE '${ONGOING}' END AS reason, COUNT(*) AS n
         FROM matches m WHERE ${MATCH_SCOPE} GROUP BY reason ORDER BY n DESC`,
        since,
        bots,
        unfinishedBefore
    ],
    ratings: ({ since }) => [
        `SELECT rating, COUNT(*) AS n FROM feedback WHERE received_at >= ?1 AND rating IS NOT NULL GROUP BY rating`,
        since
    ],
    recent: ({ since }) => [
        `SELECT received_at AS at, kind, rating, body AS text, version FROM feedback
         WHERE received_at >= ?1 AND body IS NOT NULL ORDER BY received_at DESC LIMIT ${RECENT_FEEDBACK_LIMIT}`,
        since
    ]
};

async function fetchRows(db: D1Database, scope: Scope): Promise<QueryRows> {
    const names = Object.keys(QUERIES) as (keyof QueryRows)[];
    const statements = names.map(name => {
        const [sql, ...binds] = QUERIES[name](scope);
        return db.prepare(sql).bind(...binds);
    });
    const results = await db.batch(statements);
    return Object.fromEntries(names.map((name, i) => [name, results[i].results])) as QueryRows;
}
