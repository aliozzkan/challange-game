// PROTOTİP: Sayı ve mantık oyunları (11–13). Kurallar NumbersRules'ta; bu dosya çizer ve girdiyi iletir.

import { WIDTH } from '../../display.ts';
import { hex } from '../../ui/palette.ts';
import { BOX, GREEN, HINT, PENDING } from '../colors.ts';
import { LOCK_MS } from '../MiniGame.ts';
import { biggerRound, SortBarsRound } from './NumbersRules.ts';
import { RoundGame } from '../RoundGame.ts';

// 11. Hangisi Büyük?: iki işlemden sonucu büyük olanı seç.
export const BIGGER_ROUNDS = 8;
const QUESTION = { pitch: 440, y: 390, w: 380, h: 240, labelY: 375, labelSize: 64, keyY: 475, keySize: 20 } as const;

export class Bigger extends RoundGame {
    protected readonly rounds = BIGGER_ROUNDS;
    private biggerIndex = 0;

    protected showRound() {
        const { questions, biggerIndex } = biggerRound();
        this.biggerIndex = biggerIndex;

        const left = WIDTH / 2 - ((questions.length - 1) / 2) * QUESTION.pitch;
        questions.forEach(({ label }, i) => {
            const x = left + i * QUESTION.pitch;
            const box = this.rect(x, QUESTION.y, QUESTION.w, QUESTION.h, BOX);
            this.text(x, QUESTION.labelY, label, QUESTION.labelSize);
            this.text(x, QUESTION.keyY, i === 0 ? '[←]' : '[→]', QUESTION.keySize, hex(HINT));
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
const BAR = { pitch: 120, w: 80, baseY: 620, minH: 130, levelH: 26 } as const;

export class SortBars extends RoundGame {
    protected readonly rounds = SORT_BARS_ROUNDS;
    private sorting!: SortBarsRound;

    protected showRound() {
        this.sorting = new SortBarsRound();

        const levels = this.sorting.levels;
        const left = WIDTH / 2 - ((levels.length - 1) / 2) * BAR.pitch;
        levels.forEach((level, i) => {
            const height = BAR.minH + level * BAR.levelH;
            // Dikdörtgen merkezinden konumlanır; tabanı BAR.baseY'de dursun diye merkezi yarım boy yukarı alıyoruz.
            const bar = this.rect(left + i * BAR.pitch, BAR.baseY - height / 2, BAR.w, height, PENDING);
            this.click(bar, () => {
                if (!this.sorting.take(level)) return this.miss(LOCK_MS.short);
                bar.setFillStyle(GREEN).disableInteractive();
                if (this.sorting.isSorted) this.roundWon();
            });
        });
    }
}
