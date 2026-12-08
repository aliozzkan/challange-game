// PROTOTİP: Hafıza oyunları (7–9).

import { GameObjects } from 'phaser';
import { DigitInput } from './DigitInput.ts';
import { randomBelow } from '../../random.ts';
import { RoundGame } from './RoundGame.ts';

// 8. Sayıyı Aklında Tut: 6 haneli sayı 2 saniye görünür, sonra yaz.
export const NUMBER_MEMORY_ROUNDS = 3;

export class NumberMemory extends RoundGame {
    protected readonly rounds = NUMBER_MEMORY_ROUNDS;
    private answer = '';
    private digits = new DigitInput('');
    private hidden = false;
    private typed!: GameObjects.Text;

    constructor() {
        super(
            'NumberMemory',
            'SAYIYI AKLINDA TUT',
            `6 haneli sayı 2 saniye görünür.\nKaybolunca yaz. Yanlışsa yeni sayı gelir.\n${NUMBER_MEMORY_ROUNDS} kez.`
        );
    }

    protected showRound() {
        this.hidden = false;
        this.answer = String(100000 + randomBelow(900000));
        this.digits = new DigitInput(this.answer);
        const shown = this.text(512, 320, this.answer, 96, '#ffd166');
        this.typed = this.text(512, 520, '', 72);
        this.time.delayedCall(2000, () => {
            if (!shown.active) return;
            shown.setText('? ? ? ? ? ?');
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
