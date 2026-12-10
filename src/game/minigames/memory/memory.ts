// Hafıza oyunları (7–9).

import { GameObjects } from 'phaser';
import { WIDTH } from '../../screen.ts';
import { DigitInput } from '../DigitInput.ts';
import { randomBelow } from '../../random.ts';
import { YELLOW } from '../colors.ts';
import { RoundGame } from '../RoundGame.ts';

// 8. Sayıyı Aklında Tut: sayı kısa süre görünür, sonra yaz.
export const NUMBER_MEMORY_ROUNDS = 3;
export const DIGIT_COUNT = 6;
export const SHOW_MS = 2000;
const DECIMAL_BASE = 10;
const ANSWER_RANGE = { min: DECIMAL_BASE ** (DIGIT_COUNT - 1), max: DECIMAL_BASE ** DIGIT_COUNT - 1 } as const;
const HIDDEN_ANSWER = Array.from({ length: DIGIT_COUNT }, () => '?').join(' ');
const SHOWN = { y: 320, size: 96 } as const;
const TYPED = { y: 520, size: 72 } as const;

export class NumberMemory extends RoundGame {
    protected readonly rounds = NUMBER_MEMORY_ROUNDS;
    private answer = '';
    private digits = new DigitInput('');
    private hidden = false;
    private typed!: GameObjects.Text;

    protected showRound() {
        this.hidden = false;
        this.answer = String(ANSWER_RANGE.min + randomBelow(ANSWER_RANGE.max - ANSWER_RANGE.min + 1, this.random));
        this.digits = new DigitInput(this.answer);
        const shown = this.text(WIDTH / 2, SHOWN.y, this.answer, SHOWN.size, YELLOW);
        this.typed = this.text(WIDTH / 2, TYPED.y, '', TYPED.size);
        this.time.delayedCall(SHOW_MS, () => {
            if (!shown.active) return;
            shown.setText(HIDDEN_ANSWER);
            this.typed.setText('_');
            this.hidden = true;
        });
    }

    protected onKey(key: string) {
        if (!this.hidden) return;
        const press = this.digits.press(key);
        if (press === 'typing') this.typed.setText(this.digits.shown);
        if (press === 'wrong') {
            this.miss();
            this.retryRound();
        }
        if (press === 'right') this.roundWon();
    }
}
