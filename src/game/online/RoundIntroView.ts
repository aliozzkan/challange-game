// Maç ekranında Tur Açılışı: her Takım bir satır, Avatarlar Etap sırasıyla; altlarında Mini Oyun. Sonunda
// 3-2-1 (BAŞLA yarışla gelir). İlk Etabı oynayan kuralları burada okur; onun Mini Oyunu ayrı bir geri sayım olmadan
// açılır.

import type { GameObjects } from 'phaser';
import { firstLegOf, ROUND_END_MS, ROUND_INTRO_MS, type MatchSnapshot, type TeamRace } from './MatchState.ts';
import { gameHelp, gameName } from '../minigames/games.ts';
import { guideOf, type Guide } from '../minigames/guides.ts';
import { GUIDE_ON_BAND, guideLine } from '../minigames/GuideView.ts';
import { followsRoundEnd, viewKeyOf, type ViewKey } from './MatchScreenMemory.ts';
import type { BreakSpec } from './BreakBar.ts';
import { roundTitle, type StageCanvas, type StageView } from './StageView.ts';
import { SPECTATOR_TEXT } from './matchText.ts';
import { AREA_MID, AREA_W, AREA_X, GAME_NAME_EXTRA_CHARS } from './matchLayout.ts';
import { playerById, playerName, teamName } from './roomLookup.ts';
import { play } from './sound.ts';
import { truncate } from '../ui/format.ts';
import { ACCENT, ALERT, hex, HOVER, INK, MUTED, PANEL, teamColor } from '../ui/palette.ts';
import { avatar, box, drawBox, label, ORIGIN } from '../ui/widgets.ts';
import { MS_PER_SECOND } from '../time.ts';

const NAME_WIDTH = 150;
const TOP = 96;
const LEG_HEAD = { h: 24, y: 8, size: 18 } as const; // satırların üstündeki "N. Etap" şeridi
const ROWS_BOTTOM = { withHelp: 540, withoutHelp: 628 } as const;
const ROW = {
    maxH: 118,
    boxTop: 4,
    boxBottom: 6,
    line: 3,
    stripeW: 12,
    textLeft: 24,
    nameY: -12,
    scoreY: 14,
    nameChars: 11,
    textSize: 22
} as const;
// Etap sütunundaki Avatar ve altındaki yazılar; y'ler satırın üstünden ya da Avatarın altından.
const LEG_CELL = {
    avatarMax: 56,
    avatarMargin: 50, // satır yüksekliğinden Avatara kalmayan
    avatarTop: 8,
    avatarBob: 6,
    avatarBobMs: 300,
    charWidth: 10, // harf başına yaklaşık piksel
    nameGap: 12,
    nameSize: 20,
    gameGap: 30,
    gameSize: 17
} as const;
const RULES = { top: 556, h: 76, padding: 20, size: 22, shadow: 4 } as const;
const COUNTDOWN_FROM = 3;
// 3-2-1'in her sayısı büyükten küçülerek gelir ve söner.
const COUNT_TEXT = { y: 340, size: 200, popFromScale: 1.4, ms: 900 } as const;
const FADED_ALPHA = 0.4;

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
        // İlk Etabı oynayan, Mini Oyunu geri sayımsız açacağı için Kılavuzunu (yoksa kurallarını) burada görür.
        const firstGame = myLeg === 0 ? match.games[0] : undefined;
        const guide = guideOf(firstGame);
        const rules = guide ? '' : this.rules(firstGame);

        const legs = match.games.length;
        const cellWidth = (AREA_W - NAME_WIDTH) / legs;
        const bottom = guide || rules ? ROWS_BOTTOM.withHelp : ROWS_BOTTOM.withoutHelp;
        const grid = { cellWidth, rowHeight: Math.min(ROW.maxH, (bottom - TOP - LEG_HEAD.h) / match.races.length) };
        match.games.forEach((_, leg) => {
            this.canvas.keep(
                label(this.canvas.scene, this.legX(grid, leg), TOP + LEG_HEAD.y, `${leg + 1}. Etap`, LEG_HEAD.size, {
                    head: true,
                    color: hex(MUTED)
                })
            );
        });
        match.races.forEach((race, row) => this.drawRace(match, race, TOP + LEG_HEAD.h + row * grid.rowHeight, grid));

        if (guide) this.drawGuide(guide);
        else if (rules) this.drawRules(rules);
        this.scheduleCountdown();
    }

    private drawMyLegBand(match: MatchSnapshot, myLeg: number | null) {
        if (myLeg === null)
            return void this.canvas.band(match.final ? 'Finale kalamadın: finalistleri izle' : SPECTATOR_TEXT, PANEL);
        const myGame = gameName(match.games[myLeg]);
        const text = myLeg === 0 ? `İlk Etap sende: ${myGame}` : `Sen ${myLeg + 1}. Etaptasın: ${myGame}`;
        this.canvas.band(text, ACCENT, { head: true });
    }

    private rules(gameKey: string | undefined) {
        return gameHelp(gameKey).replace(/\n/g, ' ');
    }

    private legX(grid: Grid, leg: number) {
        return AREA_X + NAME_WIDTH + leg * grid.cellWidth + grid.cellWidth / 2;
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
        const boxY = y + ROW.boxTop;
        const boxH = rowHeight - ROW.boxTop - ROW.boxBottom;
        canvas.keep(
            drawBox(scene.add.graphics(), left, boxY, AREA_W, boxH, {
                fill: mine ? HOVER : PANEL,
                shadow: 4,
                line: ROW.line
            })
        );
        canvas.keep(
            scene.add.rectangle(left + ROW.line, boxY + ROW.line, ROW.stripeW, boxH - 2 * ROW.line, color).setOrigin(0)
        );
        canvas.keep(
            label(
                scene,
                left + ROW.textLeft,
                y + rowHeight / 2 + ROW.nameY,
                truncate(`${mine ? '▶ ' : ''}${teamName(room, race.teamId)}`, ROW.nameChars),
                ROW.textSize,
                {
                    head: true,
                    origin: ORIGIN.leftMiddle,
                    color: hex(mine ? ACCENT : INK)
                }
            )
        );
        canvas.keep(
            label(
                scene,
                left + ROW.textLeft,
                y + rowHeight / 2 + ROW.scoreY,
                race.out ? 'elendi' : `${match.scores[race.teamId]} Sayı`,
                ROW.textSize,
                {
                    origin: ORIGIN.leftMiddle,
                    color: hex(MUTED)
                }
            )
        );

        const size = Math.min(LEG_CELL.avatarMax, rowHeight - LEG_CELL.avatarMargin);
        race.order.forEach((playerId, leg) => {
            const x = this.legX(grid, leg);
            const player = playerById(room, playerId);
            const ay = y + LEG_CELL.avatarTop + size / 2;
            const face = canvas.keep(
                avatar(scene, x, ay, player?.avatar ?? 0, size, color).setAlpha(player ? 1 : FADED_ALPHA)
            );
            if (playerId === me)
                scene.tweens.add({
                    targets: face,
                    y: ay - LEG_CELL.avatarBob,
                    duration: LEG_CELL.avatarBobMs,
                    yoyo: true,
                    repeat: -1
                });
            if (player) canvas.spots.set(playerId, { x, y: ay - size / 2 });
            const chars = Math.floor(grid.cellWidth / LEG_CELL.charWidth);
            const below = ay + size / 2;
            const name = truncate(playerName(room, playerId), chars);
            canvas.keep(label(scene, x, below + LEG_CELL.nameGap, name, LEG_CELL.nameSize));
            const game = truncate(gameName(match.games[leg]), chars + GAME_NAME_EXTRA_CHARS);
            canvas.keep(label(scene, x, below + LEG_CELL.gameGap, game, LEG_CELL.gameSize, { color: hex(MUTED) }));
        });
        // Elenen Takım bu Turu oynamaz: satırı soluk.
        if (race.out)
            canvas.container.list.slice(rowStart).forEach(obj => (obj as GameObjects.Image).setAlpha(FADED_ALPHA));
    }

    private drawGuide(guide: Guide) {
        const { scene } = this.canvas;
        this.drawHelpBand();
        const line = guideLine(scene, guide, GUIDE_ON_BAND);
        this.canvas.keep(line.setPosition(AREA_MID - line.width / 2, RULES.top + RULES.h / 2));
    }

    private drawRules(rules: string) {
        const { scene } = this.canvas;
        this.drawHelpBand();
        this.canvas.keep(
            label(scene, AREA_MID, RULES.top + RULES.h / 2, rules, RULES.size, { wrap: AREA_W - 2 * RULES.padding })
        );
    }

    private drawHelpBand() {
        this.canvas.keep(
            box(this.canvas.scene, AREA_X, RULES.top, AREA_W, RULES.h, { fill: HOVER, shadow: RULES.shadow })
        );
    }

    // 3-2-1: Tur Açılışının (Oda Sahibinin saatiyle) son üç saniyesi; vakti geçmiş sayı gösterilmez. BAŞLA, yarış
    // başlayınca (Oda Sahibinin işaretiyle) gelir.
    private scheduleCountdown() {
        const { canvas } = this;
        const endsAt = canvas.session.phaseEndsAt;
        if (endsAt === null) return;
        for (let count = COUNTDOWN_FROM; count >= 1; count--) {
            const delay = endsAt - count * MS_PER_SECOND - Date.now();
            if (delay >= 0) canvas.later(delay, () => this.showCount(count));
        }
    }

    private showCount(count: number) {
        const { scene } = this.canvas;
        play('countdown');
        const number = this.canvas.keep(
            label(scene, AREA_MID, COUNT_TEXT.y, String(count), COUNT_TEXT.size, {
                head: true,
                shadow: true,
                color: hex(ALERT)
            })
        );
        scene.tweens.add({
            targets: number,
            scale: { from: COUNT_TEXT.popFromScale, to: 1 },
            alpha: { from: 1, to: 0 },
            duration: COUNT_TEXT.ms,
            ease: 'Quad.easeIn'
        });
    }
}
