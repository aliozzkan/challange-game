// PROTOTİP: Hafıza oyunları (7–9).

import { GameObjects } from 'phaser';
import { DigitInput } from './DigitInput.ts';
import { randomBelow } from '../../random.ts';
import { MiniGame } from './MiniGame.ts';

// 8. Sayıyı Aklında Tut: 6 haneli sayı 2 saniye görünür, sonra yaz.
export class NumberMemory extends MiniGame {
    private round = 0;
    private answer = '';
    private digits = new DigitInput('');
    private hidden = false;
    private typed!: GameObjects.Text;

    constructor() {
        super(
            'NumberMemory',
            'SAYIYI AKLINDA TUT',
            '6 haneli sayı 2 saniye görünür.\nKaybolunca yaz. Yanlışsa yeni sayı gelir.\n3 kez.'
        );
    }

    protected begin() {
        this.round = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.round, 3);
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
            this.next();
        }
        if (press === 'right') this.answered();
    }

    private answered() {
        if (++this.round >= 3) this.win();
        else this.next();
    }
}
