// Skor Tablosu (GLOSSARY): Takımların Sayılarını sıralı gösteren tablo. Yalnızca Takım düzeyindedir.
// Her satırda sıra, Takım rengi ve adı, üye Avatarları, Hedef Sayıya doğru dolan çubuk ve liderle aradaki fark var.
// Maç ekranında sürekli, Tur Sonunda (kazanılan Sayı animasyonla eklenir) ve Maç sonunda gösterilir.

import { GameObjects, Scene } from 'phaser';
import type { RoomSnapshot } from './RoomState.ts';
import {
    ACCENT,
    avatar,
    drawBox,
    GOOD,
    hex,
    HOVER,
    INK,
    label,
    MUTED,
    PANEL,
    type Spot,
    teamColor,
    TRACK
} from './ui.ts';

const ROW_GAP = 8;
const MIN_ROW_HEIGHT = 70; // satırda üç kat var: ad ve Sayı, Avatarlar, çubuk

/** Skor Tablosunun yüksekliği (altına başka bir şey çizmek için). */
export const scoreboardHeight = (teams: number, rowHeight: number) =>
    34 + teams * (Math.max(MIN_ROW_HEIGHT, rowHeight) + ROW_GAP);

export type ScoreboardOptions = {
    rowHeight?: number;
    /**
     * Tur Sonu: Turdan önceki Sayılar. Satırlar önce eski Sayılarla çizilir,
     * delay ms sonra kazanılan Sayı eklenir ve sıra değiştiyse satırlar yer değiştirir.
     */
    before?: Record<number, number>;
    /** Tur Sonu: Turu alan Takım. */
    winner?: number | null;
    delay?: number;
};

type Row = {
    teamId: number;
    container: GameObjects.Container;
    rank: GameObjects.Text;
    score: GameObjects.Text;
    gap: GameObjects.Text;
    bar: GameObjects.Rectangle;
};

// Sıralama: çok Sayıdan aza, eşitlikte Takım sırası. Eşit Sayılı Takımlar aynı sırayı paylaşır.
const order = (scores: Record<number, number>, ids: number[]) =>
    [...ids].sort((a, b) => scores[b] - scores[a] || a - b);
const rankOf = (scores: Record<number, number>, ids: number[], id: number) =>
    1 + ids.filter(other => scores[other] > scores[id]).length;
const gapText = (scores: Record<number, number>, ids: number[], id: number) => {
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
    myId: string,
    options: ScoreboardOptions = {}
) {
    const match = room.match;
    const objects: GameObjects.GameObject[] = [];
    const spots = new Map<string, Spot>();
    if (!match) return { objects, spots };

    const rowHeight = Math.max(MIN_ROW_HEIGHT, options.rowHeight ?? 78);
    const ids = room.teams.map(t => t.id).filter(id => id in match.scores);
    const final = match.scores;
    const animate = options.before && options.winner != null;
    const start = animate ? options.before! : final;
    const target = match.targetScore;
    const myTeam = room.players.find(p => p.id === myId)?.teamId ?? null;
    const barWidth = w - 28;
    const rowY = (index: number) => y + 34 + index * (rowHeight + ROW_GAP);

    objects.push(label(scene, x, y + 10, 'Skor Tablosu', 20, { head: true, origin: [0, 0.5] }));

    const rows: Row[] = order(start, ids).map((teamId, index) => {
        const color = teamColor(teamId);
        const out = match.races.find(r => r.teamId === teamId)?.out ?? false;
        const mine = teamId === myTeam;
        const name = room.teams.find(t => t.id === teamId)?.name ?? '?';
        const g = drawBox(scene.add.graphics(), 0, 0, w, rowHeight, { fill: mine ? HOVER : PANEL, shadow: 4, line: 3 });
        const rank = label(scene, 14, 22, `${rankOf(start, ids, teamId)}.`, 24, { head: true, origin: [0, 0.5] });
        const swatch = scene.add.rectangle(54, 22, 16, 16, color).setStrokeStyle(2, INK);
        const title = label(scene, 70, 23, `${mine ? '▶ ' : ''}${name}`, 20, {
            head: true,
            origin: [0, 0.5],
            color: hex(mine ? ACCENT : INK)
        });
        const score = label(scene, w - 14, 22, `${start[teamId]}/${target}`, 26, {
            head: true,
            origin: [1, 0.5],
            color: hex(color)
        });
        const gap = label(scene, w - 14, 44, out ? 'ELENDİ' : gapText(start, ids, teamId), 20, {
            origin: [1, 0.5],
            color: hex(MUTED)
        });
        const track = scene.add.rectangle(14, rowHeight - 12, barWidth, 6, TRACK).setOrigin(0, 0.5);
        const bar = scene.add
            .rectangle(14, rowHeight - 12, barWidth * Math.min(1, start[teamId] / target), 6, color)
            .setOrigin(0, 0.5);
        const children: GameObjects.GameObject[] = [g, rank, swatch, title, score, gap, track, bar];

        // Üye Avatarları; Tepkiler bunların üstünde uçuşur.
        const members = room.players.filter(p => p.teamId === teamId);
        members.forEach((player, i) => children.push(avatar(scene, 26 + i * 24, 44, player.avatar, 20, color)));

        const container = scene.add.container(x, rowY(index), children).setAlpha(out ? 0.45 : 1);
        // Satır Tur Sonunda yer değiştirebilir; yer her sorulduğunda satırın o anki konumundan hesaplanır.
        members.forEach((player, i) =>
            spots.set(player.id, {
                x: x + 26 + i * 24,
                get y() {
                    return container.y + 34;
                }
            })
        );
        objects.push(container);
        return { teamId, container, rank, score, gap, bar };
    });

    if (!animate) return { objects, spots };

    const addRoundPointAndReorder = () => {
        const winnerRow = rows.find(row => row.teamId === options.winner);
        if (!winnerRow || !winnerRow.container.scene) return; // tablo bu arada yeniden çizildi
        winnerRow.score.setText(`${final[winnerRow.teamId]}/${target}`);
        scene.tweens.add({
            targets: winnerRow.bar,
            width: barWidth * Math.min(1, final[winnerRow.teamId] / target),
            duration: 500,
            ease: 'Quad.easeOut'
        });
        const plus = label(scene, x + w - 80, winnerRow.container.y + 22, '+1', 34, {
            head: true,
            shadow: true,
            color: hex(GOOD)
        }).setDepth(30);
        objects.push(plus);
        scene.tweens.add({ targets: plus, y: plus.y - 40, alpha: 0, duration: 1300, ease: 'Quad.easeOut' });

        const sorted = order(final, ids);
        rows.forEach(row => {
            row.rank.setText(`${rankOf(final, ids, row.teamId)}.`);
            const out = match.races.find(r => r.teamId === row.teamId)?.out ?? false;
            row.gap.setText(out ? 'ELENDİ' : gapText(final, ids, row.teamId));
            const to = rowY(sorted.indexOf(row.teamId));
            if (to !== row.container.y)
                scene.tweens.add({ targets: row.container, y: to, duration: 500, delay: 300, ease: 'Back.easeOut' });
        });
    };
    scene.time.delayedCall(options.delay ?? 1200, addRoundPointAndReorder);
    return { objects, spots };
}
