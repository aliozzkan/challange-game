// PROTOTİP: Sayı ve mantık oyunları (11–13). Kurallar NumbersRules'ta; bu dosya çizer ve girdiyi iletir.

import { BOX, GREEN, LOCK_MS } from './MiniGame.ts';
import { biggerRound, SortBarsRound } from './NumbersRules.ts';
import { RoundGame } from './RoundGame.ts';

// 11. Hangisi Büyük?: iki işlemden sonucu büyük olanı seç.
export const BIGGER_ROUNDS = 8;

export class Bigger extends RoundGame {
    protected readonly rounds = BIGGER_ROUNDS;
    private biggerIndex = 0;

    constructor() {
        super(
            'Bigger',
            'HANGİSİ BÜYÜK?',
            `Sonucu büyük olan işlemi seç.\nTıkla ya da ← → tuşlarına bas. ${BIGGER_ROUNDS} kez.`
        );
    }

    protected showRound() {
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
        this.roundWon();
    }

    protected onKey(key: string) {
        if (key === 'ArrowLeft') this.choose(0);
        if (key === 'ArrowRight') this.choose(1);
    }
}

// 13. Sırala: çubukları kısadan uzuna tıkla.
export const SORT_BARS_ROUNDS = 4;

export class SortBars extends RoundGame {
    protected readonly rounds = SORT_BARS_ROUNDS;
    private sorting!: SortBarsRound;

    constructor() {
        super('SortBars', 'SIRALA', `Çubukları en kısadan en uzuna doğru tıkla.\n${SORT_BARS_ROUNDS} kez.`);
    }

    protected showRound() {
        this.sorting = new SortBarsRound();

        this.sorting.levels.forEach((level, i) => {
            const height = 130 + level * 26;
            // Dikdörtgen merkezinden konumlanır; tabanı y=620'de dursun diye merkezi yarım boy yukarı alıyoruz.
            const bar = this.rect(272 + i * 120, 620 - height / 2, 80, height, 0x8a93a6);
            this.click(bar, () => {
                if (!this.sorting.take(level)) return this.miss(LOCK_MS.short);
                bar.setFillStyle(GREEN).disableInteractive();
                if (this.sorting.isSorted) this.roundWon();
            });
        });
    }
}
