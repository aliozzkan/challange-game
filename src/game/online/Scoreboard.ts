// Skor Tablosu (GLOSSARY): Takımların Sayılarını sıralı gösteren tablo. Yalnızca Takım düzeyindedir.
// Her satırda sıra, Takım rengi ve adı, üye Avatarları, Hedef Sayıya doğru dolan çubuk ve liderle aradaki fark var.
// Maç ekranında sürekli, Tur Sonunda (kazanılan Sayı animasyonla eklenir) ve Maç sonunda gösterilir.

import { GameObjects, Scene } from 'phaser';
import type { RoomSnapshot } from './RoomState.ts';
import type { Ms, PlayerId, Score, TeamId } from './domain.ts';
import { isTeamOut, matchTeamIds, teamName, teamOf } from './roomLookup.ts';
import { standings } from './standings.ts';
import { ACCENT, GOOD, hex, HOVER, INK, MUTED, PANEL, teamColor, TRACK } from '../ui/palette.ts';
import { avatar, drawBox, label, type Spot, MIDDLE, ORIGIN } from '../ui/widgets.ts';

const ROW_GAP = 8;
const MIN_ROW_HEIGHT = 70; // satırda üç kat var: ad ve Sayı, Avatarlar, çubuk
const DEFAULT_ROW_HEIGHT = 78;
const HEADER = { titleY: 10, size: 20, h: 34 } as const;
// Satırın içi; x'ler satırın solundan, y'ler üstünden.
const ROW = {
    padX: 14,
    firstLineY: 22,
    secondLineY: 44,
    rankSize: 24,
    swatchX: 54,
    swatchSize: 16,
    swatchLine: 2,
    nameX: 70,
    nameY: 23,
    nameSize: 20,
    scoreSize: 26,
    gapSize: 20,
    barBottom: 12,
    barH: 6,
    avatarX: 26,
    avatarStep: 24,
    avatarSize: 20
} as const;
const OUT_ALPHA = 0.45;
// Turu alan Takımın satırında beliren "+Sayı"; riseMs boyunca yükselip söner.
const ROUND_POINTS = { right: 80, size: 34, depth: 30, rise: 40, riseMs: 1300 } as const;
// Kazanılan Sayı eklenince çubuk dolar; sıra değiştiyse satırlar biraz sonra yeni yerlerine kayar.
const ROUND_POINTS_MOVE = { barMs: 500, rowMs: 500, rowDelayMs: 300 } as const;

export type ScoreboardOptions = {
    rowHeight?: number;
    /**
     * Tur Sonu: satırlar önce Turdan önceki Sayılarla çizilir, bu kadar ms sonra Turu alan Takımın kazandığı Sayı
     * eklenir ve sıra değiştiyse satırlar yer değiştirir. Verilmezse ya da Turu alan Takım yoksa tablo son Sayılarla
     * çizilir.
     */
    roundPointsAfter?: Ms;
};

type Row = {
    teamId: TeamId;
    container: GameObjects.Container;
    rank: GameObjects.Text;
    score: GameObjects.Text;
    gap: GameObjects.Text;
    bar: GameObjects.Rectangle;
};

// Eşit Sayılı Takımlar aynı sırayı paylaşır.
const rankOf = (scores: Record<TeamId, Score>, ids: TeamId[], id: TeamId) =>
    1 + ids.filter(other => scores[other] > scores[id]).length;
const gapText = (scores: Record<TeamId, Score>, ids: TeamId[], id: TeamId) => {
    const gap = Math.max(...ids.map(other => scores[other])) - scores[id];
    return gap === 0 ? 'LİDER' : `-${gap}`;
};

/**
 * (x, y) sol üst köşe. Çizilen nesneleri ve Avatarların ekrandaki yerlerini (Tepkiler için) döner.
 * @param w genişlik
 */
export function scoreboard(
    scene: Scene,
    x: number,
    y: number,
    w: number,
    room: RoomSnapshot,
    myId: PlayerId,
    options: ScoreboardOptions = {}
) {
    const match = room.match;
    const objects: GameObjects.GameObject[] = [];
    const spots = new Map<string, Spot>();
    if (!match) return { objects, spots };

    const rowHeight = Math.max(MIN_ROW_HEIGHT, options.rowHeight ?? DEFAULT_ROW_HEIGHT);
    const ids = matchTeamIds(room);
    const final = match.scores;
    const roundWinner = match.roundWinner;
    const delay = options.roundPointsAfter;
    const animate = delay !== undefined && roundWinner !== null;
    const start = animate ? { ...final, [roundWinner]: final[roundWinner] - match.roundPoints } : final;
    const target = match.targetScore;
    const myTeam = teamOf(room, myId);
    const barWidth = w - 2 * ROW.padX;
    const rowY = (index: number) => y + HEADER.h + index * (rowHeight + ROW_GAP);

    objects.push(
        label(scene, x, y + HEADER.titleY, 'Skor Tablosu', HEADER.size, { head: true, origin: ORIGIN.leftMiddle })
    );

    const rows: Row[] = standings(start, ids).map((teamId, index) => {
        const color = teamColor(teamId);
        const out = isTeamOut(match, teamId);
        const mine = teamId === myTeam;
        const name = teamName(room, teamId);
        const g = drawBox(scene.add.graphics(), 0, 0, w, rowHeight, { fill: mine ? HOVER : PANEL, shadow: 4, line: 3 });
        const rankText = `${rankOf(start, ids, teamId)}.`;
        const rank = label(scene, ROW.padX, ROW.firstLineY, rankText, ROW.rankSize, {
            head: true,
            origin: ORIGIN.leftMiddle
        });
        const swatch = scene.add
            .rectangle(ROW.swatchX, ROW.firstLineY, ROW.swatchSize, ROW.swatchSize, color)
            .setStrokeStyle(ROW.swatchLine, INK);
        const title = label(scene, ROW.nameX, ROW.nameY, `${mine ? '▶ ' : ''}${name}`, ROW.nameSize, {
            head: true,
            origin: ORIGIN.leftMiddle,
            color: hex(mine ? ACCENT : INK)
        });
        const right = w - ROW.padX;
        const score = label(scene, right, ROW.firstLineY, `${start[teamId]}/${target}`, ROW.scoreSize, {
            head: true,
            origin: ORIGIN.rightMiddle,
            color: hex(color)
        });
        const gap = label(scene, right, ROW.secondLineY, out ? 'ELENDİ' : gapText(start, ids, teamId), ROW.gapSize, {
            origin: ORIGIN.rightMiddle,
            color: hex(MUTED)
        });
        const barY = rowHeight - ROW.barBottom;
        const track = scene.add.rectangle(ROW.padX, barY, barWidth, ROW.barH, TRACK).setOrigin(0, MIDDLE);
        const bar = scene.add
            .rectangle(ROW.padX, barY, barWidth * Math.min(1, start[teamId] / target), ROW.barH, color)
            .setOrigin(0, MIDDLE);
        const children: GameObjects.GameObject[] = [g, rank, swatch, title, score, gap, track, bar];

        // Üye Avatarları; Tepkiler bunların üstünde uçuşur.
        const members = room.players.filter(p => p.teamId === teamId);
        const avatarX = (i: number) => ROW.avatarX + i * ROW.avatarStep;
        members.forEach((player, i) =>
            children.push(avatar(scene, avatarX(i), ROW.secondLineY, player.avatar, ROW.avatarSize, color))
        );

        const container = scene.add.container(x, rowY(index), children).setAlpha(out ? OUT_ALPHA : 1);
        // Satır Tur Sonunda yer değiştirebilir; yer her sorulduğunda satırın o anki konumundan hesaplanır.
        members.forEach((player, i) =>
            spots.set(player.id, {
                x: x + avatarX(i),
                get y() {
                    return container.y + ROW.secondLineY - ROW.avatarSize / 2;
                }
            })
        );
        objects.push(container);
        return { teamId, container, rank, score, gap, bar };
    });

    if (!animate) return { objects, spots };

    const addRoundPointAndReorder = () => {
        const winnerRow = rows.find(row => row.teamId === roundWinner);
        if (!winnerRow || !winnerRow.container.scene) return; // tablo bu arada yeniden çizildi
        winnerRow.score.setText(`${final[winnerRow.teamId]}/${target}`);
        scene.tweens.add({
            targets: winnerRow.bar,
            width: barWidth * Math.min(1, final[winnerRow.teamId] / target),
            duration: ROUND_POINTS_MOVE.barMs,
            ease: 'Quad.easeOut'
        });
        const plusX = x + w - ROUND_POINTS.right;
        const plusY = winnerRow.container.y + ROW.firstLineY;
        const plus = label(scene, plusX, plusY, `+${match.roundPoints}`, ROUND_POINTS.size, {
            head: true,
            shadow: true,
            color: hex(GOOD)
        }).setDepth(ROUND_POINTS.depth);
        objects.push(plus);
        const risenY = plus.y - ROUND_POINTS.rise;
        scene.tweens.add({ targets: plus, y: risenY, alpha: 0, duration: ROUND_POINTS.riseMs, ease: 'Quad.easeOut' });

        const sorted = standings(final, ids);
        rows.forEach(row => {
            row.rank.setText(`${rankOf(final, ids, row.teamId)}.`);
            row.gap.setText(isTeamOut(match, row.teamId) ? 'ELENDİ' : gapText(final, ids, row.teamId));
            const to = rowY(sorted.indexOf(row.teamId));
            if (to !== row.container.y)
                scene.tweens.add({
                    targets: row.container,
                    y: to,
                    duration: ROUND_POINTS_MOVE.rowMs,
                    delay: ROUND_POINTS_MOVE.rowDelayMs,
                    ease: 'Back.easeOut'
                });
        });
    };
    scene.time.delayedCall(delay, addRoundPointAndReorder);
    return { objects, spots };
}
