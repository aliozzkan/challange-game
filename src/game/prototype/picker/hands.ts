// PROTOTİP: El becerisi ve zamanlama oyunları (18–24).

import { GameObjects, Input } from 'phaser';
import { BOX, GREEN, MiniGame, YELLOW, pick, rnd, shuffle } from './MiniGame';

// 18. Tuşa Abanma: BOŞLUK'a 40 kez bas.
export class Mash extends MiniGame {
    private count = 0;
    private bar!: GameObjects.Rectangle;

    constructor () {
        super('Mash', 'TUŞA ABANMA', 'BOŞLUK tuşuna 40 kez bas.\nBasılı tutmak sayılmaz.');
    }

    protected begin () {
        this.count = 0;
        this.progress(0, 40);
        this.rect(512, 400, 608, 68, BOX);
        this.bar = this.track(this.add.rectangle(212, 400, 0, 56, YELLOW).setOrigin(0, 0.5));
        this.text(512, 520, 'BOŞLUK!  BOŞLUK!  BOŞLUK!', 32);
    }

    protected onKey (key: string, event: KeyboardEvent) {
        // event.repeat: tuş basılı tutulunca tarayıcının kendiliğinden ürettiği tekrarlar.
        if (key !== ' ' || event.repeat) return;
        this.count++;
        this.bar.setSize(this.count * 15, 56);
        this.progress(this.count, 40);
        if (this.count >= 40) this.win();
    }
}

// 19. Ok Dizisi: 20 oku sırayla bas.
const ARROWS: Record<string, string> = { ArrowLeft: '←', ArrowUp: '↑', ArrowRight: '→', ArrowDown: '↓' };

export class Arrows extends MiniGame {
    private sequence: string[] = [];
    private glyphs: GameObjects.Text[] = [];
    private position = 0;

    constructor () {
        super('Arrows', 'OK DİZİSİ', 'Okları soldan sağa sırayla,\nklavyenin ok tuşlarıyla bas. 20 ok.');
    }

    protected begin () {
        this.position = 0;
        this.progress(0, 20);
        this.sequence = Array.from({ length: 20 }, () => pick(Object.keys(ARROWS)));
        this.glyphs = this.sequence.map((key, i) =>
            this.text(134 + (i % 10) * 84, 330 + Math.floor(i / 10) * 130, ARROWS[key], 64, '#8a93a6'));
        this.glyphs[0].setColor('#ffffff');
    }

    protected onKey (key: string, event: KeyboardEvent) {
        if (!(key in ARROWS)) return;
        event.preventDefault();   // ok tuşları sayfayı kaydırmasın
        if (key !== this.sequence[this.position]) return this.miss(300);
        this.glyphs[this.position].setColor('#6bd36b');
        this.position++;
        this.progress(this.position, 20);
        if (this.position >= 20) return this.win();
        this.glyphs[this.position].setColor('#ffffff');
    }
}

// 20. Tam Zamanında: ibre yeşil bölgedeyken BOŞLUK.
export class Timing extends MiniGame {
    private hits = 0;
    private sweepStart = 0;
    private zone!: GameObjects.Rectangle;
    private needle!: GameObjects.Rectangle;

    constructor () {
        super('Timing', 'TAM ZAMANINDA', 'İbre yeşil bölgenin üstündeyken BOŞLUK\'a bas.\n5 isabet.');
    }

    protected begin () {
        this.hits = 0;
        this.sweepStart = this.time.now;
        this.rect(512, 400, 700, 60, BOX);
        this.zone = this.track(this.add.rectangle(0, 400, 90, 60, GREEN));
        this.needle = this.track(this.add.rectangle(162, 400, 8, 96, 0xffffff));
        this.placeZone();
    }

    private placeZone () {
        this.zone.x = 220 + rnd(584);
        this.progress(this.hits, 5);
    }

    // Her kare: ibreyi zamana göre bir uçtan diğerine götürüp getir (0.8 saniyede bir geçiş).
    protected tick () {
        const t = (this.time.now - this.sweepStart) / 800;
        const p = Math.abs((t % 2) - 1);   // 1 → 0 → 1 arasında gidip gelen değer
        this.needle.x = 162 + p * 700;
    }

    protected onKey (key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        if (Math.abs(this.needle.x - this.zone.x) > 45) return this.miss(300);
        if (++this.hits >= 5) this.win(); else this.placeZone();
    }
}

// 21. Dar Yol: fareyi koridorun içinden, duvara değmeden sona götür.
const HALF = 24;   // koridorun yarı genişliği
const CORNERS: [number, number][] = [[110, 260], [400, 260], [400, 580], [660, 580], [660, 300], [920, 300]];

export class NarrowPath extends MiniGame {
    private points: [number, number][] = [];
    private walls: { cx: number; cy: number; w: number; h: number }[] = [];
    private marks: GameObjects.Arc[] = [];
    private dot!: GameObjects.Arc;
    private reached = 0;        // en son ulaşılan köşe; düşünce buraya dönülür
    private carrying = false;   // fare şu an yolda mı

    constructor () {
        super('NarrowPath', 'DAR YOL', 'Fareyi sarı noktaya getir, sonra koridordan çıkmadan\nsıradaki noktaya götür. Çıkarsan son yeşil noktaya dönersin.');
    }

    protected setup () {
        this.input.on('pointermove', (pointer: Input.Pointer) => this.move(pointer.x, pointer.y));
    }

    protected begin () {
        const flip = rnd(2) === 1;   // yolu yarı ihtimalle dikey çevir, ezberlenmesin
        this.points = CORNERS.map(([x, y]) => [x, flip ? 840 - y : y]);
        this.reached = 0;
        this.carrying = false;
        this.progress(0, 5);

        // Her iki köşe arası bir dikdörtgen koridor.
        this.walls = [];
        for (let i = 0; i < this.points.length - 1; i++) {
            const [ax, ay] = this.points[i];
            const [bx, by] = this.points[i + 1];
            const wall = { cx: (ax + bx) / 2, cy: (ay + by) / 2, w: Math.abs(bx - ax) + HALF * 2, h: Math.abs(by - ay) + HALF * 2 };
            this.walls.push(wall);
            this.track(this.add.rectangle(wall.cx, wall.cy, wall.w, wall.h, BOX));
        }
        this.marks = this.points.map(([x, y]) => this.circle(x, y, 14, 0x8a93a6));
        this.dot = this.circle(0, 0, 8, 0xffffff).setVisible(false);
        this.paintMarks();
    }

    private paintMarks () {
        this.marks.forEach((mark, i) => mark.setFillStyle(i < this.reached ? GREEN : i === this.reached ? YELLOW : 0x8a93a6));
    }

    private move (x: number, y: number) {
        if (!this.playing) return;
        const near = (i: number) => Math.hypot(x - this.points[i][0], y - this.points[i][1]) < 18;

        if (!this.carrying) {
            if (!near(this.reached)) return;   // yola yalnızca sarı noktadan girilir
            this.carrying = true;
            this.dot.setVisible(true);
        }
        this.dot.setPosition(x, y);

        const inside = this.walls.some(w => Math.abs(x - w.cx) <= w.w / 2 && Math.abs(y - w.cy) <= w.h / 2);
        if (!inside) {
            this.carrying = false;
            this.dot.setVisible(false);
            this.mistakes++;
            this.cameras.main.shake(100, 0.006);
            return;
        }
        if (near(this.reached + 1)) {
            this.reached++;
            this.progress(this.reached, 5);
            if (this.reached >= 5) return this.win();
            this.paintMarks();
        }
    }
}

// 22. Yerine Sürükle: her şekli kendi gölgesine bırak.
type ShapeMaker = (scene: MiniGame, x: number, y: number, color: number) => GameObjects.Shape;
const SHAPE_MAKERS: ShapeMaker[] = [
    (s, x, y, c) => s.add.circle(x, y, 36, c),
    (s, x, y, c) => s.add.rectangle(x, y, 66, 66, c),
    (s, x, y, c) => s.add.rectangle(x, y, 100, 40, c),
    (s, x, y, c) => s.add.rectangle(x, y, 40, 100, c),
    (s, x, y, c) => s.add.triangle(x, y, 0, 72, 40, 0, 80, 72, c),
    (s, x, y, c) => s.add.star(x, y, 5, 18, 40, c)
];
const SHAPE_COLORS = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0xab47bc, 0xff8a65];

export class DragToShadow extends MiniGame {
    private placed = 0;

    constructor () {
        super('DragToShadow', 'YERİNE SÜRÜKLE', 'Alttaki her şekli fareyle tutup\nüstteki kendi gölgesine bırak. 6 şekil.');
    }

    protected begin () {
        this.placed = 0;
        this.progress(0, 6);
        const slotOrder = shuffle([0, 1, 2, 3, 4, 5]);
        const homeOrder = shuffle([0, 1, 2, 3, 4, 5]);

        SHAPE_MAKERS.forEach((make, i) => {
            const slot = { x: 137 + slotOrder[i] * 150, y: 260 };
            const home = { x: 137 + homeOrder[i] * 150, y: 580 };
            this.track(make(this, slot.x, slot.y, 0x2a3040).setStrokeStyle(2, 0xffffff, 0.4));

            const piece = this.track(make(this, home.x, home.y, SHAPE_COLORS[i])).setDepth(1);
            // draggable: Phaser bu nesne için 'drag' ve 'dragend' olaylarını üretir.
            piece.setInteractive({ draggable: true, useHandCursor: true });
            piece.on('drag', (_pointer: Input.Pointer, x: number, y: number) => {
                if (this.playing) piece.setPosition(x, y);
            });
            piece.on('dragend', () => {
                if (Math.hypot(piece.x - slot.x, piece.y - slot.y) > 45) {
                    piece.setPosition(home.x, home.y);   // yanlış yere bırakıldı: yerine dön
                    return;
                }
                piece.setPosition(slot.x, slot.y).disableInteractive();
                this.progress(++this.placed, 6);
                if (this.placed >= 6) this.win();
            });
        });
    }
}

// 23. Noktaları Birleştir: fareyi bırakmadan 1'den 10'a.
export class ConnectDots extends MiniGame {
    private points: { x: number; y: number }[] = [];
    private dots: GameObjects.Arc[] = [];
    private line!: GameObjects.Graphics;
    private reached = 0;      // birleştirilen nokta sayısı
    private drawing = false;

    constructor () {
        super('ConnectDots', 'NOKTALARI BİRLEŞTİR', '1 numaraya basılı tut ve fareyi bırakmadan\nnoktaları sırayla 10\'a kadar birleştir.\nBırakırsan baştan başlarsın.');
    }

    protected setup () {
        this.input.on('pointerdown', (p: Input.Pointer) => {
            if (!this.playing || !this.hit(p, 0)) return;
            this.drawing = true;
            this.reached = 1;
            this.paint(p);
        });
        this.input.on('pointermove', (p: Input.Pointer) => {
            if (!this.playing || !this.drawing) return;
            if (this.hit(p, this.reached)) {
                this.reached++;
                this.progress(this.reached, 10);
                if (this.reached >= 10) return this.win();
            }
            this.paint(p);
        });
        this.input.on('pointerup', () => {
            if (!this.playing || !this.drawing) return;
            this.drawing = false;
            this.reached = 0;
            this.mistakes++;
            this.progress(0, 10);
            this.paint();
        });
    }

    protected begin () {
        this.reached = 0;
        this.drawing = false;
        this.progress(0, 10);
        this.points = [];
        while (this.points.length < 10) {
            const p = { x: 120 + rnd(784), y: 190 + rnd(480) };
            if (this.points.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 110)) this.points.push(p);
        }
        // Graphics: üstüne çizgi çizebildiğimiz boş bir katman. Noktalardan önce eklenince altlarında kalır.
        this.line = this.track(this.add.graphics());
        this.dots = this.points.map((p, i) => {
            const dot = this.circle(p.x, p.y, 24, BOX);
            this.text(p.x, p.y, String(i + 1), 22);
            return dot;
        });
    }

    private hit (p: Input.Pointer, i: number) {
        return Math.hypot(p.x - this.points[i].x, p.y - this.points[i].y) < 26;
    }

    private paint (pointer?: Input.Pointer) {
        this.dots.forEach((dot, i) => dot.setFillStyle(i < this.reached ? GREEN : BOX));
        this.line.clear().lineStyle(6, YELLOW);
        for (let i = 1; i < this.reached; i++) {
            this.line.lineBetween(this.points[i - 1].x, this.points[i - 1].y, this.points[i].x, this.points[i].y);
        }
        if (pointer && this.reached > 0) {
            const last = this.points[this.reached - 1];
            this.line.lineBetween(last.x, last.y, pointer.x, pointer.y);
        }
    }
}

// 24. Boruları Çevir: parçaları tıklayarak döndür, giriş ile çıkış birleşsin.
// Her parçanın açık uçları bir bit maskesiyle tutuluyor: yukarı 1, sağ 2, aşağı 4, sol 8.
const UP = 1, RIGHT = 2, DOWN = 4, LEFT = 8;
const turn = (mask: number) => ((mask << 1) & 15) | (mask >> 3);   // 90° saat yönünde döndür
const SIDES: [number, number, number][] = [[UP, 0, -1], [RIGHT, 1, 0], [DOWN, 0, 1], [LEFT, -1, 0]];
const TILE = 120;
// Sol üstten girip sağ alttan çıkan dört olası yol (sütun, satır).
const ROUTES: [number, number][][] = [
    [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
    [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]
];

export class Pipes extends MiniGame {
    private round = 0;

    constructor () {
        super('Pipes', 'BORULARI ÇEVİR', 'Parçaları tıklayarak döndür.\nSol üstteki giriş ile sağ alttaki çıkış birleşsin.\n2 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.round, 2);

        // Yoldaki her parçanın çözümdeki maskesi: önceki ve sonraki parçaya bakan iki uç.
        const route = pick(ROUTES);
        const sideTo = (from: [number, number], to: [number, number]) =>
            SIDES.find(([, dx, dy]) => dx === to[0] - from[0] && dy === to[1] - from[1])![0];
        const need = new Map<number, number>();
        route.forEach((cell, i) => {
            const a = i === 0 ? LEFT : sideTo(cell, route[i - 1]);
            const b = i === route.length - 1 ? RIGHT : sideTo(cell, route[i + 1]);
            need.set(cell[1] * 3 + cell[0], a | b);
        });

        const masks: number[] = [];
        for (let i = 0; i < 9; i++) {
            const x = 392 + (i % 3) * TILE;
            const y = 290 + Math.floor(i / 3) * TILE;
            const solved = need.get(i);
            // Yoldaki parçalar çözümden 1–3 çeyrek tur döndürülür; diğerleri rastgele dolgu parçasıdır.
            let mask = solved ?? pick([UP | DOWN, UP | RIGHT]);
            for (let t = solved === undefined ? rnd(4) : 1 + rnd(3); t > 0; t--) mask = turn(mask);
            masks.push(mask);

            const tile = this.rect(x, y, TILE - 8, TILE - 8, BOX);
            const pipe = this.track(this.add.graphics()).setPosition(x, y);
            const draw = () => {
                pipe.clear().lineStyle(20, YELLOW);
                SIDES.forEach(([side, dx, dy]) => {
                    if (masks[i] & side) pipe.lineBetween(0, 0, dx * 56, dy * 56);
                });
                pipe.fillStyle(YELLOW).fillCircle(0, 0, 10);
            };
            draw();
            this.click(tile, () => {
                masks[i] = turn(masks[i]);
                draw();
                if (![...need].every(([index, mask]) => masks[index] === mask)) return;
                if (++this.round >= 2) this.win(); else this.next();
            });
        }
        this.text(392 - TILE / 2 - 30, 290, '▶', 36, '#6bd36b');
        this.text(392 + 2.5 * TILE + 30, 290 + 2 * TILE, '▶', 36, '#6bd36b');
    }
}
