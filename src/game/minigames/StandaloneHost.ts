// Menüden tek başına açılan Mini Oyun: hazır kartı, BOŞLUK ile (yeniden) başlatma, ESC ile menü.

import { Scene } from 'phaser';
import { HEIGHT, MARGIN_BOTTOM, WIDTH } from '../screen.ts';
import { loadOrCreateAvatar } from '../online/deviceAvatar.ts';
import { seconds } from '../ui/format.ts';
import { hex, MUTED } from '../ui/palette.ts';
import { label, ORIGIN } from '../ui/widgets.ts';
import { LegCards } from './LegCards.ts';
import type { LegControls, LegHost, RunResult } from './LegHost.ts';
import { startsRun } from './legStart.ts';

const MENU_HINT_SIZE = 20;

export class StandaloneHost implements LegHost {
    readonly avatar = loadOrCreateAvatar();
    private cards!: LegCards;
    private waiting = true; // hazır kartında ya da bitişten sonra: BOŞLUK bekleniyor
    private finishedAt = -Infinity;

    constructor(
        private scene: Scene,
        private controls: LegControls
    ) {}

    onCreate() {
        this.cards = new LegCards(this.scene, this.controls);
        label(this.scene, WIDTH / 2, HEIGHT - MARGIN_BOTTOM, 'ESC: menü', MENU_HINT_SIZE, {
            color: hex(MUTED),
            origin: ORIGIN.bottomCenter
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
