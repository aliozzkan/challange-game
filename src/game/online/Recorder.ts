// Ölçüm. Odanın art arda gelen hâllerine bakıp Oda, Maç, Tur ve Etap kayıtlarını çıkarır
// (bkz. ADR 0002, .scratch/olcumleme/spec.md). Yalnızca Oda Sahibinin cihazında çalışır (ADR 0001).
// İçinde ağ yok: kayıtları döndürür, göndermek çağıranın işidir. Kayıt biçimi: src/shared/measure.ts.

import type { LegResult, MatchEndReason, MeasureRecord, RecordOf } from '../../shared/measure.ts';
import type { Ms, PlayerId, TeamId } from './domain.ts';
import type { MatchSnapshot, TeamRace } from './MatchState.ts';
import type { Player, RoomSnapshot } from './RoomState.ts';

export type RecorderContext = {
    roomId: string;
    /** Oyunun sürümü. */
    version: string;
    /** Mini Oyun başlamadan önceki geri sayım. */
    countdownMs: Ms;
    /** Oyuncunun anonim cihaz kimliği. */
    deviceOf: (playerId: PlayerId) => string;
};

// Bir Takımın şu an oynanan Etabı: kimde ve Oda Sahibinin saatine göre ne zamandan beri.
// countdown: Mini Oyun geri sayımla açıldı. Turun ilk Etapları yarışla birlikte başlar; geri sayımları Tur Açılışınınkidir.
type Running = { runner: PlayerId; leg: number; since: Ms; countdown: boolean };

export class Recorder {
    private last: RoomSnapshot | null = null;
    private running = new Map<TeamId, Running>();
    private roundSince: Ms = 0; // süren Turun başladığı an
    private maxPlayers = 0; // Odanın en kalabalık olduğu an kaç kişiydi

    constructor(private readonly ctx: RecorderContext) {}

    opened(ownerId: PlayerId, room: RoomSnapshot, now: Ms): MeasureRecord[] {
        this.last = room;
        this.maxPlayers = room.players.length;
        return [
            {
                type: 'room_opened',
                room: this.ctx.roomId,
                owner: this.ctx.deviceOf(ownerId),
                at: now,
                version: this.ctx.version
            }
        ];
    }

    /** Oda kapanıyor (Oda Sahibi ayrıldı). */
    closed(now: Ms): MeasureRecord[] {
        return [{ type: 'room_closed', room: this.ctx.roomId, at: now, maxPlayers: this.maxPlayers }];
    }

    /** Odanın yeni hâli: bir öncekine göre ne değiştiyse onun kayıtları. */
    observe(room: RoomSnapshot, now: Ms): MeasureRecord[] {
        const before = this.last;
        this.last = room;
        this.maxPlayers = Math.max(this.maxPlayers, room.players.length);
        const records = this.playerChanges(before?.players ?? [], room.players, now);
        const match = room.match;
        const was = before?.match ?? null;
        if (!match) {
            this.running.clear();
        } else if (match.id !== was?.id) {
            this.startRound(match, now);
            records.push(this.matchStarted(match, room.players, now));
        } else {
            records.push(...this.matchChanges({ before: was, match, now }));
        }
        return records;
    }

    private playerChanges(before: Player[], players: Player[], now: Ms): MeasureRecord[] {
        const was = new Set(before.map(p => p.id));
        const is = new Set(players.map(p => p.id));
        return [
            ...players.filter(p => !was.has(p.id)).map(p => this.playerRecord('player_joined', p.id, now)),
            ...before.filter(p => !is.has(p.id)).map(p => this.playerRecord('player_left', p.id, now))
        ];
    }

    private playerRecord(type: 'player_joined' | 'player_left', id: PlayerId, now: Ms) {
        return { type, room: this.ctx.roomId, player: this.ctx.deviceOf(id), at: now } satisfies MeasureRecord;
    }

    private matchChanges(step: MatchStep): MeasureRecord[] {
        const { before, match, now } = step;
        const records: MeasureRecord[] = [];
        if (startsRound(before, match)) this.startRound(match, now);
        else records.push(...this.legChanges(step), ...this.roundEnd(step));
        const reason = match.endReason;
        if (before.endReason === null && reason !== null) records.push(matchEnded(match, reason, now));
        return records;
    }

    private matchStarted(match: MatchSnapshot, players: Player[], now: Ms): RecordOf<'match_started'> {
        return {
            type: 'match_started',
            match: match.id,
            room: this.ctx.roomId,
            at: now,
            teams: match.races.map(race => ({ team: race.teamId, players: race.order.map(this.ctx.deviceOf) })),
            targetScore: match.targetScore,
            ...(match.durationMin === null ? {} : { matchDurationMin: match.durationMin }),
            hasBots: hasBots(match, players) ? 1 : 0,
            version: this.ctx.version
        };
    }

    // Yeni Tur (ya da Maçın ilk Turu) ya da Tur Açılışının bitişi. Tur Açılışı Tur Süresine girmez: Tur Süresi
    // ve elenmemiş her Takımın ilk Etabı yarış başlayınca (racing) başlar.
    private startRound(match: MatchSnapshot, now: Ms) {
        this.running.clear();
        if (match.phase !== 'racing') return;
        this.roundSince = now;
        match.races.forEach(race => {
            if (!race.out)
                this.running.set(race.teamId, { runner: race.runner, leg: race.leg, since: now, countdown: false });
        });
    }

    private legChanges(step: MatchStep): MeasureRecord[] {
        return step.match.races.flatMap(race => {
            const leg = this.running.get(race.teamId);
            if (!leg) return [];
            if (race.leg > leg.leg) return [this.legCompleted(step, race, leg)];
            if (race.out || race.runner !== leg.runner) return [this.legDisconnected(step, race, leg)];
            return [];
        });
    }

    private legCompleted({ match, now }: MatchStep, race: TeamRace, leg: Running) {
        const measuredMs = match.legs.find(l => l.leg === leg.leg && l.teamId === race.teamId)?.ms ?? null;
        this.handOver(match, race, now);
        return this.legEnded({ match, team: race.teamId, leg, result: 'completed', progress: 1, measuredMs }, now);
    }

    // Etabı oynayan Oyuncu koptu: Etabı bir Takım arkadaşı baştan devralır ya da Takım elenir.
    // Devralanın ilerlemesi sıfırlandığı için kopanınkini bir önceki hâlden alıyoruz.
    private legDisconnected({ before, match, now }: MatchStep, race: TeamRace, leg: Running) {
        const progress = before.races.find(r => r.teamId === race.teamId)?.progress ?? 0;
        this.handOver(match, race, now);
        return this.legEnded({ match, team: race.teamId, leg, result: 'disconnected', progress }, now);
    }

    // Etap sıradaki Oyuncuya geçti ya da Takım arkadaşı devraldı; o Mini Oyunu geri sayımla açar.
    private handOver(match: MatchSnapshot, race: TeamRace, now: Ms) {
        this.running.delete(race.teamId);
        if (!race.out && race.leg < match.games.length)
            this.running.set(race.teamId, { runner: race.runner, leg: race.leg, since: now, countdown: true });
    }

    private roundEnd({ before, match, now }: MatchStep): MeasureRecord[] {
        if (before.phase !== 'racing' || match.phase === 'racing') return [];
        const cut = [...this.running].map(([team, leg]) => {
            const progress = match.races.find(r => r.teamId === team)?.progress ?? 0;
            return this.legEnded({ match, team, leg, result: 'round_over', progress }, now);
        });
        this.running.clear();
        const winner = match.roundWinner;
        if (winner === null) return cut;
        return [
            ...cut,
            {
                type: 'round_ended',
                match: match.id,
                round: match.round,
                startedAt: this.roundSince,
                roundMs: now - this.roundSince,
                winner,
                points: match.roundPoints
            }
        ];
    }

    private legEnded({ match, team, leg, result, progress, measuredMs = null }: LegEnd, now: Ms) {
        const startedAt = leg.since + (leg.countdown ? this.ctx.countdownMs : 0);
        return {
            type: 'leg_ended',
            match: match.id,
            round: match.round,
            leg: leg.leg + 1,
            team,
            player: this.ctx.deviceOf(leg.runner),
            miniGame: match.games[leg.leg],
            startedAt,
            // Oyuncunun ölçtüğü süre yoksa (Etap kesildi, eski sürüm ya da geçersiz süre) Oda Sahibinin saatinden
            // tahmin edilir.
            legMs: measuredMs ?? Math.max(0, now - startedAt),
            result,
            progress
        } satisfies RecordOf<'leg_ended'>;
    }
}

/** Aynı Maçın bir önceki hâlinden (before) yeni hâline (match) geçiş. */
type MatchStep = { before: MatchSnapshot; match: MatchSnapshot; now: Ms };

/**
 * Biten bir Etap. measuredMs: Oyuncunun kendi ölçüp bildirdiği Etap Süresi (yalnızca tamamlanan Etapta, MatchState
 * doğruladıktan sonra); yoksa null.
 */
type LegEnd = {
    match: MatchSnapshot;
    team: TeamId;
    leg: Running;
    result: LegResult;
    progress: number;
    measuredMs?: Ms | null;
};

/** Aynı Maçta yeni Tur geldi ya da Tur Açılışı bitip yarış başladı. */
function startsRound(before: MatchSnapshot, match: MatchSnapshot) {
    return match.round > before.round || (before.phase === 'roundIntro' && match.phase === 'racing');
}

function hasBots(match: MatchSnapshot, players: Player[]) {
    const bots = new Set(players.filter(p => p.bot).map(p => p.id));
    return match.races.some(race => race.order.some(id => bots.has(id)));
}

function matchEnded(match: MatchSnapshot, reason: MatchEndReason, now: Ms): RecordOf<'match_ended'> {
    const winner = match.winner;
    return {
        type: 'match_ended',
        match: match.id,
        at: now,
        reason,
        ...(winner === null ? {} : { winner })
    };
}
