// PROTOTİP: Stroop Mini Oyununun ekranı.
// Kurallar StroopRules'ta; bu dosya yalnızca çizer ve girdiyi dinler.
// Süre, geri sayım, yanlışta kilit ve bitiş ortak iskeletten (MiniGame) gelir; bu sayede oyun Maçta da açılabilir.

import { GameObjects } from 'phaser';
import { BOX, MiniGame } from '../picker/MiniGame.ts';
import { STROOP_COLORS, StroopColor, StroopRules } from './StroopRules.ts';

// Her renk adının ekrandaki karşılığı.
const INK: Record<StroopColor, string> = {
    KIRMIZI: '#e53935',
    MAVİ: '#1e88e5',
    YEŞİL: '#43a047',
    SARI: '#fdd835'
};

const WRONG_PENALTY_MS = 1000; // yanlış cevapta butonların kilitli kaldığı süre

export class StroopPrototype extends MiniGame {
    private rules!: StroopRules;
    private wordText!: GameObjects.Text;

    constructor() {
        super(
            'StroopPrototype',
            'STROOP',
            'Üstte yazan talimata göre\nYAZININ anlamını ya da RENGİNİ seç.\nTıkla ya da 1–4 tuşlarına bas. 6 soru.'
        );
    }

    protected begin() {
        this.rules = new StroopRules();
        this.wordText = this.text(512, 330, '', 120);

        // Butonlar bilerek renksiz; renkli olsalar cevabı ele verirlerdi.
        STROOP_COLORS.forEach((color, i) => {
            const x = 182 + i * 220;
            const box = this.rect(x, 620, 200, 90, BOX);
            this.text(x, 612, color, 30);
            this.text(x, 648, `[${i + 1}]`, 18, '#aabbcc');
            this.click(box, () => this.choose(color));
        });
        this.renderQuestion();
    }

    protected onKey(key: string) {
        if (['1', '2', '3', '4'].includes(key)) this.choose(STROOP_COLORS[Number(key) - 1]);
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
