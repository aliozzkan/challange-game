// Maçın Etabı olarak açılan Mini Oyun: yarış şeridinin altına yerleşir, geri sayımla başlar, her kare
// Maça "bırakayım mı?" diye sorar ve bitince Maçın söylediği sahneye (gerekirse önce bir kart göstererek) geçer.

import { Scene } from 'phaser';
import { RESOLUTION } from '../display.ts';
import { HEIGHT, WIDTH } from '../screen.ts';
import { FADE_MS, flashGo, leaveScene } from '../ui/transitions.ts';
import { LegCards } from './LegCards.ts';
import type { LegControls, LegHost, MatchRun, NextScene, RunResult } from './LegHost.ts';
import { LegCountdown } from './legStart.ts';

const GO = { size: 96, holdMs: 250, depth: 20 } as const;

export class MatchLegHost implements LegHost {
    private cards!: LegCards;
    private countdown!: LegCountdown;
    private started = false;
    private leaving = false; // kart gösteriliyor, birazdan sahneden çıkılacak

    constructor(
        private scene: Scene,
        private controls: LegControls,
        private run: MatchRun
    ) {}

    get avatar() {
        return this.run.avatar;
    }

    onCreate() {
        this.fitBelow(this.run.topInset);
        this.cards = new LegCards(this.scene, this.controls);
        // Geri sayım duvar saatiyle: sahnenin saati create sırasında bir önceki koşudan kalma değeri gösterir.
        this.countdown = new LegCountdown(this.run.countdownMs, FADE_MS, Date.now());
        if (this.run.notice) this.cards.showNotice(this.run.notice);
    }

    // Maçta ekranın üstünde yarış şeridi durur. Oyunu yeniden yazmak yerine sahnenin "kamerasını" küçültüp
    // şeridin altına yerleştiriyoruz: oyun kendini hâlâ 1024×768 sanır, kamera onu daha küçük gösterir.
    private fitBelow(topInset: number) {
        // Görüntü alanı tuval pikseliyle verilir; tuval 1024×768'in RESOLUTION katı olduğu için çarpıyoruz.
        const height = HEIGHT - topInset;
        const zoom = height / HEIGHT;
        const width = WIDTH * zoom;
        this.scene.cameras.main
            .setViewport(
                ((WIDTH - width) / 2) * RESOLUTION,
                topInset * RESOLUTION,
                width * RESOLUTION,
                height * RESOLUTION
            )
            .setZoom(zoom * RESOLUTION)
            .centerOn(WIDTH / 2, HEIGHT / 2);
    }

    onUpdate() {
        if (this.leaving) return;
        const exit = this.run.exit();
        if (exit) return this.leave(exit);
        if (!this.started) this.countDown();
    }

    // Kural kartı ekranda dururken saniye saniye geriye sayar (sessiz), sonra oyunu başlatır.
    private countDown() {
        const step = this.countdown.step(Date.now());
        if (step.kind === 'count') this.cards.showCountdown(step.secondsLeft);
        if (step.kind === 'start') this.start();
    }

    private start() {
        this.started = true;
        this.cards.hide();
        this.controls.startRun();
        if (this.countdown.flashesGo) flashGo(this.scene, { ...GO, x: WIDTH / 2, y: HEIGHT / 2 });
    }

    onProgress(fraction: number) {
        this.run.progress(fraction);
    }

    onFinish({ ms }: RunResult) {
        this.leave(this.run.done(Math.round(ms)));
    }

    // Sahneden çıkmadan önce kartı gösterir (Etap Sonucu ya da "Tur bitti"); kart yoksa hemen çıkar.
    private leave(next: NextScene) {
        this.leaving = true;
        this.controls.stopRun();
        const card = next.card;
        if (!card || card.ms <= 0) return leaveScene(this.scene, next.key, next.data);
        this.controls.clearRun();
        this.cards.showResultCard(card);
        this.scene.time.delayedCall(card.ms, () => leaveScene(this.scene, next.key, next.data));
    }
}
