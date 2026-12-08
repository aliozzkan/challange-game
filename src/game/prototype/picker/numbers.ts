// PROTOTİP: Sayı ve mantık oyunları (11–13).

import { randomBelow, shuffle } from '../../random.ts';
import { BOX, GREEN, LOCK_MS, MiniGame } from './MiniGame.ts';

type Question = { label: string; answer: number };

function randomQuestion(): Question {
    const a = 2 + randomBelow(8);
    const b = 2 + randomBelow(8);
    switch (randomBelow(3)) {
        case 0:
            return { label: `${a} + ${b}`, answer: a + b };
        case 1:
            return { label: `${a} × ${b}`, answer: a * b };
        default:
            return { label: `${a + b} − ${b}`, answer: a };
    }
}

// 11. Hangisi Büyük?: iki işlemden sonucu büyük olanı seç.
export class Bigger extends MiniGame {
    private round = 0;
    private right = 0;

    constructor() {
        super('Bigger', 'HANGİSİ BÜYÜK?', 'Sonucu büyük olan işlemi seç.\nTıkla ya da ← → tuşlarına bas. 8 kez.');
    }

    protected begin() {
        this.round = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.round, 8);
        const left = randomQuestion();
        let right = randomQuestion();
        while (right.answer === left.answer) right = randomQuestion();
        this.right = left.answer > right.answer ? 0 : 1;

        [left, right].forEach(({ label }, i) => {
            const x = 292 + i * 440;
            const box = this.rect(x, 390, 380, 240, BOX);
            this.text(x, 375, label, 64);
            this.text(x, 475, i === 0 ? '[←]' : '[→]', 20, '#aabbcc');
            this.click(box, () => this.choose(i));
        });
    }

    private choose(i: number) {
        if (i !== this.right) return this.miss();
        if (++this.round >= 8) this.win();
        else this.next();
    }

    protected onKey(key: string) {
        if (key === 'ArrowLeft') this.choose(0);
        if (key === 'ArrowRight') this.choose(1);
    }
}

// 13. Sırala: çubukları kısadan uzuna tıkla.
export class SortBars extends MiniGame {
    private round = 0;
    private order: number[] = [];
    private index = 0;

    constructor() {
        super('SortBars', 'SIRALA', 'Çubukları en kısadan en uzuna doğru tıkla.\n4 kez.');
    }

    protected begin() {
        this.round = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.round, 4);
        const heights = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
            .slice(0, 5)
            .map(k => 130 + k * 26);
        this.order = [...heights].sort((a, b) => a - b);
        this.index = 0;

        heights.forEach((height, i) => {
            // Dikdörtgen merkezinden konumlanır; tabanı y=620'de dursun diye merkezi yarım boy yukarı alıyoruz.
            const bar = this.rect(272 + i * 120, 620 - height / 2, 80, height, 0x8a93a6);
            this.click(bar, () => {
                if (height !== this.order[this.index]) return this.miss(LOCK_MS.short);
                bar.setFillStyle(GREEN).disableInteractive();
                if (++this.index < 5) return;
                if (++this.round >= 4) this.win();
                else this.next();
            });
        });
    }
}
