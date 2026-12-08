// PROTOTİP: Dikkat ve göz oyunları (1–5).

import { pick, randomBelow, shuffle } from '../../random.ts';
import { BOX, MiniGame, YELLOW } from './MiniGame.ts';

// 1. Farklı Olanı Bul: 30 karakterden biri farklı.
const PAIRS = [
    ['O', 'Q'],
    ['E', 'F'],
    ['b', 'd'],
    ['6', '9'],
    ['p', 'q'],
    ['M', 'N'],
    ['C', 'G'],
    ['8', 'B']
];

export class OddOne extends MiniGame {
    private round = 0;

    constructor() {
        super('OddOne', 'FARKLI OLANI BUL', 'Izgaradaki karakterlerden biri farklı.\nOnu tıkla. 6 kez.');
    }

    protected begin() {
        this.round = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.round, 6);
        const [same, odd] = shuffle(pick(PAIRS));
        const oddAt = randomBelow(30);
        for (let i = 0; i < 30; i++) {
            const cell = this.text(212 + (i % 6) * 120, 200 + Math.floor(i / 6) * 105, i === oddAt ? odd : same, 60);
            this.click(cell, () => {
                if (i !== oddAt) return this.miss();
                if (++this.round >= 6) this.win();
                else this.next();
            });
        }
    }
}

// 4. Hedef Vur: tıkla, yenisi başka yerde çıkar.
export class Target extends MiniGame {
    private hits = 0;

    constructor() {
        super('Target', 'HEDEF VUR', 'Çıkan hedefi tıkla.\n12 hedef.');
    }

    protected begin() {
        this.hits = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.hits, 12);
        const target = this.circle(100 + randomBelow(824), 180 + randomBelow(480), 26, 0xff6b6b);
        this.click(target, () => {
            if (++this.hits >= 12) this.win();
            else this.next();
        });
    }
}

type Cell = [number, number];
const SHAPES: Cell[][] = [
    [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2]
    ],
    [
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1]
    ],
    [
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [1, 2]
    ],
    [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
        [0, 2]
    ]
];
const mirror = (cells: Cell[]) => cells.map(([x, y]) => [2 - x, y] as Cell);
const rotateCellsClockwise = (cells: Cell[]) => cells.map(([x, y]) => [2 - y, x] as Cell);
const rotate = (cells: Cell[], turns: number) => {
    let out = cells;
    for (let i = 0; i < turns; i++) out = rotateCellsClockwise(out);
    return out;
};

// 5. Aynısını Seç: döndürülmüş şekillerden aynı olanı bul. Diğer üçü ayna görüntüsü.
export class SameShape extends MiniGame {
    private round = 0;
    private right = 0;

    constructor() {
        super('SameShape', 'AYNISINI SEÇ', 'Üstteki şeklin döndürülmüş hâlini seç.\nDiğerleri ayna görüntüsü. 6 kez.');
    }

    protected begin() {
        this.round = 0;
        this.next();
    }

    private draw(cells: Cell[], cx: number, cy: number, color: number) {
        cells.forEach(([x, y]) => this.rect(cx + (x - 1) * 44, cy + (y - 1) * 44, 42, 42, color));
    }

    private next() {
        this.clear();
        this.progress(this.round, 6);
        const shape = pick(SHAPES);
        this.draw(shape, 512, 240, YELLOW);

        this.right = randomBelow(4);
        const wrongTurns = shuffle([0, 1, 2, 3]);
        for (let i = 0; i < 4; i++) {
            const x = 182 + i * 220;
            const box = this.rect(x, 530, 190, 190, BOX);
            this.draw(
                i === this.right ? rotate(shape, 1 + randomBelow(3)) : rotate(mirror(shape), wrongTurns[i]),
                x,
                530,
                0xffffff
            );
            this.text(x, 650, `[${i + 1}]`, 18, '#aabbcc');
            this.click(box, () => this.choose(i));
        }
    }

    private choose(i: number) {
        if (i !== this.right) return this.miss();
        if (++this.round >= 6) this.win();
        else this.next();
    }

    protected onKey(key: string) {
        if (['1', '2', '3', '4'].includes(key)) this.choose(Number(key) - 1);
    }
}
