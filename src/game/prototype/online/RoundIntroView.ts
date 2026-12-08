// PROTOTİP: Maç ekranında Tur Açılışı: her Takım bir satır, Avatarlar Etap sırasıyla; altlarında Mini Oyun. Sonunda
// 3-2-1 (BAŞLA yarışla gelir). İlk Etabı oynayan kuralları burada okur; onun Mini Oyunu ayrı bir geri sayım olmadan
// açılır.

import type { GameObjects } from 'phaser';
import { firstLegOf, ROUND_END_MS, ROUND_INTRO_MS, type MatchSnapshot, type TeamRace } from './MatchState.ts';
import { gameName } from '../picker/games.ts';
import type { MiniGame } from '../picker/MiniGame.ts';
import { followsRoundEnd, viewKeyOf, type ViewKey } from './MatchScreenMemory.ts';
import type { BreakSpec } from './BreakBar.ts';
import { roundTitle, type StageCanvas, type StageView } from './StageView.ts';
import { short } from './matchCards.ts';
import { SPECTATOR_TEXT } from './matchText.ts';
import { AREA_MID, AREA_W, AREA_X } from './matchLayout.ts';
import { playerById, teamName } from './roomLookup.ts';
import { play } from './sound.ts';
import { ACCENT, ALERT, hex, HOVER, INK, MUTED, PANEL, teamColor } from '../../ui/palette.ts';
import { avatar, box, drawBox, label } from '../../ui/widgets.ts';

const NAME_WIDTH = 150;
const TOP = 96;
const COUNTDOWN_FROM = 3;

/** Satırların ölçüleri: Etap sütununun genişliği ve satır yüksekliği. */
type Grid = { cellWidth: number; rowHeight: number };

export class RoundIntroView implements StageView {
    readonly redrawsOnChange = false;
    readonly addsRoundPoints = false;

    constructor(private readonly canvas: StageCanvas) {}

    title(match: MatchSnapshot) {
        return roundTitle(match);
    }

    breakBar(match: MatchSnapshot, previous: ViewKey | null): BreakSpec {
        const afterRoundEnd = followsRoundEnd(previous, viewKeyOf(match, 'roundIntro'));
        return { label: 'Yarış başlıyor', total: afterRoundEnd ? ROUND_END_MS + ROUND_INTRO_MS : ROUND_INTRO_MS };
    }

    draw(match: MatchSnapshot) {
        const myLeg = firstLegOf(match.races, this.canvas.session.myId);
        this.drawMyLegBand(match, myLeg);
        const rules = myLeg === 0 ? this.rules(match.games[0]) : '';

        const legs = match.games.length;
        const cellWidth = (AREA_W - NAME_WIDTH) / legs;
        const bottom = rules ? 540 : 628;
        const grid = { cellWidth, rowHeight: Math.min(118, (bottom - TOP - 24) / match.races.length) };
        match.games.forEach((_, leg) => {
            this.canvas.keep(
                label(this.canvas.scene, this.legX(grid, leg), TOP + 8, `${leg + 1}. Etap`, 18, {
                    head: true,
                    color: hex(MUTED)
                })
            );
        });
        match.races.forEach((race, row) => this.drawRace(match, race, TOP + 24 + row * grid.rowHeight, grid));

        if (rules) this.drawRules(rules);
        this.scheduleCountdown();
    }

    private drawMyLegBand(match: MatchSnapshot, myLeg: number | null) {
        if (myLeg === null) return void this.canvas.band(SPECTATOR_TEXT, PANEL);
        const myGame = gameName(match.games[myLeg]);
        const text = myLeg === 0 ? `İlk Etap sende: ${myGame}` : `Sen ${myLeg + 1}. Etaptasın: ${myGame}`;
        this.canvas.band(text, ACCENT, { head: true });
    }

    private rules(gameKey: string | undefined) {
        if (!gameKey) return '';
        return (this.canvas.scene.scene.get(gameKey) as MiniGame | null)?.gameHelp.replace(/\n/g, ' ') ?? '';
    }

    private legX(grid: Grid, leg: number) {
        return AREA_X + NAME_WIDTH + (leg + 0.5) * grid.cellWidth;
    }

    private drawRace(match: MatchSnapshot, race: TeamRace, y: number, grid: Grid) {
        const { canvas } = this;
        const { scene, session } = canvas;
        const { room, myId: me } = session;
        const { rowHeight } = grid;
        const left = AREA_X;
        const color = teamColor(race.teamId);
        const mine = race.order.includes(me);
        const rowStart = canvas.container.list.length;
        canvas.keep(
            drawBox(scene.add.graphics(), left, y + 4, AREA_W, rowHeight - 10, {
                fill: mine ? HOVER : PANEL,
                shadow: 4,
                line: 3
            })
        );
        canvas.keep(scene.add.rectangle(left + 3, y + 7, 12, rowHeight - 16, color).setOrigin(0));
        canvas.keep(
            label(
                scene,
                left + 24,
                y + rowHeight / 2 - 12,
                short(`${mine ? '▶ ' : ''}${teamName(room, race.teamId)}`, 11),
                22,
                {
                    head: true,
                    origin: [0, 0.5],
                    color: hex(mine ? ACCENT : INK)
                }
            )
        );
        canvas.keep(
            label(
                scene,
                left + 24,
                y + rowHeight / 2 + 14,
                race.out ? 'elendi' : `${match.scores[race.teamId]} Sayı`,
                22,
                {
                    origin: [0, 0.5],
                    color: hex(MUTED)
                }
            )
        );

        const size = Math.min(56, rowHeight - 50);
        race.order.forEach((playerId, leg) => {
            const x = this.legX(grid, leg);
            const player = playerById(room, playerId);
            const ay = y + 8 + size / 2;
            const face = canvas.keep(avatar(scene, x, ay, player?.avatar ?? 0, size, color).setAlpha(player ? 1 : 0.4));
            if (playerId === me) scene.tweens.add({ targets: face, y: ay - 6, duration: 300, yoyo: true, repeat: -1 });
            if (player) canvas.spots.set(playerId, { x, y: ay - size / 2 });
            const chars = Math.floor(grid.cellWidth / 10);
            canvas.keep(label(scene, x, ay + size / 2 + 12, short(player?.name ?? '(ayrıldı)', chars), 20));
            canvas.keep(
                label(scene, x, ay + size / 2 + 30, short(gameName(match.games[leg]), chars + 2), 17, {
                    color: hex(MUTED)
                })
            );
        });
        // Elenen Takım bu Turu oynamaz: satırı soluk.
        if (race.out) canvas.container.list.slice(rowStart).forEach(obj => (obj as GameObjects.Image).setAlpha(0.4));
    }

    private drawRules(rules: string) {
        const { scene } = this.canvas;
        this.canvas.keep(box(scene, AREA_X, 556, AREA_W, 76, { fill: HOVER, shadow: 4 }));
        this.canvas.keep(label(scene, AREA_MID, 594, rules, 22, { wrap: AREA_W - 40 }));
    }

    // 3-2-1: Tur Açılışının (Oda Sahibinin saatiyle) son üç saniyesi; vakti geçmiş sayı gösterilmez. BAŞLA, yarış
    // başlayınca (Oda Sahibinin işaretiyle) gelir.
    private scheduleCountdown() {
        const { canvas } = this;
        const endsAt = canvas.session.phaseEndsAt;
        if (endsAt === null) return;
        for (let count = COUNTDOWN_FROM; count >= 1; count--) {
            const delay = endsAt - count * 1000 - Date.now();
            if (delay >= 0) canvas.later(delay, () => this.showCount(count));
        }
    }

    private showCount(count: number) {
        const { scene } = this.canvas;
        play('countdown');
        const number = this.canvas.keep(
            label(scene, AREA_MID, 340, String(count), 200, { head: true, shadow: true, color: hex(ALERT) })
        );
        scene.tweens.add({
            targets: number,
            scale: { from: 1.4, to: 1 },
            alpha: { from: 1, to: 0 },
            duration: 900,
            ease: 'Quad.easeIn'
        });
    }
}
