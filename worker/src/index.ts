// Ölçüm ve Geri Bildirim yazma ucu (ADR 0002, .scratch/olcumleme/spec.md).
//
// Tek uç: POST /  gövde: bir kayıt ya da kayıt dizisi (en fazla MAX_BATCH), JSON.
// Her kaydın `type` alanı vardır; alanları aşağıdaki EVENTS tablosu tanımlar.
// Tanımsız alan, eksik alan ya da bozuk değer içeren istek bütünüyle reddedilir (400).
// Yalnızca ALLOWED_ORIGINS içindeki adreslerden gelen istekler kabul edilir (403).
// Ayrıca: GET /panel ölçüm paneli, GET /panel/data onun şifreli verisi (panel.ts).
// Gövde text/plain de olabilir: sendBeacon ve CORS preflight'sız gönderim için.

import { panel } from './panel';

export interface Env {
    DB: D1Database;
    ALLOWED_ORIGINS: string;
    /** Ölçüm paneli şifresi (secret); tanımlı değilse panel verisi kapalı. */
    PANEL_KEY?: string;
}

const MAX_BODY_BYTES = 64 * 1024;
const MAX_BATCH = 50;
const MAX_TEXT = 1000;

// ---- Alan denetimleri ------------------------------------------------------

type Check = (v: unknown) => boolean;

const isId: Check = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const isTime: Check = v => Number.isSafeInteger(v) && (v as number) > 1_600_000_000_000 && (v as number) < 4_000_000_000_000;
const isMs: Check = v => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) < 24 * 3600 * 1000;
const intIn = (min: number, max: number): Check => v => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const oneOf = (...values: (string | number)[]): Check => v => values.includes(v as string | number);
const shortText = (max: number): Check => v => typeof v === 'string' && v.length >= 1 && v.length <= max;
const isTeam = intIn(0, 3);
const isMiniGame = shortText(40);
const isVersion = shortText(40);
const isProgress: Check = v => typeof v === 'number' && v >= 0 && v <= 1;
type TeamRecord = { team: number; players: string[] };
// TeamRecord[]: Takım id'leri ardışık olmayabilir (silinen Takımın rengi boş kalır).
const isTeams: Check = v =>
    Array.isArray(v) && v.length >= 2 && v.length <= 4 &&
    v.every(t => typeof t === 'object' && t !== null && Object.keys(t).length === 2 && isTeam(t.team) &&
        Array.isArray(t.players) && t.players.length >= 1 && t.players.length <= 6 && t.players.every(isId)) &&
    new Set(v.map(t => t.team)).size === v.length;

// Serbest yazı reddedilmez, MAX_TEXT karakterde kesilir.
const isText: Check = v => typeof v === 'string';
const clip = (v: unknown) => typeof v === 'string' ? v.slice(0, MAX_TEXT) : null;

// Alan adının sonundaki '?' alanı isteğe bağlı yapar.
type Fields = Record<string, Check>;
type Rec = Record<string, unknown>;
type Build = (r: Rec, db: D1Database, now: number) => D1PreparedStatement[];

const opt = (r: Rec, key: string) => r[key] ?? null;

const EVENTS: Record<string, { fields: Fields; build: Build }> = {
    room_opened: {
        fields: { room: isId, owner: isId, at: isTime, version: isVersion },
        build: (r, db, now) => [db.prepare(
            'INSERT OR IGNORE INTO rooms (room_id, owner_id, opened_at, version, received_at) VALUES (?, ?, ?, ?, ?)'
        ).bind(r.room, r.owner, r.at, r.version, now)]
    },
    room_closed: {
        fields: { room: isId, at: isTime, maxPlayers: intIn(1, 12) },
        build: (r, db) => [db.prepare(
            'UPDATE rooms SET closed_at = ?, max_players = ? WHERE room_id = ?'
        ).bind(r.at, r.maxPlayers, r.room)]
    },
    player_joined: {
        fields: { room: isId, player: isId, at: isTime },
        build: (r, db) => [db.prepare(
            'INSERT INTO room_players (room_id, player_id, joined_at) VALUES (?, ?, ?)'
        ).bind(r.room, r.player, r.at)]
    },
    player_left: {
        fields: { room: isId, player: isId, at: isTime },
        build: (r, db) => [db.prepare(
            'UPDATE room_players SET left_at = ? WHERE room_id = ? AND player_id = ? AND left_at IS NULL'
        ).bind(r.at, r.room, r.player)]
    },
    match_started: {
        fields: { match: isId, room: isId, at: isTime, teams: isTeams, targetScore: intIn(1, 100), hasBots: oneOf(0, 1), version: isVersion },
        build: (r, db, now) => {
            const teams = r.teams as TeamRecord[];
            return [
                db.prepare(
                    `INSERT OR IGNORE INTO matches (match_id, room_id, started_at, team_count, players_per_team, target_score, has_bots, version, received_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
                ).bind(r.match, r.room, r.at, teams.length, Math.max(...teams.map(t => t.players.length)), r.targetScore, r.hasBots, r.version, now),
                ...teams.flatMap(({ team, players }) => players.map(player => db.prepare(
                    'INSERT OR IGNORE INTO match_players (match_id, player_id, team) VALUES (?, ?, ?)'
                ).bind(r.match, player, team)))
            ];
        }
    },
    match_ended: {
        fields: { match: isId, at: isTime, reason: oneOf('target_reached', 'time_up', 'final_round', 'last_team', 'no_team'), 'winner?': isTeam },
        build: (r, db) => [db.prepare(
            'UPDATE matches SET ended_at = ?, end_reason = ?, winner_team = ? WHERE match_id = ? AND ended_at IS NULL'
        ).bind(r.at, r.reason, opt(r, 'winner'), r.match)]
    },
    round_ended: {
        fields: { match: isId, round: intIn(1, 1000), startedAt: isTime, roundMs: isMs, winner: isTeam, points: intIn(0, 100) },
        build: (r, db, now) => [db.prepare(
            'INSERT OR IGNORE INTO rounds (match_id, round_no, started_at, round_ms, winner_team, points, received_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(r.match, r.round, r.startedAt, r.roundMs, r.winner, r.points, now)]
    },
    leg_ended: {
        fields: {
            match: isId, round: intIn(1, 1000), leg: intIn(1, 12), team: isTeam, player: isId, miniGame: isMiniGame,
            startedAt: isTime, legMs: isMs, result: oneOf('completed', 'round_over', 'disconnected'), progress: isProgress
        },
        build: (r, db, now) => [db.prepare(
            `INSERT INTO legs (match_id, round_no, leg_no, team, player_id, mini_game, started_at, leg_ms, result, progress, received_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(r.match, r.round, r.leg, r.team, r.player, r.miniGame, r.startedAt, r.legMs, r.result, r.progress, now)]
    },
    feedback: {
        fields: {
            kind: oneOf('match_end', 'free'), player: isId, 'room?': isId, 'match?': isId, 'rating?': intIn(1, 5),
            'text?': isText, 'userAgent?': isText, 'screen?': shortText(20), version: isVersion
        },
        build: (r, db, now) => [db.prepare(
            `INSERT OR IGNORE INTO feedback (kind, player_id, room_id, match_id, rating, body, user_agent, screen, version, received_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(r.kind, r.player, opt(r, 'room'), opt(r, 'match'), opt(r, 'rating'), clip(r.text), clip(r.userAgent), opt(r, 'screen'), r.version, now)]
    },
    minigame_vote: {
        fields: { match: isId, player: isId, miniGame: isMiniGame, vote: oneOf(1, -1) },
        build: (r, db, now) => [db.prepare(
            'INSERT OR IGNORE INTO minigame_votes (match_id, player_id, mini_game, vote, received_at) VALUES (?, ?, ?, ?, ?)'
        ).bind(r.match, r.player, r.miniGame, r.vote, now)]
    }
};

/** Kaydı denetler; geçerliyse null, sorun varsa açıklamasını döndürür. */
export function problem (value: unknown): string | null {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return 'kayıt bir nesne olmalı';
    const r = value as Rec;
    const event = typeof r.type === 'string' && Object.hasOwn(EVENTS, r.type) ? EVENTS[r.type] : undefined;
    if (!event) return `bilinmeyen tür: ${String(r.type)}`;

    const known = new Set(['type']);
    for (const [spec, check] of Object.entries(event.fields)) {
        const optional = spec.endsWith('?');
        const key = optional ? spec.slice(0, -1) : spec;
        known.add(key);
        if (r[key] === undefined || r[key] === null) {
            if (!optional) return `${r.type}: '${key}' eksik`;
        } else if (!check(r[key])) {
            return `${r.type}: '${key}' geçersiz`;
        }
    }
    const extra = Object.keys(r).find(k => !known.has(k));
    return extra ? `${r.type}: tanımsız alan '${extra}'` : null;
}

// ---- İstek -----------------------------------------------------------------

function cors (origin: string): Record<string, string> {
    return {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin'
    };
}

export default {
    async fetch (request: Request, env: Env): Promise<Response> {
        const page = await panel(request, env);
        if (page) return page;

        const origin = request.headers.get('Origin') ?? '';
        const allowed = env.ALLOWED_ORIGINS.split(',').map(s => s.trim()).filter(Boolean);
        if (!allowed.includes(origin)) return new Response('origin izinli değil', { status: 403 });
        const headers = cors(origin);

        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
        if (request.method !== 'POST') return new Response('yalnızca POST', { status: 405, headers });

        const raw = await request.text();
        if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return new Response('gövde çok büyük', { status: 413, headers });

        let body: unknown;
        try { body = JSON.parse(raw); } catch { return new Response('JSON değil', { status: 400, headers }); }

        const records = Array.isArray(body) ? body : [body];
        if (records.length === 0 || records.length > MAX_BATCH) return new Response(`1–${MAX_BATCH} kayıt gönderilmeli`, { status: 400, headers });
        for (const record of records) {
            const issue = problem(record);
            if (issue) return new Response(issue, { status: 400, headers });
        }

        const now = Date.now();
        const statements = records.flatMap(r => EVENTS[(r as Rec).type as string].build(r as Rec, env.DB, now));
        await env.DB.batch(statements);
        return new Response(null, { status: 204, headers });
    }
} satisfies ExportedHandler<Env>;
