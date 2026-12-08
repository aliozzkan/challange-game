// PROTOTİP: Maç ekranında yarış: sağda Takım sütunları. Sütunlar aşağıdan yukarı tırmanır: 1. Etap altta, bitiş
// üstte. Oynamayan Oyuncuya sütunların üstünde Canlı Yayın penceresi (FeedWindow). Pano Oda her değiştiğinde yeniden
// çizilir.

import type { GameObjects } from 'phaser';
import { legResult, type MatchSnapshot, type TeamRace } from './MatchState.ts';
import { gameName } from '../picker/games.ts';
import type { FeedWindow } from './FeedWindow.ts';
import type { ViewKey } from './MatchScreenMemory.ts';
import { roundTitle, type StageCanvas, type StageView } from './StageView.ts';
import { playerOfLeg } from './legs.ts';
import { short } from './matchCards.ts';
import { statusBand } from './matchText.ts';
import { AREA_MID, racingLayout, type RacingLayout } from './matchLayout.ts';
import { playerById, teamName } from './roomLookup.ts';
import { GOOD, hex, HOVER, INK, MUTED, PANEL, teamColor } from '../../ui/palette.ts';
import { avatar, drawBox, label, medal } from '../../ui/widgets.ts';

const GO_DEPTH = 50; // görünümün üstünde; pano yenilense de yarıda kalmaz
const FINISH_SQUARE = 8;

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
        const go = label(scene, AREA_MID, 384, 'BAŞLA!', 130, { head: true, shadow: true, color: hex(GOOD) }).setDepth(
            GO_DEPTH
        );
        scene.tweens.add({ targets: go, scale: { from: 1.4, to: 1 }, duration: 250, ease: 'Back.easeOut' });
        scene.tweens.add({ targets: go, alpha: 0, delay: 650, duration: 350, onComplete: () => go.destroy() });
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
        parts.push(scene.add.rectangle(x + 4, top + 4, width - 8, head - 4, color).setOrigin(0));
        parts.push(
            label(
                scene,
                x + width / 2,
                top + head / 2 + 1,
                `${mine ? '▶ ' : ''}${teamName(session.room, race.teamId)}${race.out ? ' (elendi)' : ''}`,
                Math.min(22, width / 7),
                { head: true, color: hex(PANEL) }
            )
        );
        this.drawFinishLine(parts, x, top + head, width);
        for (let leg = 0; leg < match.games.length; leg++) this.drawLeg(column, leg, parts);
        this.canvas.keep(scene.add.container(0, 0, parts).setAlpha(race.out ? 0.4 : 1));
    }

    private drawFinishLine(parts: GameObjects.GameObject[], x: number, y: number, width: number) {
        const { scene } = this.canvas;
        const squares = Math.floor((width - 8) / FINISH_SQUARE);
        for (let i = 0; i < squares; i++) {
            parts.push(
                scene.add
                    .rectangle(x + 4 + i * FINISH_SQUARE, y, FINISH_SQUARE, FINISH_SQUARE, i % 2 ? PANEL : INK)
                    .setOrigin(0)
            );
        }
    }

    // Sütunda bir Etabın hücresi: oynayan Oyuncu, Mini Oyun, oynanıyorsa ilerleme, bittiyse Etap Sonucu rozeti.
    private drawLeg({ match, race, layout, x }: Column, leg: number, parts: GameObjects.GameObject[]) {
        const { scene, session, spots } = this.canvas;
        const { columnWidth: width, cell } = layout;
        const color = teamColor(race.teamId);
        const size = Math.min(48, cell - 22);
        const chars = Math.max(4, Math.floor((width - size - 30) / 10));
        const cy = layout.legY(leg);
        const done = leg < race.leg;
        const current = leg === race.leg && match.phase === 'racing' && !race.out;
        const playerId = playerOfLeg(match, race, leg);
        const player = playerById(session.room, playerId);

        if (done)
            parts.push(
                scene.add
                    .rectangle(x + 8, cy - cell / 2 + 3, width - 16, cell - 6, color)
                    .setOrigin(0)
                    .setAlpha(0.18)
            );
        if (current) {
            parts.push(
                drawBox(scene.add.graphics(), x + 8, cy - cell / 2 + 3, width - 16, cell - 6, {
                    fill: PANEL,
                    shadow: 0,
                    line: 3
                })
            );
            parts.push(
                scene.add.rectangle(x + 11, cy + cell / 2 - 9, (width - 22) * race.progress, 6, color).setOrigin(0)
            );
        }
        const ax = x + 14 + size / 2;
        const face = avatar(scene, ax, cy - 4, player?.avatar ?? 0, size, color).setAlpha(player || done ? 1 : 0.4);
        parts.push(face);
        if (current) scene.tweens.add({ targets: face, y: cy - 9, duration: 280, yoyo: true, repeat: -1 });
        if (player) spots.set(playerId, { x: ax, y: cy - 4 - size / 2 });
        const textX = ax + size / 2 + 8;
        parts.push(
            label(scene, textX, cy - 12, short(player?.name ?? '(ayrıldı)', chars), 22, {
                origin: [0, 0.5],
                color: hex(current || done ? INK : MUTED)
            })
        );
        parts.push(
            label(scene, textX, cy + 10, short(gameName(match.games[leg]), chars + 2), 18, {
                origin: [0, 0.5],
                color: hex(MUTED)
            })
        );

        // Etap Sonucu rozeti: rakipler bitirdikçe güncellenir; rakipsiz Etapta rozet yok.
        if (done) {
            const { rank, rivals } = legResult(match.legs, leg, race.teamId);
            const badge = rank !== null && rivals > 0 ? medal(scene, x + width - 22, cy - 14, rank) : null;
            if (badge) parts.push(badge);
        }
    }
}
