// Mini Oyunun üstündeki kartlar: Kılavuz (ya da kurallar), geri sayım, sonuç ve geri sayımın altındaki not.

import { GameObjects, Scene } from 'phaser';
import { WIDTH } from '../screen.ts';
import { up } from '../ui/format.ts';
import { ACCENT, ALERT, hex, HOVER, INK, PANEL } from '../ui/palette.ts';
import { box, label, timeBar } from '../ui/widgets.ts';
import type { Card, LegControls } from './LegHost.ts';
import { GUIDE_ON_CARD, guideLine } from './GuideView.ts';

const MID_X = WIDTH / 2;
const CARD = { w: 640, h: 330, top: 220, shadow: 8, padding: 30 } as const;
const CARD_LEFT = MID_X - CARD.w / 2;
const STRIPE = { inset: 4, h: 76 } as const;
const STRIPE_TOP = CARD.top + STRIPE.inset;
const TITLE_Y = STRIPE_TOP + STRIPE.h / 2;
const COUNTDOWN_Y = 480;
const TEXT_W = CARD.w - 2 * CARD.padding;
const TIME_BAR = { y: 516, h: 10 } as const;
const TITLE_SHADOW = 3;
const NOTICE = { w: 420, h: 120, top: 580, titleY: 612, titleSize: 26, linesY: 662, linesSize: 24 } as const;
const CARD_DEPTH = 10;
const PROMPT_SIZE = 36;
const COUNTDOWN_SIZE = 64;
const RULES_BODY = { size: 28, y: 350 };
const GUIDE_Y = 360;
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
    private readonly guide: GameObjects.Container | null;
    private readonly gameTitle: string;
    private readonly gameHelp: string;

    constructor(
        private scene: Scene,
        game: Pick<LegControls, 'title' | 'help' | 'guide'>
    ) {
        this.gameTitle = game.title;
        this.gameHelp = game.help;
        this.guide = game.guide ? guideLine(scene, game.guide, GUIDE_ON_CARD) : null;
        this.guide?.setPosition(MID_X - this.guide.width / 2, GUIDE_Y);
        this.title = label(scene, MID_X, TITLE_Y, '', TITLE_SIZE, { head: true });
        this.body = label(scene, MID_X, RULES_BODY.y, '', RULES_BODY.size, { wrap: TEXT_W });
        this.big = label(scene, MID_X, COUNTDOWN_Y, '', COUNTDOWN_SIZE, { head: true, color: hex(ALERT) });
        this.stripe = scene.add
            .rectangle(CARD_LEFT + STRIPE.inset, STRIPE_TOP, CARD.w - 2 * STRIPE.inset, STRIPE.h, INK)
            .setOrigin(0)
            .setVisible(false);
        this.card = scene.add
            .container(0, 0, [
                box(scene, CARD_LEFT, CARD.top, CARD.w, CARD.h, { shadow: CARD.shadow }),
                this.stripe,
                this.title,
                this.body,
                this.big,
                ...(this.guide ? [this.guide] : [])
            ])
            .setDepth(CARD_DEPTH)
            .setVisible(false);
    }

    /** Mini Oyunun adı ve Kılavuzu (yoksa kuralları); altında büyük yazıyla prompt (ör. "BOŞLUK ile başla"). */
    showRulesCard(prompt: string) {
        this.showGuideCard(prompt, PROMPT_SIZE);
    }

    /** Kılavuz ekranda dururken başlamaya kalan saniye. */
    showCountdown(secondsLeft: number) {
        this.showGuideCard(String(secondsLeft), COUNTDOWN_SIZE);
    }

    private showGuideCard(prompt: string, promptSize: number) {
        this.showPrompt(this.gameTitle, this.guide ? '' : this.gameHelp, prompt, promptSize);
        this.guide?.setVisible(true);
    }

    /** Kurallar düzeninde başka bir kart (ör. tek başına oynarken "Bitti!"). */
    showPrompt(title: string, body: string, prompt: string, promptSize = PROMPT_SIZE) {
        this.guide?.setVisible(false);
        this.setTitle(title);
        this.body.setText(up(body)).setFontSize(RULES_BODY.size).setY(RULES_BODY.y);
        this.big.setText(up(prompt)).setFontSize(promptSize);
        this.card.setVisible(true);
    }

    /** Sahneden çıkmadan önceki kart; altında kalan süreyi gösteren çubukla. Not varsa kalkar. */
    showResultCard(card: Card) {
        this.hideNotice();
        this.guide?.setVisible(false);
        this.setTitle(card.title, card.color);
        this.body
            .setText(up(card.lines.join('\n')))
            .setFontSize(RESULT_BODY.size)
            .setY(RESULT_BODY.y);
        this.big.setText('');
        this.card.setVisible(true);
        this.timeBar.forEach(obj => obj.destroy());
        this.timeBar = timeBar(this.scene, CARD_LEFT + CARD.padding, TIME_BAR.y, TEXT_W, card.ms, TIME_BAR.h);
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
            .setShadow(TITLE_SHADOW, TITLE_SHADOW, hex(INK), 0, false, striped); // açık takım renginde de okunsun
    }

    /** Geri sayımın altında küçük bir kart (ör. Devir olmadığında önceki Etabın Sonucu). */
    showNotice(card: Card) {
        const scene = this.scene;
        this.notice = scene.add
            .container(0, 0, [
                box(scene, MID_X - NOTICE.w / 2, NOTICE.top, NOTICE.w, NOTICE.h, { fill: HOVER }),
                label(scene, MID_X, NOTICE.titleY, card.title, NOTICE.titleSize, { head: true, color: hex(ACCENT) }),
                label(scene, MID_X, NOTICE.linesY, card.lines.join('\n'), NOTICE.linesSize)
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
