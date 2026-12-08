// PROTOTİP: Dikkat ve göz oyunları (1–5). Kurallar AttentionRules'ta; bu dosya çizer ve girdiyi iletir.

import { WIDTH } from '../../display.ts';
import { hex } from '../../ui/palette.ts';
import { randomBelow } from '../../random.ts';
import { oddOneRound, ODD_ONE_CELLS, sameShapeRound, type Cell } from './AttentionRules.ts';
import { BOX, HINT, WHITE, YELLOW } from '../colors.ts';
import { RoundGame } from '../RoundGame.ts';

// 1. Farklı Olanı Bul: 30 karakterden biri farklı.
export const ODD_ONE_ROUNDS = 6;
const ODD_ONE_GRID = { columns: 6, pitchX: 120, pitchY: 105, top: 200, size: 60 } as const;
const ODD_ONE_LEFT = WIDTH / 2 - ((ODD_ONE_GRID.columns - 1) / 2) * ODD_ONE_GRID.pitchX;

export class OddOne extends RoundGame {
    protected readonly rounds = ODD_ONE_ROUNDS;

    protected showRound() {
        const { same, odd, oddIndex } = oddOneRound();
        for (let i = 0; i < ODD_ONE_CELLS; i++) {
            const { columns, pitchX, pitchY, top, size } = ODD_ONE_GRID;
            const x = ODD_ONE_LEFT + (i % columns) * pitchX;
            const y = top + Math.floor(i / columns) * pitchY;
            const cell = this.text(x, y, i === oddIndex ? odd : same, size);
            this.click(cell, () => {
                if (i !== oddIndex) return this.miss();
                this.roundWon();
            });
        }
    }
}

// 4. Hedef Vur: tıkla, yenisi başka yerde çıkar.
export const TARGET_HITS = 12;
const TARGET = { radius: 26, color: 0xff6b6b } as const;
const TARGET_AREA = { margin: 100, top: 180, bottom: 660 } as const;

export class Target extends RoundGame {
    protected readonly rounds = TARGET_HITS;

    protected showRound() {
        const { margin, top, bottom } = TARGET_AREA;
        const x = margin + randomBelow(WIDTH - 2 * margin);
        const y = top + randomBelow(bottom - top);
        const target = this.circle(x, y, TARGET.radius, TARGET.color);
        this.click(target, () => this.roundWon());
    }
}

// 5. Aynısını Seç: döndürülmüş şekillerden aynı olanı bul. Diğer üçü ayna görüntüsü.
export const SAME_SHAPE_ROUNDS = 6;
const SHAPE_Y = 240;
const OPTION = { pitch: 220, y: 530, size: 190, keyY: 650, keySize: 18 } as const;
const SHAPE_CELL = { pitch: 44, size: 42 } as const;

export class SameShape extends RoundGame {
    protected readonly rounds = SAME_SHAPE_ROUNDS;
    private answer = 0;

    protected showRound() {
        const { shape, options, answer } = sameShapeRound();
        this.answer = answer;
        this.draw(shape, WIDTH / 2, SHAPE_Y, YELLOW);

        const left = WIDTH / 2 - ((options.length - 1) / 2) * OPTION.pitch;
        options.forEach((option, i) => {
            const x = left + i * OPTION.pitch;
            const box = this.rect(x, OPTION.y, OPTION.size, OPTION.size, BOX);
            this.draw(option, x, OPTION.y, WHITE);
            this.text(x, OPTION.keyY, `[${i + 1}]`, OPTION.keySize, hex(HINT));
            this.click(box, () => this.choose(i));
        });
    }

    private draw(cells: Cell[], cx: number, cy: number, color: number) {
        const { pitch, size } = SHAPE_CELL;
        cells.forEach(([x, y]) => this.rect(cx + (x - 1) * pitch, cy + (y - 1) * pitch, size, size, color));
    }

    private choose(i: number) {
        if (i !== this.answer) return this.miss();
        this.roundWon();
    }

    protected onKey(key: string) {
        if (['1', '2', '3', '4'].includes(key)) this.choose(Number(key) - 1);
    }
}
