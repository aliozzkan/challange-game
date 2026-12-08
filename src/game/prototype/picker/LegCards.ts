// PROTOTİP: Mini Oyunun üstündeki kartlar: kurallar, geri sayım, sonuç ve geri sayımın altındaki not.

import { GameObjects, Scene } from 'phaser';
import { up } from '../../ui/format.ts';
import { ACCENT, ALERT, hex, HOVER, INK, PANEL } from '../../ui/palette.ts';
import { box, label, timeBar } from '../../ui/widgets.ts';
import type { Card } from './LegHost.ts';

const CARD_DEPTH = 10;
const PROMPT_SIZE = 36;
const COUNTDOWN_SIZE = 64;
const RULES_BODY = { size: 28, y: 350 };
// Kısa sonuç satırları (Etap Sonucu, "Tur bitti") kurallardan büyük yazılır.
const RESULT_BODY = { size: 40, y: 384 };
const TITLE_SIZE = 30;
const STRIPED_TITLE_SIZE = 40;

export class LegCards {
    private card: GameObjects.Container;
    private title: GameObjects.Text;
    private stripe: GameObjects.Rectangle;
    private body: GameObjects.Text;
    private big: GameObjects.Text;
    private notice: GameObjects.Container | null = null;
    private timeBar: GameObjects.GameObject[] = [];

    constructor(
        private scene: Scene,
        private gameTitle: string,
        private gameHelp: string
    ) {
        this.title = label(scene, 512, 262, '', TITLE_SIZE, { head: true });
        this.body = label(scene, 512, RULES_BODY.y, '', RULES_BODY.size, { wrap: 580 });
        this.big = label(scene, 512, 480, '', COUNTDOWN_SIZE, { head: true, color: hex(ALERT) });
        this.stripe = scene.add.rectangle(196, 224, 632, 76, INK).setOrigin(0).setVisible(false);
        this.card = scene.add
            .container(0, 0, [
                box(scene, 192, 220, 640, 330, { shadow: 8 }),
                this.stripe,
                this.title,
                this.body,
                this.big
            ])
            .setDepth(CARD_DEPTH)
            .setVisible(false);
    }

    /** Mini Oyunun adı ve kuralları; altında büyük yazıyla prompt (ör. "BOŞLUK ile başla"). */
    showRulesCard(prompt: string) {
        this.showPrompt(this.gameTitle, this.gameHelp, prompt);
    }

    /** Kurallar ekranda dururken başlamaya kalan saniye. */
    showCountdown(secondsLeft: number) {
        this.showPrompt(this.gameTitle, this.gameHelp, String(secondsLeft), COUNTDOWN_SIZE);
    }

    /** Kurallar düzeninde başka bir kart (ör. tek başına oynarken "Bitti!"). */
    showPrompt(title: string, body: string, prompt: string, promptSize = PROMPT_SIZE) {
        this.setTitle(title);
        this.body.setText(up(body)).setFontSize(RULES_BODY.size).setY(RULES_BODY.y);
        this.big.setText(up(prompt)).setFontSize(promptSize);
        this.card.setVisible(true);
    }

    /** Sahneden çıkmadan önceki kart; altında kalan süreyi gösteren çubukla. Not varsa kalkar. */
    showResultCard(card: Card) {
        this.hideNotice();
        this.setTitle(card.title, card.color);
        this.body
            .setText(up(card.lines.join('\n')))
            .setFontSize(RESULT_BODY.size)
            .setY(RESULT_BODY.y);
        this.big.setText('');
        this.card.setVisible(true);
        this.timeBar.forEach(obj => obj.destroy());
        this.timeBar = timeBar(this.scene, 222, 516, 580, card.ms, 10);
        this.card.add(this.timeBar);
    }

    /** stripeColor verilirse başlık o renkte bir şeridin üstünde, büyük ve gölgeli yazılır. */
    private setTitle(title: string, stripeColor?: number) {
        const striped = stripeColor !== undefined;
        this.stripe.setVisible(striped).setFillStyle(stripeColor ?? INK);
        this.title
            .setText(up(title))
            .setFontSize(striped ? STRIPED_TITLE_SIZE : TITLE_SIZE)
            .setColor(hex(striped ? PANEL : INK))
            .setShadow(3, 3, hex(INK), 0, false, striped); // açık takım renginde de okunsun
    }

    /** Geri sayımın altında küçük bir kart (ör. Devir olmadığında önceki Etabın Sonucu). */
    showNotice(card: Card) {
        const scene = this.scene;
        this.notice = scene.add
            .container(0, 0, [
                box(scene, 302, 580, 420, 120, { fill: HOVER }),
                label(scene, 512, 612, card.title, 26, { head: true, color: hex(ACCENT) }),
                label(scene, 512, 662, card.lines.join('\n'), 24)
            ])
            .setDepth(CARD_DEPTH);
    }

    /** Kartı ve notu kaldırır (oyun başlıyor). */
    hide() {
        this.card.setVisible(false);
        this.hideNotice();
    }

    private hideNotice() {
        this.notice?.destroy();
        this.notice = null;
    }
}
