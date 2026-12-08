// Oyunun görsel dili: "Kartuş Kutusu" (.scratch/arayuz/issues/01). Krem zemin, kalın siyah çerçeve, sert gölge,
// büyük harf piksel yazı. Bütün ekranlar renkleri, yazıları ve ortak parçaları buradan alır.
//
// Fontlar index.html'de yüklenir: başlıklar Tiny5, gövde Jersey 10 (ikisi de Ğ, Ş, İ'yi doğru çizer).
// Avatar ve Tepki ikonları dosya değil, avatars.ts ve reactions.ts'teki piksel verisinden üretilen dokulardır.

import { GameObjects, Scene, Textures } from 'phaser';
import { AVATAR_COUNT, AVATARS, isAvatar, PIXEL_BASE, type PixelArt } from './avatars.ts';
import { REACTIONS } from './reactions.ts';
import { isMuted, setMuted } from './sound.ts';

/** Bir Oyuncunun Avatarının ekrandaki yeri (Tepkiler onun üstünde uçuşur). */
export type Spot = { x: number; y: number };

// ---- Palet ----
/** zemin */
export const BG = 0xf2ead3;
/** kutu içi */
export const PANEL = 0xfffaf0;
/** üstüne gelinen düğme, vurgulu kutu */
export const HOVER = 0xfff1c2;
/** boş kulvar ve çubuk */
export const TRACK = 0xd8cfb4;
/** pasif kutu */
export const DIM = 0xe2d9bf;
/** çerçeve ve yazı */
export const INK = 0x1b1b1b;
/** ikincil yazı, İzleyici çerçevesi */
export const MUTED = 0x6b6355;
/** vurgu (sarı-altın) */
export const ACCENT = 0xc98a00;
/** uyarı (kırmızı) */
export const ALERT = 0xd7263d;
/** olumlu (yeşil) */
export const GOOD = 0x1e9e4a;
export const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/** Takım id'si bu listedeki sırasıdır: Kırmızı, Mavi, Yeşil, Sarı. */
export const TEAM_COLORS = [0xd7263d, 0x1b65d4, 0x1e9e4a, 0xe4a400];
export const teamColor = (teamId: number | null | undefined) =>
    teamId == null ? MUTED : (TEAM_COLORS[teamId] ?? MUTED);

export const HEAD = 'Tiny5';
export const BODY = '"Jersey 10"';

/** Türkçe büyük harf: i → İ, ı → I. */
export const up = (value: string) => value.toLocaleUpperCase('tr');

/** 4235 ms → "4,2 SN" */
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} SN`;

// ---- Piksel dokular ----
function pixelTexture(scene: Scene, key: string, art: PixelArt, base: Record<string, string> = {}) {
    if (scene.textures.exists(key)) return;
    const canvas = document.createElement('canvas');
    canvas.width = art.rows[0].length;
    canvas.height = art.rows.length;
    const ctx = canvas.getContext('2d')!;
    art.rows.forEach((row, y) =>
        [...row].forEach((cell, x) => {
            const color = art.palette[cell] ?? base[cell];
            if (cell === '.' || !color) return;
            ctx.fillStyle = color;
            ctx.fillRect(x, y, 1, 1);
        })
    );
    // NEAREST: büyütülen pikseller bulanıklaşmasın, keskin kare kalsın.
    scene.textures.addCanvas(key, canvas)?.setFilter(Textures.FilterMode.NEAREST);
}

/** Avatar ve Tepki dokularını bir kez üretir. Her ekran create() başında çağırır (ikinci çağrı hiçbir şey yapmaz). */
export function prepareArt(scene: Scene) {
    AVATARS.forEach((art, i) => pixelTexture(scene, `avatar-${i}`, art, PIXEL_BASE));
    REACTIONS.forEach((art, i) => pixelTexture(scene, `reaction-${i}`, art));
    pixelTexture(scene, 'crown', CROWN);
    pixelTexture(scene, 'eye', EYE);
}

// Canlı Yayının izlenme sayacındaki göz.
const EYE: PixelArt = {
    name: 'Göz',
    palette: { k: '#1b1b1b', w: '#fffaf0' },
    rows: ['...kkk...', '.kkwwwkk.', 'kwwkkkwwk', 'kwwkkkwwk', '.kkwwwkk.', '...kkk...']
};

// Etap Kralının tacı.
const CROWN: PixelArt = {
    name: 'Taç',
    palette: { y: '#e4a400', r: '#d7263d', k: '#1b1b1b', w: '#fff1c2' },
    rows: [
        '...k.....k.....k...',
        '..kyk...kyk...kyk..',
        '..kyyk.kyyyk.kyyk..',
        '.kyyyykyyyyykyyyyk.',
        '.kyywyyyyryyyyywyyk',
        '.kyyyyyyyyyyyyyyyyk',
        '.kkkkkkkkkkkkkkkkkk'
    ]
};

// ---- Yazı ----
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

// ---- Ekran geçişleri ----
// Bütün ekranlar aynı geçişi kullanır: sahne değişirken kısa bir karartma (çıkarken kararır, girerken açılır);
// aynı ekranda aşama değişirken değişen içerik yandan kayarak gelir, sabit parçalar (Skor Tablosu) yerinde kalır.
export const FADE_MS = 200;
const leaving = new WeakSet<Scene>();

/** Sahne açılırken create() içinde çağrılır. */
export function enterScene(scene: Scene) {
    leaving.delete(scene);
    scene.cameras.main.fadeIn(FADE_MS, 27, 27, 27);
}

/**
 * Sahneden kararak çıkar. Çıkış başladıysa sonraki çağrılar yok sayılır.
 * @param before yeni sahne açılmadan hemen önce çalışır.
 */
export function leaveScene(scene: Scene, key: string, data: object = {}, before?: () => void) {
    if (leaving.has(scene)) return;
    leaving.add(scene);
    scene.cameras.main.fadeOut(FADE_MS, 27, 27, 27);
    scene.time.delayedCall(FADE_MS, () => {
        before?.();
        scene.scene.start(key, data);
    });
}

export const isLeaving = (scene: Scene) => leaving.has(scene);

export function slideIn(scene: Scene, target: GameObjects.Container) {
    scene.tweens.killTweensOf(target);
    scene.tweens.add({
        targets: target,
        x: { from: 40, to: 0 },
        alpha: { from: 0, to: 1 },
        duration: FADE_MS + 100,
        ease: 'Quad.easeOut'
    });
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

// ---- Kutu ----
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

// ---- Düğme ----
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

// ---- Avatar ----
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

// ---- Etap Sonucu rozeti ----
const MEDAL_COLORS = [0xe4a400, 0xb8bec6, 0xc07a3a]; // altın, gümüş, bronz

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

// ---- Ses düğmesi ----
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

// ---- Tepki ----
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

/** Ortası (x, y) olan Tepki çubuğu: 1–6 tuşları ve tıklanabilir düğmeler. */
export function reactionBar(scene: Scene, x: number, y: number, onPick: (reaction: number) => void) {
    const size = 46;
    const gap = 10;
    const width = REACTIONS.length * size + (REACTIONS.length - 1) * gap;
    const items: GameObjects.GameObject[] = [];
    REACTIONS.forEach((art, i) => {
        const cx = -width / 2 + size / 2 + i * (size + gap);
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

// ---- Bu cihazda seçilen Avatar ----
const AVATAR_KEY = 'challange-race-avatar';

/** İlk ziyarette rastgele bir Avatar verilir ve hatırlanır. */
export function savedAvatar(): number {
    try {
        const stored = localStorage.getItem(AVATAR_KEY);
        if (stored !== null && isAvatar(Number(stored))) return Number(stored);
    } catch {
        /* localStorage yoksa her seferinde rastgele */
    }
    const picked = Math.floor(Math.random() * AVATAR_COUNT);
    saveAvatar(picked);
    return picked;
}

export function saveAvatar(value: number) {
    try {
        localStorage.setItem(AVATAR_KEY, String(value));
    } catch {
        /* yalnızca bu oturumda */
    }
}
