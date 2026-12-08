// PROTOTİP: Maç ekranının solundaki Skor Tablosu. Aşamalar arasında yerinde kalır; yalnızca Sayılar, Takımlar ya da
// üyeler değişince yeniden çizilir.

import type { GameObjects, Scene } from 'phaser';
import type { RoomSession } from './Room.ts';
import type { MatchSnapshot } from './MatchState.ts';
import type { MatchScreenMemory } from './MatchScreenMemory.ts';
import { scoreboard, type ScoreboardOptions } from './Scoreboard.ts';
import { BOARD } from './matchLayout.ts';
import { killTweens } from '../../ui/transitions.ts';
import type { Spot } from '../../ui/widgets.ts';

const ROUND_POINTS_AFTER_MS = 600; // Tur Sonu açıldıktan sonra kazanılan Sayı Skor Tablosuna eklenir

export class MatchBoard {
    private objects: GameObjects.GameObject[] = [];
    private key = ''; // Skor Tablosu hangi Sayılarla çizili
    private spots = new Map<string, Spot>();

    constructor(
        private readonly scene: Scene,
        private readonly session: RoomSession,
        private readonly memory: MatchScreenMemory
    ) {}

    /** Oyuncunun Avatarının Skor Tablosundaki yeri (Tepkiler için); tabloda yoksa undefined. */
    spotOf(playerId: string): Spot | undefined {
        return this.spots.get(playerId);
    }

    /** Oda ya da görünüm değişince çağrılır; tablo son Sayılarla çizilir. */
    draw(match: MatchSnapshot) {
        this.redraw(match);
    }

    /**
     * Turda kazanılan Sayıyı gösteren görünümde (Tur Sonu) draw yerine çağrılır: tablo önce eski Sayılarla çizilir,
     * sonra kazanılan Sayı animasyonla eklenir. Animasyon her Tur için bir kez.
     */
    drawRoundEnd(match: MatchSnapshot) {
        this.redraw(match, ROUND_POINTS_AFTER_MS);
    }

    private redraw(match: MatchSnapshot, roundPointsAfter?: number) {
        const { room, myId } = this.session;
        const key = JSON.stringify([
            match.id,
            match.scores,
            match.races.map(r => r.out),
            room.teams.map(t => [t.id, t.name]),
            room.players.map(p => [p.id, p.teamId, p.avatar]),
            myId
        ]);
        if (key === this.key) return;
        this.key = key;
        killTweens(this.scene, this.objects);
        this.objects.forEach(obj => obj.destroy());

        const options: ScoreboardOptions = { rowHeight: BOARD.rowHeight };
        if (roundPointsAfter !== undefined && this.memory.takeRoundPointsAnimation(match))
            options.roundPointsAfter = roundPointsAfter;
        const { objects, spots } = scoreboard(this.scene, BOARD.x, BOARD.y, BOARD.w, room, myId, options);
        this.objects = objects;
        this.spots = spots;
    }
}
