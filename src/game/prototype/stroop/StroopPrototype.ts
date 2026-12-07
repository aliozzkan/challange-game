// PROTOTİP: Stroop Mini Oyununu ekrana çizen Phaser sahnesi.
// Kurallar StroopRules'ta; bu dosya yalnızca çizer, girdiyi dinler ve süreyi tutar.

import { GameObjects, Scene } from 'phaser';
import { STROOP_COLORS, StroopColor, StroopRules } from './StroopRules';

// Her renk adının ekrandaki karşılığı.
const INK: Record<StroopColor, string> = {
    KIRMIZI: '#e53935',
    MAVİ: '#1e88e5',
    YEŞİL: '#43a047',
    SARI: '#fdd835'
};

const WRONG_PENALTY_MS = 1000; // yanlış cevapta butonların kilitli kaldığı süre

type Phase = 'ready' | 'playing' | 'locked' | 'finished';

export class StroopPrototype extends Scene {
    private rules!: StroopRules;
    private phase: Phase = 'ready';
    private startedAt = 0;
    private finishedAt = 0;

    private instructionText!: GameObjects.Text;
    private wordText!: GameObjects.Text;
    private timerText!: GameObjects.Text;
    private progressText!: GameObjects.Text;
    private messageText!: GameObjects.Text;

    constructor () {
        // Sahnenin adı. Başka bir sahneden this.scene.start('StroopPrototype') diye çağrılabilir.
        super('StroopPrototype');
    }

    // create(): sahne açıldığında BİR KEZ çalışır. Ekrandaki her şey burada kurulur.
    create () {
        this.cameras.main.setBackgroundColor('#1b1f2a');

        const textStyle = { fontFamily: 'Arial Black', color: '#ffffff' };

        this.timerText = this.add.text(40, 30, '0.0 sn', { ...textStyle, fontSize: 32 });
        this.progressText = this.add.text(984, 30, '', { ...textStyle, fontSize: 32 }).setOrigin(1, 0);

        this.instructionText = this.add.text(512, 170, '', { ...textStyle, fontSize: 36 }).setOrigin(0.5);
        this.wordText = this.add.text(512, 320, '', { ...textStyle, fontSize: 120 }).setOrigin(0.5);
        this.messageText = this.add.text(512, 450, '', { ...textStyle, fontSize: 28, align: 'center' }).setOrigin(0.5);

        this.createAnswerButtons();
        this.listenKeyboard();
        this.showReadyScreen();
    }

    // update(): her karede (saniyede ~60 kez) çalışır. Burada yalnızca süre göstergesini yeniliyoruz.
    update (time: number) {
        if (this.phase === 'playing' || this.phase === 'locked') {
            this.timerText.setText(`${((time - this.startedAt) / 1000).toFixed(1)} sn`);
        }
    }

    // 4 buton: her biri bir renk adı. Butonlar bilerek renksiz; renkli olsalar cevabı ele verirlerdi.
    private createAnswerButtons () {
        STROOP_COLORS.forEach((color, i) => {
            const x = 182 + i * 220;
            const y = 620;

            const box = this.add.rectangle(x, y, 200, 90, 0x3a4152)
                .setStrokeStyle(3, 0xffffff)
                .setInteractive({ useHandCursor: true });

            this.add.text(x, y - 8, color, { fontFamily: 'Arial Black', fontSize: 30, color: '#ffffff' }).setOrigin(0.5);
            this.add.text(x, y + 28, `[${i + 1}]`, { fontFamily: 'Arial', fontSize: 18, color: '#aab' }).setOrigin(0.5);

            box.on('pointerdown', () => this.choose(color));
            box.on('pointerover', () => box.setFillStyle(0x4d566b));
            box.on('pointerout', () => box.setFillStyle(0x3a4152));
        });
    }

    // Klavye: 1-4 cevap verir, BOŞLUK başlatır.
    private listenKeyboard () {
        const keys = ['ONE', 'TWO', 'THREE', 'FOUR'];
        keys.forEach((key, i) => {
            this.input.keyboard?.on(`keydown-${key}`, () => this.choose(STROOP_COLORS[i]));
        });
        this.input.keyboard?.on('keydown-SPACE', () => {
            if (this.phase === 'ready' || this.phase === 'finished') this.startRun();
        });
    }

    private showReadyScreen () {
        this.phase = 'ready';
        this.instructionText.setText('STROOP');
        this.wordText.setText('');
        this.progressText.setText('');
        this.timerText.setText('0.0 sn');
        this.messageText.setText('Üstte yazan talimata göre\nYAZININ anlamını ya da RENGİNİ seç.\n\nBaşlamak için BOŞLUK');
    }

    private startRun () {
        this.rules = new StroopRules();
        this.startedAt = this.time.now;
        this.phase = 'playing';
        this.messageText.setText('');
        this.renderQuestion();
    }

    private choose (color: StroopColor) {
        if (this.phase !== 'playing') return; // kilitliyken ya da oyun dışında basılanları yok say

        const result = this.rules.answer(color);

        if (result === 'wrong') {
            this.lockAfterMistake();
            return;
        }

        if (this.rules.isFinished) {
            this.finish();
            return;
        }

        this.renderQuestion();
    }

    // Başarısız olmak yok ama yanlış cevap zaman kaybettirir: butonlar 1 saniye kilitlenir.
    private lockAfterMistake () {
        this.phase = 'locked';
        this.messageText.setColor('#ff6b6b').setText('Yanlış! 1 saniye bekle…');
        this.cameras.main.shake(150, 0.01);

        this.time.delayedCall(WRONG_PENALTY_MS, () => {
            this.phase = 'playing';
            this.messageText.setText('');
        });
    }

    private finish () {
        this.phase = 'finished';
        this.finishedAt = this.time.now;
        const seconds = ((this.finishedAt - this.startedAt) / 1000).toFixed(2);

        this.timerText.setText(`${seconds} sn`);
        this.progressText.setText(`${this.rules.correctCount}/${this.rules.targetCorrect}`);
        this.instructionText.setText('BİTTİ!');
        this.wordText.setText('');
        this.messageText.setColor('#ffffff').setText(
            `Süre: ${seconds} sn   ·   Yanlış: ${this.rules.mistakeCount}\n\nTekrar için BOŞLUK`
        );
    }

    private renderQuestion () {
        const q = this.rules.current;
        this.instructionText.setText(q.askFor === 'YAZI' ? 'YAZIYI seç' : 'RENGİ seç');
        this.instructionText.setColor(q.askFor === 'YAZI' ? '#ffffff' : '#ffd166');
        this.wordText.setText(q.word);
        this.wordText.setColor(INK[q.ink]);
        this.progressText.setText(`${this.rules.correctCount}/${this.rules.targetCorrect}`);
    }
}
