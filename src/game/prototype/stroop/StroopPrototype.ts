// PROTOTİP: Stroop Mini Oyununun ekranı.
// Kurallar StroopRules'ta; bu dosya yalnızca çizer ve girdiyi dinler.
// Süre, geri sayım, yanlışta kilit ve bitiş ortak iskeletten (MiniGame) gelir; bu sayede oyun Maçta da açılabilir.

import { GameObjects } from 'phaser';
import { WIDTH } from '../../display.ts';
import { hex } from '../../ui/palette.ts';
import { BOX, HINT, PAINTS } from '../picker/colors.ts';
import { MiniGame } from '../picker/MiniGame.ts';
import { STROOP_COLORS, StroopColor, StroopRules } from './StroopRules.ts';

// Her renk adının ekrandaki karşılığı.
const INK: Record<StroopColor, string> = {
    KIRMIZI: hex(PAINTS.red),
    MAVİ: hex(PAINTS.blue),
    YEŞİL: hex(PAINTS.green),
    SARI: hex(PAINTS.yellow)
};

const WRONG_PENALTY_MS = 1000; // yanlış cevapta butonların kilitli kaldığı süre
const WORD = { y: 330, size: 120 } as const;
const BUTTON = { y: 620, w: 200, h: 90, step: 220, labelY: 612, labelSize: 30, keyY: 648, keySize: 18 } as const;
const ANSWER_KEYS = STROOP_COLORS.map((_, i) => String(i + 1));

export class StroopPrototype extends MiniGame {
    private rules!: StroopRules;
    private wordText!: GameObjects.Text;

    protected begin() {
        this.rules = new StroopRules();
        this.wordText = this.text(WIDTH / 2, WORD.y, '', WORD.size);

        // Butonlar bilerek renksiz; renkli olsalar cevabı ele verirlerdi.
        STROOP_COLORS.forEach((color, i) => {
            const x = WIDTH / 2 + (i - (STROOP_COLORS.length - 1) / 2) * BUTTON.step;
            const box = this.rect(x, BUTTON.y, BUTTON.w, BUTTON.h, BOX);
            this.text(x, BUTTON.labelY, color, BUTTON.labelSize);
            this.text(x, BUTTON.keyY, `[${ANSWER_KEYS[i]}]`, BUTTON.keySize, hex(HINT));
            this.click(box, () => this.choose(color));
        });
        this.renderQuestion();
    }

    protected onKey(key: string) {
        const index = ANSWER_KEYS.indexOf(key);
        if (index >= 0) this.choose(STROOP_COLORS[index]);
    }

    private choose(color: StroopColor) {
        // Başarısız olmak yok ama yanlış cevap zaman kaybettirir: oyun 1 saniye kilitlenir.
        if (this.rules.answer(color) === 'wrong') return this.miss(WRONG_PENALTY_MS);
        if (this.rules.isFinished) return this.win();
        this.renderQuestion();
    }

    private renderQuestion() {
        const question = this.rules.current;
        this.hint(question.askFor === 'YAZI' ? 'YAZIYI seç' : 'RENGİ seç');
        this.wordText.setText(question.word).setColor(INK[question.ink]);
        this.progress(this.rules.correctCount, this.rules.targetCorrect);
    }
}
