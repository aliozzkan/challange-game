// Ekranların ortak parçaları: yazı, kutu, düğme, Avatar, madalya, ses düğmesi ve Tepkiler.

import { GameObjects, Scene } from 'phaser';
import { isAvatar } from '../prototype/online/avatars.ts';
import { REACTIONS } from '../prototype/online/reactions.ts';
import { isMuted, setMuted } from '../prototype/online/sound.ts';
import { up } from './format.ts';
import { ACCENT, BODY, DIM, GOLD, HEAD, hex, HOVER, INK, MUTED, PANEL, TRACK } from './palette.ts';

/** Bir Oyuncunun Avatarının ekrandaki yeri (Tepkiler onun üstünde uçuşur). */
export type Spot = { x: number; y: number };

export type TextOptions = {
    color?: string;
    /** başlık fontu (Tiny5) */
    head?: boolean;
    /** varsayılan ortası */
    origin?: [number, number];
    /** sert siyah gölge (renkli zemin ya da renkli yazı) */
    shadow?: boolean;
    /** krem zemindeki ekran başlığı: siyah yazı, altın sarısı sert gölge */
    title?: boolean;
    align?: 'left' | 'center' | 'right';
    /** bu genişlikte satır kaydır */
    wrap?: number;
    /** büyük harfe çevirme (ör. link) */
    keepCase?: boolean;
};

export function label(scene: Scene, x: number, y: number, value: string, size: number, options: TextOptions = {}) {
    const text = scene.add
        .text(x, y, options.keepCase ? value : up(value), {
            fontFamily: options.head || options.title ? HEAD : BODY,
            fontSize: size,
            color: options.title ? hex(INK) : (options.color ?? hex(INK)),
            align: options.align ?? 'center',
            wordWrap: options.wrap ? { width: options.wrap } : undefined,
            lineSpacing: Math.round(size * 0.1)
        })
        .setOrigin(...(options.origin ?? [0.5, 0.5]));
    const offset = Math.max(2, Math.round(size / 14));
    if (options.title) text.setShadow(offset, offset, hex(ACCENT), 0, false, true);
    else if (options.shadow) text.setShadow(offset, offset, hex(INK), 0, false, true);
    return text;
}

/** Kendiliğinden geçen ekranlarda kalan süre: soldan sağa dolu, süre bittikçe kısalan çubuk. x, y sol üst köşe. */
export function timeBar(scene: Scene, x: number, y: number, w: number, ms: number, height = 8) {
    const track = scene.add.rectangle(x, y, w, height, TRACK).setOrigin(0);
    const fill = scene.add.rectangle(x, y, w, height, INK).setOrigin(0);
    scene.tweens.addCounter({
        from: w,
        to: 0,
        duration: ms,
        onUpdate: tween => fill.setSize(tween.getValue() ?? 0, height)
    });
    return [track, fill];
}

export type BoxOptions = { fill?: number; border?: number; shadow?: number; line?: number };

/** Graphics'e çerçeveli, gölgeli bir kutu çizer. x, y sol üst köşe. */
export function drawBox(g: GameObjects.Graphics, x: number, y: number, w: number, h: number, options: BoxOptions = {}) {
    const { fill = PANEL, border = INK, shadow = 6, line = 4 } = options;
    if (shadow) g.fillStyle(INK).fillRect(x + shadow, y + shadow, w, h);
    g.fillStyle(border).fillRect(x, y, w, h);
    g.fillStyle(fill).fillRect(x + line, y + line, w - 2 * line, h - 2 * line);
    return g;
}

export function box(scene: Scene, x: number, y: number, w: number, h: number, options: BoxOptions = {}) {
    return drawBox(scene.add.graphics(), x, y, w, h, options);
}

export type ButtonOptions = { fill?: number; color?: string; size?: number; enabled?: boolean; head?: boolean };

/** Ortası (x, y) olan bir düğme. Pasifken soluk görünür ve tıklanmaz. */
export function button(
    scene: Scene,
    x: number,
    y: number,
    w: number,
    h: number,
    value: string,
    onClick: () => void,
    options: ButtonOptions = {}
) {
    const enabled = options.enabled ?? true;
    const fill = enabled ? (options.fill ?? PANEL) : DIM;
    const g = scene.add.graphics();
    const draw = (color: number) => drawBox(g.clear(), -w / 2, -h / 2, w, h, { fill: color, shadow: enabled ? 4 : 0 });
    draw(fill);
    const text = label(scene, 0, 0, value, options.size ?? 22, {
        head: options.head ?? true,
        color: enabled ? (options.color ?? hex(INK)) : hex(MUTED)
    });
    const container = scene.add.container(x, y, [g, text]);
    if (!enabled) return container;
    const zone = scene.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => draw(HOVER));
    zone.on('pointerout', () => draw(fill));
    zone.on('pointerdown', onClick);
    container.add(zone);
    return container;
}

/** Ortası (x, y), kenarı size olan çerçeveli Avatar. Çerçeve Takımın rengi; İzleyicide nötr. */
export function avatar(scene: Scene, x: number, y: number, index: number, size: number, frame = INK) {
    const line = Math.max(2, Math.round(size / 14));
    const g = scene.add.graphics();
    g.fillStyle(frame).fillRect(-size / 2, -size / 2, size, size);
    g.fillStyle(PANEL).fillRect(-size / 2 + line, -size / 2 + line, size - 2 * line, size - 2 * line);
    // Pikseller eşit büyüsün diye iç kısım 12'nin katına yuvarlanır.
    const inner = Math.max(12, Math.floor((size - 2 * line - 2) / 12) * 12);
    const image = scene.add.image(0, 0, `avatar-${isAvatar(index) ? index : 0}`).setDisplaySize(inner, inner);
    return scene.add.container(x, y, [g, image]);
}

const MEDAL_COLORS = [GOLD, 0xb8bec6, 0xc07a3a]; // altın, gümüş, bronz

/** 1., 2., 3. için madalya; daha geride rozet yok (null). */
export function medal(scene: Scene, x: number, y: number, rank: number, radius = 11) {
    if (rank < 1 || rank > 3) return null;
    const g = scene.add.graphics();
    g.fillStyle(INK).fillCircle(2, 2, radius);
    g.fillStyle(INK).fillCircle(0, 0, radius);
    g.fillStyle(MEDAL_COLORS[rank - 1]).fillCircle(0, 0, radius - 3);
    const text = label(scene, 0, 1, String(rank), Math.round(radius * 1.4), { head: true });
    return scene.add.container(x, y, [g, text]);
}

/** Her ekranın köşesinde. */
export function soundButton(scene: Scene, x: number, y: number, origin: [number, number] = [0, 1]) {
    const w = 118;
    const h = 34;
    const g = box(scene, 0, 0, w, h, { shadow: 3, line: 3 });
    const text = label(scene, w / 2, h / 2 + 1, '', 22);
    const render = () => text.setText(isMuted() ? 'SES: KAPALI' : 'SES: AÇIK').setColor(hex(isMuted() ? MUTED : INK));
    render();
    const zone = scene.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
        setMuted(!isMuted());
        render();
    });
    return scene.add.container(x - origin[0] * w, y - origin[1] * h, [g, text, zone]).setDepth(40);
}

/** Tepki ikonu (x, y)'den yukarı süzülüp kaybolur. Ses yok. */
export function floatReaction(scene: Scene, x: number, y: number, reaction: number, scale = 4) {
    const icon = scene.add
        .image(x + (Math.random() * 16 - 8), y, `reaction-${reaction}`)
        .setScale(scale)
        .setDepth(60);
    scene.tweens.add({
        targets: icon,
        y: y - 70,
        alpha: 0,
        duration: 1600,
        ease: 'Quad.easeOut',
        onComplete: () => icon.destroy()
    });
    return icon;
}

const REACTION_SIZE = 46;
const REACTION_GAP = 10;
export const REACTION_BAR_WIDTH = REACTIONS.length * REACTION_SIZE + (REACTIONS.length - 1) * REACTION_GAP;

/** Ortası (x, y) olan Tepki çubuğu: 1–6 tuşları ve tıklanabilir düğmeler. */
export function reactionBar(scene: Scene, x: number, y: number, onPick: (reaction: number) => void) {
    const size = REACTION_SIZE;
    const width = REACTION_BAR_WIDTH;
    const items: GameObjects.GameObject[] = [];
    REACTIONS.forEach((art, i) => {
        const cx = -width / 2 + size / 2 + i * (size + REACTION_GAP);
        const g = scene.add.graphics();
        const draw = (fill: number) =>
            drawBox(g.clear(), cx - size / 2, -size / 2, size, size, { fill, shadow: 3, line: 3 });
        draw(PANEL);
        const icon = scene.add.image(cx, -2, `reaction-${i}`).setScale(3);
        const key = label(scene, cx + size / 2 - 7, size / 2 - 9, String(i + 1), 16, { color: hex(MUTED) });
        const zone = scene.add.zone(cx, 0, size, size).setInteractive({ useHandCursor: true });
        zone.on('pointerover', () => draw(HOVER));
        zone.on('pointerout', () => draw(PANEL));
        zone.on('pointerdown', () => onPick(i));
        zone.setName(art.name);
        items.push(g, icon, key, zone);
    });
    return scene.add.container(x, y, items);
}
