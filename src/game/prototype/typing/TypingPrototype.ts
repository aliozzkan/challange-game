// PROTOTİP: Hızlı Yazma Mini Oyununu ekrana çizen Phaser sahnesi.
// Kurallar TypingRules'ta; bu dosya yalnızca çizer, klavyeyi dinler ve süreyi tutar.

import { GameObjects, Scene } from 'phaser';
import { TypingRules } from './TypingRules';

const FONT = { fontFamily: 'Courier New, monospace', fontSize: 44, fontStyle: 'bold' };
const MAX_LINE_CHARS = 26;   // bir satıra sığacak en fazla harf
const LINE_HEIGHT = 70;

const COLOR_DONE = '#6bd36b';     // yazılmış harfler
const COLOR_PENDING = '#8a93a6';  // henüz yazılmamış harfler
const COLOR_CURRENT = '#ffffff';  // sıradaki harf
const COLOR_WRONG = '#ff6b6b';    // yanlış basınca kısa süre

type Phase = 'ready' | 'playing' | 'finished';

export class TypingPrototype extends Scene {
    private rules!: TypingRules;
    private phase: Phase = 'ready';
    private startedAt = 0;

    // Metindeki her harf ayrı bir Text nesnesi; böylece her birini ayrı renklendirebiliyoruz.
    private chars: GameObjects.Text[] = [];
    private cursor!: GameObjects.Rectangle;

    private titleText!: GameObjects.Text;
    private timerText!: GameObjects.Text;
    private progressText!: GameObjects.Text;
    private messageText!: GameObjects.Text;

    constructor () {
        super('TypingPrototype');
    }

    create () {
        this.cameras.main.setBackgroundColor('#1b1f2a');
        const ui = { fontFamily: 'Arial Black', color: '#ffffff' };

        this.timerText = this.add.text(40, 30, '0.0 sn', { ...ui, fontSize: 32 });
        this.progressText = this.add.text(984, 30, '', { ...ui, fontSize: 32 }).setOrigin(1, 0);
        this.titleText = this.add.text(512, 150, '', { ...ui, fontSize: 36 }).setOrigin(0.5);
        this.messageText = this.add.text(512, 620, '', { ...ui, fontSize: 28, align: 'center' }).setOrigin(0.5);
        this.cursor = this.add.rectangle(0, 0, 0, 5, 0xffd166).setOrigin(0, 0).setVisible(false);

        // 'keydown' her tuş basışında çalışır; event.key basılan karakterdir ("a", "ş", " " ya da "Shift").
        // Klavyeyi Phaser üzerinden değil, doğrudan tarayıcıdan dinliyoruz: Phaser aynı karede gelen
        // birden fazla tuşu tekrar tekrar işleyebiliyor, hızlı yazmada bu harflerin kendiliğinden yazılmasına yol açıyordu.
        const onKeyDown = (event: KeyboardEvent) => this.onKey(event);
        window.addEventListener('keydown', onKeyDown);
        // Sahne kapanınca dinlemeyi bırak; yoksa kapalı sahne tuşlara tepki vermeye devam eder.
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));

        this.showReadyScreen();
    }

    update (time: number) {
        if (this.phase === 'playing') {
            this.timerText.setText(`${((time - this.startedAt) / 1000).toFixed(1)} sn`);
        }
    }

    private onKey (event: KeyboardEvent) {
        if (this.phase !== 'playing') {
            if (event.key === ' ') this.startRun();
            return;
        }

        const result = this.rules.type(event.key);
        if (result === 'ignored') return;

        if (result === 'wrong') {
            this.flashWrong();
            return;
        }

        if (this.rules.isFinished) {
            this.finish();
            return;
        }

        this.renderProgress();
    }

    private showReadyScreen () {
        this.phase = 'ready';
        this.titleText.setText('HIZLI YAZMA');
        this.messageText.setText('Ekrandaki kelimeleri aynen yaz.\nYanlış harf seni ilerletmez.\n\nBaşlamak için BOŞLUK');
    }

    private startRun () {
        this.rules = new TypingRules();
        this.layoutText();
        this.startedAt = this.time.now;
        this.phase = 'playing';
        this.titleText.setText('YAZ!');
        this.messageText.setText('');
        this.renderProgress();
    }

    // Metni kelime sınırlarından satırlara böler ve her harfi ekrana tek tek koyar.
    private layoutText () {
        this.chars.forEach(c => c.destroy());
        this.chars = [];

        const lines: string[] = [];
        let line = '';
        for (const word of this.rules.text.split(' ')) {
            const candidate = line ? `${line} ${word}` : word;
            if (candidate.length > MAX_LINE_CHARS) {
                lines.push(line + ' ');   // satır sonundaki boşluk da yazılacak bir harf
                line = word;
            } else {
                line = candidate;
            }
        }
        lines.push(line);

        // Tek bir harfin genişliğini ölçüyoruz; eşit genişlikli (monospace) yazı tipinde hepsi aynıdır.
        const probe = this.add.text(0, 0, 'M', FONT);
        const charWidth = probe.width;
        probe.destroy();

        const top = 384 - (lines.length * LINE_HEIGHT) / 2;
        lines.forEach((lineText, row) => {
            const left = 512 - (lineText.trimEnd().length * charWidth) / 2;
            [...lineText].forEach((ch, col) => {
                // Boşlukları silik bir nokta olarak gösteriyoruz ki yazılması gerektiği görülsün.
                const shown = ch === ' ' ? '·' : ch;
                this.chars.push(this.add.text(left + col * charWidth, top + row * LINE_HEIGHT, shown, FONT));
            });
        });
    }

    private renderProgress () {
        const pos = this.rules.position;
        this.chars.forEach((c, i) => {
            c.setColor(i < pos ? COLOR_DONE : i === pos ? COLOR_CURRENT : COLOR_PENDING);
        });

        const current = this.chars[pos];
        if (current) {
            this.cursor.setVisible(true).setPosition(current.x, current.y + current.height).setSize(current.width, 5);
        }
        this.progressText.setText(`%${Math.floor((pos / this.rules.text.length) * 100)}`);
    }

    // Yanlış harf: sıradaki harf kısa bir süre kırmızı yanar, imleç yerinde kalır.
    private flashWrong () {
        const current = this.chars[this.rules.position];
        current.setColor(COLOR_WRONG);
        this.time.delayedCall(200, () => {
            if (this.phase === 'playing') this.renderProgress();
        });
    }

    private finish () {
        this.phase = 'finished';
        const seconds = ((this.time.now - this.startedAt) / 1000).toFixed(2);
        const words = this.rules.text.split(' ').length;

        this.renderProgress();
        this.cursor.setVisible(false);
        this.timerText.setText(`${seconds} sn`);
        this.progressText.setText('%100');
        this.titleText.setText('BİTTİ!');
        this.messageText.setText(
            `Süre: ${seconds} sn   ·   ${words} kelime   ·   Yanlış: ${this.rules.mistakeCount}\n\nTekrar için BOŞLUK`
        );
    }
}
