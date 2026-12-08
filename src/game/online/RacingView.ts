// Maç ekranında yarış: sağda Takım sütunları. Sütunlar aşağıdan yukarı tırmanır: 1. Etap altta, bitiş
// üstte. Oynamayan Oyuncuya sütunların üstünde Canlı Yayın penceresi (FeedWindow). Pano Oda her değiştiğinde yeniden
// çizilir.

import type { GameObjects } from 'phaser';
import { legResult, type MatchSnapshot, type TeamRace } from './MatchState.ts';
import { gameName } from '../minigames/games.ts';
import type { FeedWindow } from './FeedWindow.ts';
import type { ViewKey } from './MatchScreenMemory.ts';
import { roundTitle, type StageCanvas, type StageView } from './StageView.ts';
import { playerOfLeg } from './legs.ts';
import { statusBand } from './matchText.ts';
import { AREA_MID, GAME_NAME_EXTRA_CHARS, racingLayout, type RacingLayout } from './matchLayout.ts';
import { playerById, playerName, teamName } from './roomLookup.ts';
import { truncate } from '../ui/format.ts';
import { hex, HOVER, INK, MUTED, PANEL, teamColor } from '../ui/palette.ts';
import { flashGo } from '../ui/transitions.ts';
import { avatar, drawBox, label, medal, ORIGIN } from '../ui/widgets.ts';
import { HEIGHT } from '../screen.ts';

// Tur Açılışından yarışa geçişte BAŞLA!: büyükten küçülerek gelir. depth: görünümün üstünde; pano yenilense de
// yarıda kalmaz.
const GO = { size: 130, depth: 50, holdMs: 650, popFromScale: 1.4, popMs: 250 } as const;
const FINISH_SQUARE = 8;
const COLUMN_INSET = 4; // sütun çerçevesinin kalınlığı
const TEAM_NAME = { maxSize: 22, widthPerSize: 7 } as const;
const FADED_ALPHA = 0.4;
// Etap hücresi. x'ler sütunun solundan, y'ler hücrenin dikey ortasından.
const LEG = {
    insetX: 8,
    insetY: 3,
    doneAlpha: 0.18,
    progressInset: 11,
    progressBottom: 9,
    progressH: 6,
    avatarMax: 48,
    avatarMargin: 22, // hücre yüksekliğinden Avatara kalmayan
    avatarLeft: 14,
    avatarLift: 4,
    avatarBob: 5,
    avatarBobMs: 280,
    textGap: 8,
    textMargin: 30, // sütun genişliğinden Avatar dışında yazıya kalmayan
    minChars: 4,
    charWidth: 10, // harf başına yaklaşık piksel
    nameY: -12,
    nameSize: 22,
    gameY: 10,
    gameSize: 18,
    medalRight: 22,
    medalY: -14
} as const;

/** Çizilen Takım sütunu; x: sütunun solu. */
type Column = { match: MatchSnapshot; race: TeamRace; layout: RacingLayout; x: number };

export class RacingView implements StageView {
    readonly redrawsOnChange = true;
    readonly addsRoundPoints = false;

    constructor(
        private readonly canvas: StageCanvas,
        private readonly feedWindow: FeedWindow
    ) {}

    title(match: MatchSnapshot) {
        return roundTitle(match);
    }

    draw(match: MatchSnapshot) {
        this.drawMyStatusBand();
        const legs = match.games.length;
        const layout = racingLayout({ teams: match.races.length, legs, feedSpace: this.feedWindow.minHeight() });
        this.feedWindow.layout(layout.feedArea);
        match.races.forEach((race, column) => this.drawColumn({ match, race, layout, x: layout.columnX(column) }));
    }

    /** Tur Açılışından yarışa geçişte BAŞLA! */
    opened(previous: ViewKey | null) {
        if (previous?.stage === 'roundIntro') this.playGoBanner();
    }

    private playGoBanner() {
        const { scene } = this.canvas;
        const go = flashGo(scene, { ...GO, x: AREA_MID, y: HEIGHT / 2 });
        scene.tweens.add({
            targets: go,
            scale: { from: GO.popFromScale, to: 1 },
            duration: GO.popMs,
            ease: 'Back.easeOut'
        });
    }

    private drawMyStatusBand() {
        const { session } = this.canvas;
        const { text, teamId } = statusBand(session.room, session.myId, gameName);
        this.canvas.band(text, teamId === null ? PANEL : teamColor(teamId));
    }

    private drawColumn(column: Column) {
        const { match, race, layout, x } = column;
        const { scene, session } = this.canvas;
        const { columnWidth: width, head, top, height } = layout;
        const color = teamColor(race.teamId);
        const mine = race.order.includes(session.myId);
        const parts: GameObjects.GameObject[] = [];
        parts.push(drawBox(scene.add.graphics(), x, top, width, height, { fill: mine ? HOVER : PANEL, shadow: 5 }));
        parts.push(
            scene.add
                .rectangle(x + COLUMN_INSET, top + COLUMN_INSET, width - 2 * COLUMN_INSET, head - COLUMN_INSET, color)
                .setOrigin(0)
        );
        parts.push(
            label(
                scene,
                x + width / 2,
                top + head / 2 + 1,
                `${mine ? '▶ ' : ''}${teamName(session.room, race.teamId)}${race.out ? ' (elendi)' : ''}`,
                Math.min(TEAM_NAME.maxSize, width / TEAM_NAME.widthPerSize),
                { head: true, color: hex(PANEL) }
            )
        );
        this.drawFinishLine(parts, x, top + head, width);
        for (let leg = 0; leg < match.games.length; leg++) this.drawLeg(column, leg, parts);
        this.canvas.keep(scene.add.container(0, 0, parts).setAlpha(race.out ? FADED_ALPHA : 1));
    }

    private drawFinishLine(parts: GameObjects.GameObject[], x: number, y: number, width: number) {
        const { scene } = this.canvas;
        const squares = Math.floor((width - 2 * COLUMN_INSET) / FINISH_SQUARE);
        for (let i = 0; i < squares; i++) {
            parts.push(
                scene.add
                    .rectangle(
                        x + COLUMN_INSET + i * FINISH_SQUARE,
                        y,
                        FINISH_SQUARE,
                        FINISH_SQUARE,
                        i % 2 ? PANEL : INK
                    )
                    .setOrigin(0)
            );
        }
    }

    // Sütunda bir Etabın hücresi: oynayan Oyuncu, Mini Oyun, oynanıyorsa ilerleme, bittiyse Etap Sonucu rozeti.
    private drawLeg({ match, race, layout, x }: Column, leg: number, parts: GameObjects.GameObject[]) {
        const { scene, session, spots } = this.canvas;
        const { columnWidth: width, cell } = layout;
        const color = teamColor(race.teamId);
        const size = Math.min(LEG.avatarMax, cell - LEG.avatarMargin);
        const chars = Math.max(LEG.minChars, Math.floor((width - size - LEG.textMargin) / LEG.charWidth));
        const cy = layout.legY(leg);
        const done = leg < race.leg;
        const current = leg === race.leg && match.phase === 'racing' && !race.out;
        const playerId = playerOfLeg(match, race, leg);
        const player = playerById(session.room, playerId);

        const cellX = x + LEG.insetX;
        const cellY = cy - cell / 2 + LEG.insetY;
        const cellW = width - 2 * LEG.insetX;
        const cellH = cell - 2 * LEG.insetY;
        if (done)
            parts.push(scene.add.rectangle(cellX, cellY, cellW, cellH, color).setOrigin(0).setAlpha(LEG.doneAlpha));
        if (current) {
            parts.push(
                drawBox(scene.add.graphics(), cellX, cellY, cellW, cellH, {
                    fill: PANEL,
                    shadow: 0,
                    line: 3
                })
            );
            const progressW = (width - 2 * LEG.progressInset) * race.progress;
            const progressY = cy + cell / 2 - LEG.progressBottom;
            parts.push(
                scene.add.rectangle(x + LEG.progressInset, progressY, progressW, LEG.progressH, color).setOrigin(0)
            );
        }
        const ax = x + LEG.avatarLeft + size / 2;
        const ay = cy - LEG.avatarLift;
        const face = avatar(scene, ax, ay, player?.avatar ?? 0, size, color).setAlpha(player || done ? 1 : FADED_ALPHA);
        parts.push(face);
        if (current)
            scene.tweens.add({
                targets: face,
                y: ay - LEG.avatarBob,
                duration: LEG.avatarBobMs,
                yoyo: true,
                repeat: -1
            });
        if (player) spots.set(playerId, { x: ax, y: ay - size / 2 });
        const textX = ax + size / 2 + LEG.textGap;
        const game = truncate(gameName(match.games[leg]), chars + GAME_NAME_EXTRA_CHARS);
        parts.push(
            label(scene, textX, cy + LEG.nameY, truncate(playerName(session.room, playerId), chars), LEG.nameSize, {
                origin: ORIGIN.leftMiddle,
                color: hex(current || done ? INK : MUTED)
            })
        );
        parts.push(
            label(scene, textX, cy + LEG.gameY, game, LEG.gameSize, { origin: ORIGIN.leftMiddle, color: hex(MUTED) })
        );

        // Etap Sonucu rozeti: rakipler bitirdikçe güncellenir; rakipsiz Etapta rozet yok.
        if (done) {
            const { rank, rivals } = legResult(match.legs, leg, race.teamId);
            const badge =
                rank !== null && rivals > 0 ? medal(scene, x + width - LEG.medalRight, cy + LEG.medalY, rank) : null;
            if (badge) parts.push(badge);
        }
    }
}
