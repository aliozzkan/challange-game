// PROTOTİP: Menüden tek başına açılan Mini Oyun: hazır kartı, BOŞLUK ile (yeniden) başlatma, ESC ile menü.

import { Scene } from 'phaser';
import { HEIGHT, WIDTH } from '../../display.ts';
import { seconds } from '../../ui/format.ts';
import { hex, MUTED } from '../../ui/palette.ts';
import { label } from '../../ui/widgets.ts';
import { LegCards } from './LegCards.ts';
import type { LegControls, LegHost, RunResult } from './LegHost.ts';
import { startsRun } from './legStart.ts';

const MENU_HINT = { bottomMargin: 16, size: 20 } as const;
const CENTER = 0.5;

export class StandaloneHost implements LegHost {
    private cards!: LegCards;
    private waiting = true; // hazır kartında ya da bitişten sonra: BOŞLUK bekleniyor
    private finishedAt = -Infinity;

    constructor(
        private scene: Scene,
        private controls: LegControls
    ) {}

    onCreate() {
        this.cards = new LegCards(this.scene, this.controls.title, this.controls.help);
        label(this.scene, WIDTH / 2, HEIGHT - MENU_HINT.bottomMargin, 'ESC: menü', MENU_HINT.size, {
            color: hex(MUTED),
            origin: [CENTER, 1]
        });
        const handleKeyDown = (event: KeyboardEvent) => this.keyDown(event);
        window.addEventListener('keydown', handleKeyDown);
        this.scene.events.once('shutdown', () => window.removeEventListener('keydown', handleKeyDown));
        this.cards.showRulesCard('BOŞLUK ile başla');
    }

    private keyDown(event: KeyboardEvent) {
        if (event.key === 'Escape') return this.scene.scene.start('Menu');
        if (this.waiting && startsRun(event, this.scene.time.now - this.finishedAt)) this.start();
    }

    private start() {
        this.waiting = false;
        this.cards.hide();
        this.controls.startRun();
    }

    onUpdate() {}

    onProgress() {}

    onFinish({ ms, mistakes }: RunResult) {
        this.waiting = true;
        this.finishedAt = this.scene.time.now;
        this.controls.clearRun();
        this.cards.showPrompt(
            'Bitti!',
            `Süre: ${seconds(ms)}   ·   Yanlış: ${mistakes}\n\nMenü: ESC`,
            'Tekrar: BOŞLUK'
        );
    }
}
