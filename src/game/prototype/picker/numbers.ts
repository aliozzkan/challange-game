// PROTOTİP: Sayı ve mantık oyunları (11–13). Kurallar NumbersRules'ta; bu dosya çizer ve girdiyi iletir.

import { BOX, GREEN, LOCK_MS, MiniGame } from './MiniGame.ts';
import { biggerRound, SortBarsRound } from './NumbersRules.ts';

// 11. Hangisi Büyük?: iki işlemden sonucu büyük olanı seç.
export class Bigger extends MiniGame {
    private round = 0;
    private biggerIndex = 0;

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
        const { questions, biggerIndex } = biggerRound();
        this.biggerIndex = biggerIndex;

        questions.forEach(({ label }, i) => {
            const x = 292 + i * 440;
            const box = this.rect(x, 390, 380, 240, BOX);
            this.text(x, 375, label, 64);
            this.text(x, 475, i === 0 ? '[←]' : '[→]', 20, '#aabbcc');
            this.click(box, () => this.choose(i));
        });
    }

    private choose(i: number) {
        if (i !== this.biggerIndex) return this.miss();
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
    private sorting!: SortBarsRound;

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
        this.sorting = new SortBarsRound();

        this.sorting.levels.forEach((level, i) => {
            const height = 130 + level * 26;
            // Dikdörtgen merkezinden konumlanır; tabanı y=620'de dursun diye merkezi yarım boy yukarı alıyoruz.
            const bar = this.rect(272 + i * 120, 620 - height / 2, 80, height, 0x8a93a6);
            this.click(bar, () => {
                if (!this.sorting.take(level)) return this.miss(LOCK_MS.short);
                bar.setFillStyle(GREEN).disableInteractive();
                if (!this.sorting.isSorted) return;
                if (++this.round >= 4) this.win();
                else this.next();
            });
        });
    }
}
