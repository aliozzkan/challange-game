// PROTOTİP: El becerisi ve zamanlama oyunları (18–24).

import { GameObjects, Input } from 'phaser';
import { BOX, GREEN, MiniGame, YELLOW, pick, randomBelow } from './MiniGame.ts';

// 18. Tuşa Abanma: BOŞLUK'a 40 kez bas.
export class Mash extends MiniGame {
    private count = 0;
    private bar!: GameObjects.Rectangle;

    constructor() {
        super('Mash', 'TUŞA ABANMA', 'BOŞLUK tuşuna 40 kez bas.\nBasılı tutmak sayılmaz.');
    }

    protected begin() {
        this.count = 0;
        this.progress(0, 40);
        this.rect(512, 400, 608, 68, BOX);
        this.bar = this.track(this.add.rectangle(212, 400, 0, 56, YELLOW).setOrigin(0, 0.5));
        this.text(512, 520, 'BOŞLUK!  BOŞLUK!  BOŞLUK!', 32);
    }

    protected onKey(key: string, event: KeyboardEvent) {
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

    constructor() {
        super('Arrows', 'OK DİZİSİ', 'Okları soldan sağa sırayla,\nklavyenin ok tuşlarıyla bas. 20 ok.');
    }

    protected begin() {
        this.position = 0;
        this.progress(0, 20);
        this.sequence = Array.from({ length: 20 }, () => pick(Object.keys(ARROWS)));
        this.glyphs = this.sequence.map((key, i) =>
            this.text(134 + (i % 10) * 84, 330 + Math.floor(i / 10) * 130, ARROWS[key], 64, '#8a93a6')
        );
        this.glyphs[0].setColor('#ffffff');
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (!(key in ARROWS)) return;
        event.preventDefault(); // ok tuşları sayfayı kaydırmasın
        if (key !== this.sequence[this.position]) return this.miss(300);
        this.glyphs[this.position].setColor('#6bd36b');
        this.position++;
        this.progress(this.position, 20);
        if (this.position >= 20) return this.win();
        this.glyphs[this.position].setColor('#ffffff');
    }
}

const SWEEP_MS = 800; // ibrenin bir uçtan öbür uca gitme süresi

// 1 → 0 → 1 → …: t her tam sayıda yön değiştirir.
const pingPong = (t: number) => Math.abs((t % 2) - 1);

// 20. Tam Zamanında: ibre yeşil bölgedeyken BOŞLUK.
export class Timing extends MiniGame {
    private hits = 0;
    private sweepStart = 0;
    private zone!: GameObjects.Rectangle;
    private needle!: GameObjects.Rectangle;

    constructor() {
        super('Timing', 'TAM ZAMANINDA', "İbre yeşil bölgenin üstündeyken BOŞLUK'a bas.\n5 isabet.");
    }

    protected begin() {
        this.hits = 0;
        this.sweepStart = this.time.now;
        this.rect(512, 400, 700, 60, BOX);
        this.zone = this.track(this.add.rectangle(0, 400, 90, 60, GREEN));
        this.needle = this.track(this.add.rectangle(162, 400, 8, 96, 0xffffff));
        this.placeZone();
    }

    private placeZone() {
        this.zone.x = 220 + randomBelow(584);
        this.progress(this.hits, 5);
    }

    protected animate() {
        const t = (this.time.now - this.sweepStart) / SWEEP_MS;
        this.needle.x = 162 + pingPong(t) * 700;
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        if (Math.abs(this.needle.x - this.zone.x) > 45) return this.miss(300);
        if (++this.hits >= 5) this.win();
        else this.placeZone();
    }
}

// 21. Dar Yol: fareyi koridorun içinden, duvara değmeden sona götür.
const CORRIDOR_HALF_WIDTH = 24;
const CORNERS: [number, number][] = [
    [110, 260],
    [400, 260],
    [400, 580],
    [660, 580],
    [660, 300],
    [920, 300]
];

export class NarrowPath extends MiniGame {
    private points: [number, number][] = [];
    private walls: { cx: number; cy: number; w: number; h: number }[] = [];
    private marks: GameObjects.Arc[] = [];
    private dot!: GameObjects.Arc;
    private reached = 0; // en son ulaşılan köşe; düşünce buraya dönülür
    private onPath = false;

    constructor() {
        super(
            'NarrowPath',
            'DAR YOL',
            'Fareyi sarı noktaya getir, sonra koridordan çıkmadan\nsıradaki noktaya götür. Çıkarsan son yeşil noktaya dönersin.'
        );
    }

    protected setup() {
        // worldX/worldY: farenin oyun dünyasındaki yeri. Maçta kamera küçüldüğü için ekrandaki yerinden farklıdır.
        this.input.on('pointermove', (pointer: Input.Pointer) => this.move(pointer.worldX, pointer.worldY));
    }

    protected begin() {
        const flip = randomBelow(2) === 1; // yolu yarı ihtimalle dikey çevir, ezberlenmesin
        this.points = CORNERS.map(([x, y]) => [x, flip ? 840 - y : y]);
        this.reached = 0;
        this.onPath = false;
        this.progress(0, 5);
        this.buildCorridors();
        this.marks = this.points.map(([x, y]) => this.circle(x, y, 14, 0x8a93a6));
        this.dot = this.circle(0, 0, 8, 0xffffff).setVisible(false);
        this.paintMarks();
    }

    private buildCorridors() {
        this.walls = [];
        for (let i = 0; i < this.points.length - 1; i++) {
            const [ax, ay] = this.points[i];
            const [bx, by] = this.points[i + 1];
            const wall = {
                cx: (ax + bx) / 2,
                cy: (ay + by) / 2,
                w: Math.abs(bx - ax) + CORRIDOR_HALF_WIDTH * 2,
                h: Math.abs(by - ay) + CORRIDOR_HALF_WIDTH * 2
            };
            this.walls.push(wall);
            this.track(this.add.rectangle(wall.cx, wall.cy, wall.w, wall.h, BOX));
        }
    }

    private paintMarks() {
        this.marks.forEach((mark, i) =>
            mark.setFillStyle(i < this.reached ? GREEN : i === this.reached ? YELLOW : 0x8a93a6)
        );
    }

    private move(x: number, y: number) {
        if (!this.playing) return;
        const near = (i: number) => Math.hypot(x - this.points[i][0], y - this.points[i][1]) < 18;

        if (!this.onPath) {
            if (!near(this.reached)) return; // yola yalnızca sarı noktadan girilir
            this.onPath = true;
            this.dot.setVisible(true);
        }
        this.dot.setPosition(x, y);

        const inside = this.walls.some(w => Math.abs(x - w.cx) <= w.w / 2 && Math.abs(y - w.cy) <= w.h / 2);
        if (!inside) {
            this.onPath = false;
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

// 24. Boruları Çevir: parçaları tıklayarak döndür, giriş ile çıkış birleşsin.
// Her parçanın açık uçları bir bit maskesiyle tutuluyor: yukarı 1, sağ 2, aşağı 4, sol 8.
const UP = 1,
    RIGHT = 2,
    DOWN = 4,
    LEFT = 8;
const rotateClockwise = (mask: number) => ((mask << 1) & 15) | (mask >> 3);
const SIDES: [number, number, number][] = [
    [UP, 0, -1],
    [RIGHT, 1, 0],
    [DOWN, 0, 1],
    [LEFT, -1, 0]
];
const GRID = 3;
const TILE = 120;
// Sol üstten girip sağ alttan çıkan dört olası yol (sütun, satır).
const ROUTES: [number, number][][] = [
    [
        [0, 0],
        [1, 0],
        [1, 1],
        [1, 2],
        [2, 2]
    ],
    [
        [0, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [2, 2]
    ],
    [
        [0, 0],
        [1, 0],
        [2, 0],
        [2, 1],
        [2, 2]
    ],
    [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2],
        [2, 2]
    ]
];

function solutionMasks(route: [number, number][]): Map<number, number> {
    const sideTo = (from: [number, number], to: [number, number]) =>
        SIDES.find(([, dx, dy]) => dx === to[0] - from[0] && dy === to[1] - from[1])![0];
    const need = new Map<number, number>();
    route.forEach((cell, i) => {
        const a = i === 0 ? LEFT : sideTo(cell, route[i - 1]);
        const b = i === route.length - 1 ? RIGHT : sideTo(cell, route[i + 1]);
        need.set(cell[1] * GRID + cell[0], a | b);
    });
    return need;
}

export class Pipes extends MiniGame {
    private round = 0;

    constructor() {
        super(
            'Pipes',
            'BORULARI ÇEVİR',
            'Parçaları tıklayarak döndür.\nSol üstteki giriş ile sağ alttaki çıkış birleşsin.\n2 kez.'
        );
    }

    protected begin() {
        this.round = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.round, 2);

        const need = solutionMasks(pick(ROUTES));

        const masks: number[] = [];
        for (let i = 0; i < GRID * GRID; i++) {
            const x = 392 + (i % GRID) * TILE;
            const y = 290 + Math.floor(i / GRID) * TILE;
            const solved = need.get(i);
            // Yoldaki parçalar çözümden 1–3 çeyrek tur döndürülür; diğerleri rastgele dolgu parçasıdır.
            let mask = solved ?? pick([UP | DOWN, UP | RIGHT]);
            for (let t = solved === undefined ? randomBelow(4) : 1 + randomBelow(3); t > 0; t--) {
                mask = rotateClockwise(mask);
            }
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
                masks[i] = rotateClockwise(masks[i]);
                draw();
                if (![...need].every(([index, mask]) => masks[index] === mask)) return;
                if (++this.round >= 2) this.win();
                else this.next();
            });
        }
        this.text(392 - TILE / 2 - 30, 290, '▶', 36, '#6bd36b');
        this.text(392 + 2.5 * TILE + 30, 290 + 2 * TILE, '▶', 36, '#6bd36b');
    }
}
