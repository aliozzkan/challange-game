// PROTOTİP: Dikkat ve göz oyunları (1–5).

import { GameObjects } from 'phaser';
import { BOX, GREEN, MiniGame, YELLOW, pick, rnd, shuffle } from './MiniGame';

// 1. Farklı Olanı Bul: 30 karakterden biri farklı.
const PAIRS = [['O', 'Q'], ['E', 'F'], ['b', 'd'], ['6', '9'], ['p', 'q'], ['M', 'N'], ['C', 'G'], ['8', 'B']];

export class OddOne extends MiniGame {
    private round = 0;

    constructor () {
        super('OddOne', 'FARKLI OLANI BUL', 'Izgaradaki karakterlerden biri farklı.\nOnu tıkla. 6 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.round, 6);
        const [same, odd] = shuffle(pick(PAIRS));
        const oddAt = rnd(30);
        for (let i = 0; i < 30; i++) {
            const cell = this.text(212 + (i % 6) * 120, 200 + Math.floor(i / 6) * 105, i === oddAt ? odd : same, 60);
            this.click(cell, () => {
                if (i !== oddAt) return this.miss();
                if (++this.round >= 6) this.win(); else this.next();
            });
        }
    }
}

// 2. Sırayla Tıkla: 1'den 16'ya.
export class SeqClick extends MiniGame {
    private nextNumber = 1;

    constructor () {
        super('SeqClick', 'SIRAYLA TIKLA', 'Sayıları 1\'den 16\'ya kadar sırayla tıkla.');
    }

    protected begin () {
        this.nextNumber = 1;
        this.progress(0, 16);
        const numbers = shuffle(Array.from({ length: 16 }, (_, i) => i + 1));
        numbers.forEach((n, i) => {
            const x = 317 + (i % 4) * 130;
            const y = 215 + Math.floor(i / 4) * 130;
            const box = this.rect(x, y, 115, 115, BOX);
            this.text(x, y, String(n), 44);
            this.click(box, () => {
                if (n !== this.nextNumber) return this.miss(400);
                box.setFillStyle(GREEN).disableInteractive();
                this.progress(n, 16);
                if (++this.nextNumber > 16) this.win();
            });
        });
    }
}

// 3. Kaç Tane?: topları say, sayıyı yaz.
export class CountDots extends MiniGame {
    private round = 0;
    private answer = 0;
    private typed!: GameObjects.Text;

    constructor () {
        super('CountDots', 'KAÇ TANE?', 'Ekrandaki topları say ve sayısını yaz.\n4 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.round, 4);
        this.buffer = '';
        this.answer = 10 + rnd(7);   // 10–16: cevap hep iki haneli

        // Toplar üst üste binmesin diye yeni topu öncekilere yeterince uzaksa kabul ediyoruz.
        const dots: { x: number; y: number }[] = [];
        while (dots.length < this.answer) {
            const p = { x: 150 + rnd(724), y: 180 + rnd(380) };
            if (dots.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 52)) dots.push(p);
        }
        dots.forEach(p => this.circle(p.x, p.y, 20, YELLOW));
        this.typed = this.text(512, 660, '_', 56);
    }

    protected onKey (key: string) {
        this.typeDigits(key, String(this.answer), this.typed, () => {
            if (++this.round >= 4) this.win(); else this.next();
        });
    }
}

// 4. Hedef Vur: tıkla, yenisi başka yerde çıkar.
export class Target extends MiniGame {
    private hits = 0;

    constructor () {
        super('Target', 'HEDEF VUR', 'Çıkan hedefi tıkla.\n12 hedef.');
    }

    protected begin () { this.hits = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.hits, 12);
        const target = this.circle(100 + rnd(824), 180 + rnd(480), 26, 0xff6b6b);
        this.click(target, () => {
            if (++this.hits >= 12) this.win(); else this.next();
        });
    }
}

// 5. Aynısını Seç: döndürülmüş şekillerden aynı olanı bul. Diğer üçü ayna görüntüsü.
type Cell = [number, number];
const SHAPES: Cell[][] = [
    [[0, 0], [0, 1], [0, 2], [1, 2]],
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]]
];
const mirror = (cells: Cell[]) => cells.map(([x, y]) => [2 - x, y] as Cell);
const rotate = (cells: Cell[], turns: number) => {
    let out = cells;
    for (let i = 0; i < turns; i++) out = out.map(([x, y]) => [2 - y, x] as Cell);   // 90° saat yönünde
    return out;
};

export class SameShape extends MiniGame {
    private round = 0;
    private right = 0;

    constructor () {
        super('SameShape', 'AYNISINI SEÇ', 'Üstteki şeklin döndürülmüş hâlini seç.\nDiğerleri ayna görüntüsü. 6 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private draw (cells: Cell[], cx: number, cy: number, color: number) {
        cells.forEach(([x, y]) => this.rect(cx + (x - 1) * 44, cy + (y - 1) * 44, 42, 42, color));
    }

    private next () {
        this.clear();
        this.progress(this.round, 6);
        const shape = pick(SHAPES);
        this.draw(shape, 512, 240, YELLOW);

        this.right = rnd(4);
        const wrongTurns = shuffle([0, 1, 2, 3]);
        for (let i = 0; i < 4; i++) {
            const x = 182 + i * 220;
            const box = this.rect(x, 530, 190, 190, BOX);
            this.draw(i === this.right ? rotate(shape, 1 + rnd(3)) : rotate(mirror(shape), wrongTurns[i]), x, 530, 0xffffff);
            this.text(x, 650, `[${i + 1}]`, 18, '#aabbcc');
            this.click(box, () => this.choose(i));
        }
    }

    private choose (i: number) {
        if (i !== this.right) return this.miss();
        if (++this.round >= 6) this.win(); else this.next();
    }

    protected onKey (key: string) {
        if (['1', '2', '3', '4'].includes(key)) this.choose(Number(key) - 1);
    }
}
