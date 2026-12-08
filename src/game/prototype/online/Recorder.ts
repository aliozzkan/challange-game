// PROTOTİP: Ölçüm. Odanın art arda gelen hâllerine bakıp Oda, Maç, Tur ve Etap kayıtlarını çıkarır
// (bkz. ADR 0002, .scratch/olcumleme/spec.md). Yalnızca Oda Sahibinin cihazında çalışır (ADR 0001).
// İçinde ağ yok: kayıtları döndürür, göndermek çağıranın işidir. Kayıt biçimi: src/shared/measure.ts.

import type { LegResult, MeasureRecord, RecordOf } from '../../../shared/measure.ts';
import type { RoomSnapshot } from './RoomState.ts';

export type RecorderContext = {
    roomId: string;
    /** Oyunun sürümü. */
    version: string;
    /** Mini Oyun başlamadan önceki geri sayım. */
    countdownMs: number;
    /** Oyuncunun anonim cihaz kimliği. */
    deviceOf: (peerId: string) => string;
    /** Geliştirme botu mu. */
    isBot: (peerId: string) => boolean;
};

// Bir Takımın şu an oynanan Etabı: kimde ve Oda Sahibinin saatine göre ne zamandan beri.
// countdown: Mini Oyun geri sayımla açıldı. Turun ilk Etapları yarışla birlikte başlar; geri sayımları Tur Açılışınınkidir.
type Running = { runner: string; leg: number; since: number; countdown: boolean };

export class Recorder {
    private last: RoomSnapshot | null = null;
    private running = new Map<number, Running>(); // Takım id'si → oynanan Etap
    private reported = new Map<string, number>(); // Oyuncunun kendi ölçüp bildirdiği Etap Süresi
    private roundSince = 0; // süren Turun başladığı an
    private maxPlayers = 0; // Odanın en kalabalık olduğu an kaç kişiydi

    constructor(private readonly ctx: RecorderContext) {}

    legTimeReported(peerId: string, ms: number) {
        this.reported.set(peerId, ms);
    }

    opened(ownerId: string, room: RoomSnapshot, now: number): MeasureRecord[] {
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
    closed(now: number): MeasureRecord[] {
        return [{ type: 'room_closed', room: this.ctx.roomId, at: now, maxPlayers: this.maxPlayers }];
    }

    /** Odanın yeni hâli: bir öncekine göre ne değiştiyse onun kayıtları. */
    observe(room: RoomSnapshot, now: number): MeasureRecord[] {
        const records: MeasureRecord[] = [];
        const playerRecord = (type: 'player_joined' | 'player_left', id: string) =>
            ({ type, room: this.ctx.roomId, player: this.ctx.deviceOf(id), at: now }) satisfies MeasureRecord;
        const was = new Set(this.last?.players.map(p => p.id));
        const is = new Set(room.players.map(p => p.id));
        room.players.forEach(p => {
            if (!was.has(p.id)) records.push(playerRecord('player_joined', p.id));
        });
        this.last?.players.forEach(p => {
            if (!is.has(p.id)) records.push(playerRecord('player_left', p.id));
        });
        this.maxPlayers = Math.max(this.maxPlayers, room.players.length);

        const before = this.last?.match ?? null;
        const match = room.match;
        if (!match) {
            this.running.clear();
        } else if (match.id !== before?.id) {
            const teams = match.races.map(race => ({ team: race.teamId, players: race.order.map(this.ctx.deviceOf) }));
            records.push({
                type: 'match_started',
                match: match.id,
                room: this.ctx.roomId,
                at: now,
                teams,
                targetScore: match.targetScore,
                hasBots: match.races.some(race => race.order.some(this.ctx.isBot)) ? 1 : 0,
                version: this.ctx.version
            });
            this.startRound(room, now);
        } else if (match.round > before.round) {
            this.startRound(room, now);
        } else if (before.phase === 'roundIntro' && match.phase === 'racing') {
            this.startRound(room, now); // Tur Açılışı bitti: Tur Süresi ve ilk Etaplar şimdi başlar
        } else {
            match.races.forEach(race => {
                const was = this.running.get(race.teamId);
                if (!was) return;
                if (race.leg > was.leg) {
                    records.push(
                        this.legEnded(
                            match.id,
                            match.round,
                            race.teamId,
                            match.games[was.leg],
                            was,
                            'completed',
                            1,
                            now
                        )
                    );
                    this.running.delete(race.teamId);
                    if (race.leg < match.games.length)
                        this.running.set(race.teamId, {
                            runner: race.runner,
                            leg: race.leg,
                            since: now,
                            countdown: true
                        });
                } else if (race.out || race.runner !== was.runner) {
                    // Etabı oynayan Oyuncu koptu: Etabı bir Takım arkadaşı baştan devralır ya da Takım elenir.
                    // Devralanın ilerlemesi sıfırlandığı için kopanınkini bir önceki hâlden alıyoruz.
                    const progress = before.races.find(r => r.teamId === race.teamId)?.progress ?? 0;
                    records.push(
                        this.legEnded(
                            match.id,
                            match.round,
                            race.teamId,
                            match.games[was.leg],
                            was,
                            'disconnected',
                            progress,
                            now
                        )
                    );
                    this.running.delete(race.teamId);
                    if (!race.out)
                        this.running.set(race.teamId, {
                            runner: race.runner,
                            leg: race.leg,
                            since: now,
                            countdown: true
                        });
                }
            });

            const roundEnded = before.phase === 'racing' && match.phase !== 'racing';
            if (roundEnded) {
                this.running.forEach((leg, team) => {
                    const race = match.races.find(r => r.teamId === team);
                    records.push(
                        this.legEnded(
                            match.id,
                            match.round,
                            team,
                            match.games[leg.leg],
                            leg,
                            'round_over',
                            race?.progress ?? 0,
                            now
                        )
                    );
                });
                this.running.clear();
                const winner = match.roundWinner;
                if (winner !== null)
                    records.push({
                        type: 'round_ended',
                        match: match.id,
                        round: match.round,
                        startedAt: this.roundSince,
                        roundMs: now - this.roundSince,
                        winner,
                        points: match.scores[winner] - (before.scores[winner] ?? 0)
                    });
            }
        }

        if (match && before?.id === match.id && before.phase !== 'matchOver' && match.phase === 'matchOver') {
            const winner = match.winner;
            const reason =
                winner === null
                    ? 'no_team'
                    : match.scores[winner] >= match.targetScore
                      ? 'target_reached'
                      : 'last_team';
            records.push({
                type: 'match_ended',
                match: match.id,
                at: now,
                reason,
                ...(winner === null ? {} : { winner })
            });
        }
        this.last = room;
        return records;
    }

    // Yeni Tur (ya da Maçın ilk Turu) ya da Tur Açılışının bitişi. Tur Açılışı Tur Süresine girmez: Tur Süresi
    // ve elenmemiş her Takımın ilk Etabı yarış başlayınca (racing) başlar.
    private startRound(room: RoomSnapshot, now: number) {
        const match = room.match!;
        this.running.clear();
        if (match.phase !== 'racing') return;
        this.roundSince = now;
        match.races.forEach(race => {
            if (!race.out)
                this.running.set(race.teamId, { runner: race.runner, leg: race.leg, since: now, countdown: false });
        });
    }

    private legEnded(
        match: string,
        round: number,
        team: number,
        miniGame: string,
        leg: Running,
        result: LegResult,
        progress: number,
        now: number
    ): RecordOf<'leg_ended'> {
        const startedAt = leg.since + (leg.countdown ? this.ctx.countdownMs : 0);
        const reported = this.reported.get(leg.runner);
        this.reported.delete(leg.runner);
        // Bildirilen süre yoksa (Etap kesildi ya da eski sürüm) Oda Sahibinin saatinden tahmin edilir.
        const legMs = result === 'completed' && reported !== undefined ? reported : Math.max(0, now - startedAt);
        return {
            type: 'leg_ended',
            match,
            round,
            leg: leg.leg + 1,
            team,
            player: this.ctx.deviceOf(leg.runner),
            miniGame,
            startedAt,
            legMs,
            result,
            progress
        };
    }
}
