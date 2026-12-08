// PROTOTİP: Hızlı Yazma Mini Oyununun ekranı.
// Kurallar TypingRules'ta; bu dosya yalnızca çizer ve klavyeyi dinler.
// Süre, geri sayım ve bitiş ortak iskeletten (MiniGame) gelir; bu sayede oyun Maçta da açılabilir.

import { GameObjects } from 'phaser';
import { WIDTH } from '../../display.ts';
import { hex } from '../../ui/palette.ts';
import { DONE, PENDING, WHITE, YELLOW } from '../picker/colors.ts';
import { MiniGame } from '../picker/MiniGame.ts';
import { TypingRules } from './TypingRules.ts';

const FONT = { fontFamily: 'Courier New, monospace', fontSize: 44, fontStyle: 'bold' };
const MAX_LINE_CHARS = 26;
const LINE_HEIGHT = 70;
const TEXT_CENTER_Y = 400;
const CURSOR_H = 5;
const WRONG_FLASH_MS = 200;

const COLOR_DONE = hex(DONE);
const COLOR_PENDING = hex(PENDING);
const COLOR_CURRENT = hex(WHITE);
const COLOR_WRONG = '#ff6b6b'; // yanlış basınca kısa süre

export class TypingPrototype extends MiniGame {
    private rules!: TypingRules;

    // Metindeki her harf ayrı bir Text nesnesi; böylece her birini ayrı renklendirebiliyoruz.
    private chars: GameObjects.Text[] = [];
    private cursor!: GameObjects.Rectangle;

    protected begin() {
        this.rules = new TypingRules();
        this.cursor = this.track(this.add.rectangle(0, 0, 0, CURSOR_H, YELLOW).setOrigin(0, 0));
        this.layoutText();
        this.renderProgress();
    }

    protected onKey(key: string) {
        const result = this.rules.type(key);
        if (result === 'ignored') return;
        // Yanlış harfin ek cezası yok: ilerleyememek yeterince zaman kaybettiriyor.
        if (result === 'wrong') {
            this.slip();
            return this.flashWrong();
        }
        if (this.rules.isFinished) return this.win();
        this.renderProgress();
    }

    // Metni kelime sınırlarından satırlara böler ve her harfi ekrana tek tek koyar.
    private layoutText() {
        const lines: string[] = [];
        let line = '';
        for (const word of this.rules.text.split(' ')) {
            const joined = line ? `${line} ${word}` : word;
            if (joined.length > MAX_LINE_CHARS) {
                lines.push(line + ' '); // satır sonundaki boşluk da yazılacak bir harf
                line = word;
            } else {
                line = joined;
            }
        }
        lines.push(line);

        // Tek bir harfin genişliğini ölçüyoruz; eşit genişlikli (monospace) yazı tipinde hepsi aynıdır.
        const probe = this.add.text(0, 0, 'M', FONT);
        const charWidth = probe.width;
        probe.destroy();

        this.chars = [];
        const top = TEXT_CENTER_Y - (lines.length * LINE_HEIGHT) / 2;
        lines.forEach((lineText, row) => {
            const left = WIDTH / 2 - (lineText.trimEnd().length * charWidth) / 2;
            [...lineText].forEach((ch, col) => {
                // Boşlukları silik bir nokta olarak gösteriyoruz ki yazılması gerektiği görülsün.
                const shown = ch === ' ' ? '·' : ch;
                this.chars.push(
                    this.track(this.add.text(left + col * charWidth, top + row * LINE_HEIGHT, shown, FONT))
                );
            });
        });
    }

    private renderProgress() {
        const position = this.rules.position;
        this.chars.forEach((char, i) => {
            char.setColor(i < position ? COLOR_DONE : i === position ? COLOR_CURRENT : COLOR_PENDING);
        });
        const current = this.chars[position];
        if (current) this.cursor.setPosition(current.x, current.y + current.height).setSize(current.width, CURSOR_H);
        this.progress(position, this.rules.text.length);
    }

    // Yanlış harf: sıradaki harf kısa bir süre kırmızı yanar, imleç yerinde kalır.
    private flashWrong() {
        const current = this.chars[this.rules.position];
        current.setColor(COLOR_WRONG);
        this.time.delayedCall(WRONG_FLASH_MS, () => {
            if (current.active && this.playing) this.renderProgress();
        });
    }
}
