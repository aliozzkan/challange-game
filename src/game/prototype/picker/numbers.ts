// PROTOTİP: Sayı ve mantık oyunları (11–13).

import { BOX, GREEN, MiniGame, pick, rnd, shuffle } from './MiniGame';

// Basit bir işlem ve cevabı: toplama, çarpma ya da çıkarma.
function question (): [string, number] {
    const a = 2 + rnd(8);
    const b = 2 + rnd(8);
    switch (rnd(3)) {
        case 0: return [`${a} + ${b}`, a + b];
        case 1: return [`${a} × ${b}`, a * b];
        default: return [`${a + b} − ${b}`, a];
    }
}

// 11. Hangisi Büyük?: iki işlemden sonucu büyük olanı seç.
export class Bigger extends MiniGame {
    private round = 0;
    private right = 0;

    constructor () {
        super('Bigger', 'HANGİSİ BÜYÜK?', 'Sonucu büyük olan işlemi seç.\nTıkla ya da ← → tuşlarına bas. 8 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.round, 8);
        const left = question();
        let right = question();
        while (right[1] === left[1]) right = question();   // eşit sonuç olmasın
        this.right = left[1] > right[1] ? 0 : 1;

        [left, right].forEach(([label], i) => {
            const x = 292 + i * 440;
            const box = this.rect(x, 390, 380, 240, BOX);
            this.text(x, 375, label, 64);
            this.text(x, 475, i === 0 ? '[←]' : '[→]', 20, '#aabbcc');
            this.click(box, () => this.choose(i));
        });
    }

    private choose (i: number) {
        if (i !== this.right) return this.miss();
        if (++this.round >= 8) this.win(); else this.next();
    }

    protected onKey (key: string) {
        if (key === 'ArrowLeft') this.choose(0);
        if (key === 'ArrowRight') this.choose(1);
    }
}

// 12. Sıradaki Hangisi?: dizinin 5. sayısını seç.
function series (): number[] {
    const start = 1 + rnd(9);
    const step = 2 + rnd(6);
    const at = (fn: (i: number) => number) => [0, 1, 2, 3, 4].map(fn);
    switch (rnd(4)) {
        case 0: return at(i => start + i * step);                 // sabit artış
        case 1: return at(i => (1 + start % 3) * 2 ** i);          // ikiye katlama
        case 2: return at(i => start + 40 - i * step);            // sabit azalış
        default: return at(i => start + (i * (i + 1)) / 2);       // artış her adımda 1 büyür
    }
}

export class NextInSeries extends MiniGame {
    private round = 0;
    private right = 0;

    constructor () {
        super('NextInSeries', 'SIRADAKİ HANGİSİ?', 'Dizinin devamını seç.\nTıkla ya da 1–4 tuşlarına bas. 5 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.round, 5);
        const terms = series();
        const answer = terms[4];
        this.text(512, 280, `${terms.slice(0, 4).join('    ')}    ?`, 72);

        // Doğru cevabın yanına ona yakın üç yanlış seçenek.
        const options = new Set([answer]);
        while (options.size < 4) {
            const wrong = answer + pick([-4, -3, -2, -1, 1, 2, 3, 4]);
            if (wrong > 0) options.add(wrong);
        }
        const shuffled = shuffle([...options]);
        this.right = shuffled.indexOf(answer);
        shuffled.forEach((value, i) => {
            const x = 182 + i * 220;
            const box = this.rect(x, 520, 190, 120, BOX);
            this.text(x, 510, String(value), 52);
            this.text(x, 560, `[${i + 1}]`, 18, '#aabbcc');
            this.click(box, () => this.choose(i));
        });
    }

    private choose (i: number) {
        if (i !== this.right) return this.miss();
        if (++this.round >= 5) this.win(); else this.next();
    }

    protected onKey (key: string) {
        if (['1', '2', '3', '4'].includes(key)) this.choose(Number(key) - 1);
    }
}

// 13. Sırala: çubukları kısadan uzuna tıkla.
export class SortBars extends MiniGame {
    private round = 0;
    private order: number[] = [];
    private index = 0;

    constructor () {
        super('SortBars', 'SIRALA', 'Çubukları en kısadan en uzuna doğru tıkla.\n4 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.round, 4);
        const heights = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5).map(k => 130 + k * 26);
        this.order = [...heights].sort((a, b) => a - b);
        this.index = 0;

        heights.forEach((height, i) => {
            // Dikdörtgen merkezinden konumlanır; tabanı y=620'de dursun diye merkezi yarım boy yukarı alıyoruz.
            const bar = this.rect(272 + i * 120, 620 - height / 2, 80, height, 0x8a93a6);
            this.click(bar, () => {
                if (height !== this.order[this.index]) return this.miss(400);
                bar.setFillStyle(GREEN).disableInteractive();
                if (++this.index < 5) return;
                if (++this.round >= 4) this.win(); else this.next();
            });
        });
    }
}
