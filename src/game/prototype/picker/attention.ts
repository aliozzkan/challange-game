// PROTOTİP: Dikkat ve göz oyunları (1–5). Kurallar AttentionRules'ta; bu dosya çizer ve girdiyi iletir.

import { randomBelow } from '../../random.ts';
import { oddOneRound, ODD_ONE_CELLS, sameShapeRound, type Cell } from './AttentionRules.ts';
import { BOX, YELLOW } from './MiniGame.ts';
import { RoundGame } from './RoundGame.ts';

// 1. Farklı Olanı Bul: 30 karakterden biri farklı.
export const ODD_ONE_ROUNDS = 6;

export class OddOne extends RoundGame {
    protected readonly rounds = ODD_ONE_ROUNDS;

    constructor() {
        super(
            'OddOne',
            'FARKLI OLANI BUL',
            `Izgaradaki karakterlerden biri farklı.\nOnu tıkla. ${ODD_ONE_ROUNDS} kez.`
        );
    }

    protected showRound() {
        const { same, odd, oddIndex } = oddOneRound();
        for (let i = 0; i < ODD_ONE_CELLS; i++) {
            const cell = this.text(212 + (i % 6) * 120, 200 + Math.floor(i / 6) * 105, i === oddIndex ? odd : same, 60);
            this.click(cell, () => {
                if (i !== oddIndex) return this.miss();
                this.roundWon();
            });
        }
    }
}

// 4. Hedef Vur: tıkla, yenisi başka yerde çıkar.
export const TARGET_HITS = 12;

export class Target extends RoundGame {
    protected readonly rounds = TARGET_HITS;

    constructor() {
        super('Target', 'HEDEF VUR', `Çıkan hedefi tıkla.\n${TARGET_HITS} hedef.`);
    }

    protected showRound() {
        const target = this.circle(100 + randomBelow(824), 180 + randomBelow(480), 26, 0xff6b6b);
        this.click(target, () => this.roundWon());
    }
}

// 5. Aynısını Seç: döndürülmüş şekillerden aynı olanı bul. Diğer üçü ayna görüntüsü.
export const SAME_SHAPE_ROUNDS = 6;

export class SameShape extends RoundGame {
    protected readonly rounds = SAME_SHAPE_ROUNDS;
    private answer = 0;

    constructor() {
        super(
            'SameShape',
            'AYNISINI SEÇ',
            `Üstteki şeklin döndürülmüş hâlini seç.\nDiğerleri ayna görüntüsü. ${SAME_SHAPE_ROUNDS} kez.`
        );
    }

    protected showRound() {
        const { shape, options, answer } = sameShapeRound();
        this.answer = answer;
        this.draw(shape, 512, 240, YELLOW);

        options.forEach((option, i) => {
            const x = 182 + i * 220;
            const box = this.rect(x, 530, 190, 190, BOX);
            this.draw(option, x, 530, 0xffffff);
            this.text(x, 650, `[${i + 1}]`, 18, '#aabbcc');
            this.click(box, () => this.choose(i));
        });
    }

    private draw(cells: Cell[], cx: number, cy: number, color: number) {
        cells.forEach(([x, y]) => this.rect(cx + (x - 1) * 44, cy + (y - 1) * 44, 42, 42, color));
    }

    private choose(i: number) {
        if (i !== this.answer) return this.miss();
        this.roundWon();
    }

    protected onKey(key: string) {
        if (['1', '2', '3', '4'].includes(key)) this.choose(Number(key) - 1);
    }
}
