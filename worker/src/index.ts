// Ölçüm ve Geri Bildirim yazma ucu (ADR 0002, .scratch/olcumleme/spec.md).
//
// Tek uç: POST /  gövde: bir kayıt ya da kayıt dizisi (en fazla MAX_BATCH), JSON. Kayıt biçimi ve denetimi
// sözleşmededir (src/shared/measure.ts). Geçersiz kayıt yalnızca kendisini reddettirir (records.ts):
// hepsi yazılırsa 204, bir kısmı reddedilirse 200, hiçbiri geçerli değilse 400; reddedilenler JSON cevapta.
// Yalnızca ALLOWED_ORIGINS içindeki adreslerden gelen istekler kabul edilir (403).
// Ayrıca: GET /panel ölçüm paneli, GET /panel/data onun şifreli verisi (panel.ts).
// Gövde text/plain de olabilir: sendBeacon ve CORS preflight'sız gönderim için.

import { MAX_TEXT, type MeasureRecord } from '../../src/shared/measure.ts';
import { panelData, panelPage } from './panel.ts';
import { readBatch, type Rejection } from './records.ts';

export interface Env {
    DB: D1Database;
    ALLOWED_ORIGINS: string;
    /** Ölçüm paneli şifresi (secret); tanımlı değilse panel verisi kapalı. */
    PANEL_KEY?: string;
}

const MAX_BODY_BYTES = 65_536; // 64 KiB

// Serbest yazı reddedilmez, MAX_TEXT karakterde kesilir.
const clip = (text: string | undefined) => text?.slice(0, MAX_TEXT) ?? null;

function statementsFor(record: MeasureRecord, db: D1Database, now: number): D1PreparedStatement[] {
    switch (record.type) {
        case 'room_opened':
            return [
                db
                    .prepare(
                        `INSERT OR IGNORE INTO rooms (room_id, owner_id, opened_at, version, received_at)
                 VALUES (?, ?, ?, ?, ?)`
                    )
                    .bind(record.room, record.owner, record.at, record.version, now)
            ];
        case 'room_closed':
            return [
                db
                    .prepare('UPDATE rooms SET closed_at = ?, max_players = ? WHERE room_id = ?')
                    .bind(record.at, record.maxPlayers, record.room)
            ];
        case 'player_joined':
            return [
                db
                    .prepare('INSERT INTO room_players (room_id, player_id, joined_at) VALUES (?, ?, ?)')
                    .bind(record.room, record.player, record.at)
            ];
        case 'player_left':
            return [
                db
                    .prepare(
                        'UPDATE room_players SET left_at = ? WHERE room_id = ? AND player_id = ? AND left_at IS NULL'
                    )
                    .bind(record.at, record.room, record.player)
            ];
        case 'match_started': {
            const { teams } = record;
            const playersPerTeam = Math.max(...teams.map(t => t.players.length));
            return [
                db
                    .prepare(
                        `INSERT OR IGNORE INTO matches (match_id, room_id, started_at, team_count, players_per_team,
                        target_score, match_duration_min, has_bots, version, received_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                    )
                    .bind(
                        record.match,
                        record.room,
                        record.at,
                        teams.length,
                        playersPerTeam,
                        record.targetScore,
                        record.matchDurationMin ?? null,
                        record.hasBots,
                        record.version,
                        now
                    ),
                ...teams.flatMap(({ team, players }) =>
                    players.map(player =>
                        db
                            .prepare('INSERT OR IGNORE INTO match_players (match_id, player_id, team) VALUES (?, ?, ?)')
                            .bind(record.match, player, team)
                    )
                )
            ];
        }
        case 'match_ended':
            return [
                db
                    .prepare(
                        `UPDATE matches SET ended_at = ?, end_reason = ?, winner_team = ?
                 WHERE match_id = ? AND ended_at IS NULL`
                    )
                    .bind(record.at, record.reason, record.winner ?? null, record.match)
            ];
        case 'round_ended':
            return [
                db
                    .prepare(
                        `INSERT OR IGNORE INTO rounds (match_id, round_no, started_at, round_ms, winner_team, points,
                    received_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`
                    )
                    .bind(
                        record.match,
                        record.round,
                        record.startedAt,
                        record.roundMs,
                        record.winner,
                        record.points,
                        now
                    )
            ];
        case 'leg_ended':
            return [
                db
                    .prepare(
                        `INSERT INTO legs (match_id, round_no, leg_no, team, player_id, mini_game, started_at, leg_ms, result,
                    progress, received_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                    )
                    .bind(
                        record.match,
                        record.round,
                        record.leg,
                        record.team,
                        record.player,
                        record.miniGame,
                        record.startedAt,
                        record.legMs,
                        record.result,
                        record.progress,
                        now
                    )
            ];
        case 'feedback':
            return [
                db
                    .prepare(
                        `INSERT OR IGNORE INTO feedback (kind, player_id, room_id, match_id, rating, body, user_agent, screen,
                    version, received_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                    )
                    .bind(
                        record.kind,
                        record.player,
                        record.room ?? null,
                        record.match ?? null,
                        record.rating ?? null,
                        clip(record.text),
                        clip(record.userAgent),
                        record.screen ?? null,
                        record.version,
                        now
                    )
            ];
        case 'minigame_vote':
            return [
                db
                    .prepare(
                        `INSERT OR IGNORE INTO minigame_votes (match_id, player_id, mini_game, vote, received_at)
                 VALUES (?, ?, ?, ?, ?)`
                    )
                    .bind(record.match, record.player, record.miniGame, record.vote, now)
            ];
    }
}

function cors(origin: string): Record<string, string> {
    return {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin'
    };
}

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        const { pathname } = new URL(request.url);
        if (pathname === '/panel') return panelPage(request);
        if (pathname === '/panel/data') return panelData(request, env);

        const origin = request.headers.get('Origin') ?? '';
        const allowed = env.ALLOWED_ORIGINS.split(',')
            .map(s => s.trim())
            .filter(Boolean);
        if (!allowed.includes(origin)) return new Response('origin izinli değil', { status: 403 });
        const headers = cors(origin);

        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
        if (request.method !== 'POST') return new Response('yalnızca POST', { status: 405, headers });

        if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) return tooLarge(headers);
        // Content-Length her istekte yok (parça parça gönderim); okunan gövde de denetlenir.
        const raw = await request.text();
        if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return tooLarge(headers);

        let body: unknown;
        try {
            body = JSON.parse(raw);
        } catch {
            return new Response('JSON değil', { status: 400, headers });
        }

        const batch = readBatch(body);
        if ('problem' in batch) return new Response(batch.problem, { status: 400, headers });
        if (batch.rejected.length > 0) console.warn('ölçüm: reddedilen kayıtlar', JSON.stringify(batch.rejected));
        if (batch.records.length === 0) return rejectedResponse(batch.rejected, { status: 400, headers });

        const now = Date.now();
        try {
            await env.DB.batch(batch.records.flatMap(record => statementsFor(record, env.DB, now)));
        } catch (error) {
            console.error("ölçüm: kayıtlar D1'e yazılamadı", error);
            return new Response('kayıtlar yazılamadı', { status: 500, headers });
        }
        if (batch.rejected.length > 0) return rejectedResponse(batch.rejected, { status: 200, headers });
        return new Response(null, { status: 204, headers });
    }
} satisfies ExportedHandler<Env>;

function tooLarge(headers: Record<string, string>) {
    return new Response('gövde çok büyük', { status: 413, headers });
}

function rejectedResponse(rejected: Rejection[], init: ResponseInit) {
    return Response.json({ rejected }, init);
}
