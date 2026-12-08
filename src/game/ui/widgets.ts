// Ekranların ortak parçaları: yazı, kutu, düğme, Avatar, madalya, ses düğmesi ve Tepkiler.

import { GameObjects, Scene } from 'phaser';
import { isAvatar } from '../prototype/online/avatars.ts';
import { REACTIONS } from '../prototype/online/reactions.ts';
import { isMuted, setMuted } from '../prototype/online/sound.ts';
import { up } from './format.ts';
import { ACCENT, BODY, DIM, GOLD, HEAD, hex, HOVER, INK, MUTED, PANEL, TRACK } from './palette.ts';

/** Yazının ya da kutunun ortası (Phaser origin). */
export const MIDDLE = 0.5;
/** Yazının hangi noktasının (x, y)'de durduğu. */
export const ORIGIN: Record<'center' | 'bottomCenter' | 'leftMiddle' | 'rightMiddle', [number, number]> = {
    center: [MIDDLE, MIDDLE],
    bottomCenter: [MIDDLE, 1],
    leftMiddle: [0, MIDDLE],
    rightMiddle: [1, MIDDLE]
};
/** Köşe düğmelerinin (ses, Geri Bildirim) derinliği: ekranın bütün parçalarının üstünde. */
export const CORNER_DEPTH = 40;
/** Kutu çerçevesinin kalınlığı. */
export const BOX_LINE = 4;

const LINE_SPACING = 0.1;
// Yazı gölgesi ve Avatar çerçevesi boyla birlikte kalınlaşır.
const SIZE_PER_STROKE_PX = 14;
const strokeFor = (size: number) => Math.max(2, Math.round(size / SIZE_PER_STROKE_PX));
const TIME_BAR_HEIGHT = 8;
const BOX_SHADOW = 6;
const BUTTON_SHADOW = 4;
const BUTTON_TEXT_SIZE = 22;
// Pikseller eşit büyüsün diye Avatarın iç kısmı çizimin piksel sayısının katına yuvarlanır.
const AVATAR_PIXELS = 12;
const MEDAL_RADIUS = 11;
const MEDAL_SHADOW = 2;
const MEDAL_LINE = 3;
const MEDAL_TEXT_PER_RADIUS = 1.4;
const SOUND_BUTTON = { w: 118, h: 34, line: 3, textSize: 22 };
const FLOAT = { scale: 4, jitter: 16, rise: 70, ms: 1600, depth: 60 };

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
            lineSpacing: Math.round(size * LINE_SPACING)
        })
        .setOrigin(...(options.origin ?? ORIGIN.center));
    const offset = strokeFor(size);
    if (options.title) text.setShadow(offset, offset, hex(ACCENT), 0, false, true);
    else if (options.shadow) text.setShadow(offset, offset, hex(INK), 0, false, true);
    return text;
}

/** Kendiliğinden geçen ekranlarda kalan süre: soldan sağa dolu, süre bittikçe kısalan çubuk. x, y sol üst köşe. */
export function timeBar(scene: Scene, x: number, y: number, w: number, ms: number, height = TIME_BAR_HEIGHT) {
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
    const { fill = PANEL, border = INK, shadow = BOX_SHADOW, line = BOX_LINE } = options;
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
    const draw = (color: number) =>
        drawBox(g.clear(), -w / 2, -h / 2, w, h, { fill: color, shadow: enabled ? BUTTON_SHADOW : 0 });
    draw(fill);
    const text = label(scene, 0, 0, value, options.size ?? BUTTON_TEXT_SIZE, {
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
    const line = strokeFor(size);
    const g = scene.add.graphics();
    g.fillStyle(frame).fillRect(-size / 2, -size / 2, size, size);
    g.fillStyle(PANEL).fillRect(-size / 2 + line, -size / 2 + line, size - 2 * line, size - 2 * line);
    const inner = Math.max(AVATAR_PIXELS, Math.floor((size - 2 * line - 2) / AVATAR_PIXELS) * AVATAR_PIXELS);
    const image = scene.add.image(0, 0, `avatar-${isAvatar(index) ? index : 0}`).setDisplaySize(inner, inner);
    return scene.add.container(x, y, [g, image]);
}

const SILVER = 0xb8bec6;
const BRONZE = 0xc07a3a;
const MEDAL_COLORS = [GOLD, SILVER, BRONZE];

/** 1., 2., 3. için madalya; daha geride rozet yok (null). */
export function medal(scene: Scene, x: number, y: number, rank: number, radius = MEDAL_RADIUS) {
    if (rank < 1 || rank > MEDAL_COLORS.length) return null;
    const g = scene.add.graphics();
    g.fillStyle(INK).fillCircle(MEDAL_SHADOW, MEDAL_SHADOW, radius);
    g.fillStyle(INK).fillCircle(0, 0, radius);
    g.fillStyle(MEDAL_COLORS[rank - 1]).fillCircle(0, 0, radius - MEDAL_LINE);
    const text = label(scene, 0, 1, String(rank), Math.round(radius * MEDAL_TEXT_PER_RADIUS), { head: true });
    return scene.add.container(x, y, [g, text]);
}

/** Her ekranın köşesinde. */
export function soundButton(scene: Scene, x: number, y: number, origin: [number, number] = [0, 1]) {
    const { w, h, line } = SOUND_BUTTON;
    const g = box(scene, 0, 0, w, h, { shadow: line, line });
    const text = label(scene, w / 2, h / 2 + 1, '', SOUND_BUTTON.textSize);
    const render = () => text.setText(isMuted() ? 'SES: KAPALI' : 'SES: AÇIK').setColor(hex(isMuted() ? MUTED : INK));
    render();
    const zone = scene.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
        setMuted(!isMuted());
        render();
    });
    return scene.add.container(x - origin[0] * w, y - origin[1] * h, [g, text, zone]).setDepth(CORNER_DEPTH);
}

/** Tepki ikonu (x, y)'den yukarı süzülüp kaybolur. Ses yok. */
export function floatReaction(scene: Scene, x: number, y: number, reaction: number, scale = FLOAT.scale) {
    const icon = scene.add
        .image(x + (Math.random() - MIDDLE) * FLOAT.jitter, y, `reaction-${reaction}`)
        .setScale(scale)
        .setDepth(FLOAT.depth);
    scene.tweens.add({
        targets: icon,
        y: y - FLOAT.rise,
        alpha: 0,
        duration: FLOAT.ms,
        ease: 'Quad.easeOut',
        onComplete: () => icon.destroy()
    });
    return icon;
}

const REACTION_SIZE = 46;
const REACTION_GAP = 10;
const REACTION_LINE = 3;
const REACTION_ICON_SCALE = 3;
const REACTION_ICON_LIFT = 2;
const REACTION_KEY = { right: 7, bottom: 9, size: 16 };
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
            drawBox(g.clear(), cx - size / 2, -size / 2, size, size, {
                fill,
                shadow: REACTION_LINE,
                line: REACTION_LINE
            });
        draw(PANEL);
        const icon = scene.add.image(cx, -REACTION_ICON_LIFT, `reaction-${i}`).setScale(REACTION_ICON_SCALE);
        const key = label(
            scene,
            cx + size / 2 - REACTION_KEY.right,
            size / 2 - REACTION_KEY.bottom,
            String(i + 1),
            REACTION_KEY.size,
            { color: hex(MUTED) }
        );
        const zone = scene.add.zone(cx, 0, size, size).setInteractive({ useHandCursor: true });
        zone.on('pointerover', () => draw(HOVER));
        zone.on('pointerout', () => draw(PANEL));
        zone.on('pointerdown', () => onPick(i));
        zone.setName(art.name);
        items.push(g, icon, key, zone);
    });
    return scene.add.container(x, y, items);
}
