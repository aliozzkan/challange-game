// Uzay Nişancısı Mini Oyunu. Gemiyi sağa sola kaydır, sallanan hedefleri vur.
// Başarısız olmak yok: ekranda aynı anda tek mermi olabilir, yani ıskalayan mermi
// yukarı çıkıp kaybolana kadar yeniden ateş edilemez. Iskalamanın bedeli bu bekleme.
// Kural ve çizim aynı dosyada: durum alanlarda tutulur, render() çizer; ortak geometri arcade/geometry.ts'te.

import { GameObjects } from 'phaser';
import { WIDTH } from '../../screen.ts';
import { clamp, FIELD, overlaps, type Box } from '../arcade/geometry.ts';
import { RED, WHITE } from '../colors.ts';
import { MiniGame } from '../MiniGame.ts';
import { GUISES } from '../guises.ts';

const SHIP_Y = 680;
const SHIP_PIXEL = 5;
const SHIP_W = GUISES.ShooterPrototype.shape[0].length * SHIP_PIXEL;
const SHIP_SPEED = 460; // piksel/saniye
const BULLET_W = 6;
const BULLET_H = 22;
const BULLET_SPEED = 780;
const TARGET_W = 56;
const TARGET_H = 36;
// Dizilim sabit: aynı Etapta bütün Takımlar aynı şeyi görür.
const TARGET_GRID = { rows: 2, perRow: 5, top: 220, rowStep: 90, colStep: 120 } as const;
export const TARGETS_TO_HIT = TARGET_GRID.rows * TARGET_GRID.perRow;
const SWING = 150; // hedeflerin sağa sola salınım genişliği
const SWING_SPEED = 1.7; // radyan/saniye

// home: salınımın ortası. row: 0 ya da 1; iki sıra birbirine zıt yönde salınır.
type Target = { home: number; row: number; box: Box; body: GameObjects.Rectangle };
type Bullet = { box: Box; body: GameObjects.Rectangle };

export class Shooter extends MiniGame {
    private shipX = 0;
    private bullet: Bullet | null = null;
    private targets: Target[] = [];
    private hits = 0;
    private elapsed = 0; // oyun içi süre; kilitliyken durur
    private shipBody!: GameObjects.Image;

    protected begin() {
        this.shipX = WIDTH / 2;
        this.hits = 0;
        this.elapsed = 0;
        this.bullet = null;
        this.progress(0, TARGETS_TO_HIT);

        const { perRow, top, rowStep, colStep } = TARGET_GRID;
        this.targets = Array.from({ length: TARGETS_TO_HIT }, (_, i) => {
            const row = Math.floor(i / perRow);
            const col = i % perRow;
            const box = { x: 0, y: top + row * rowStep, halfW: TARGET_W / 2, halfH: TARGET_H / 2 };
            const body = this.rect(box.x, box.y, TARGET_W, TARGET_H, RED);
            return { home: WIDTH / 2 + (col - (perRow - 1) / 2) * colStep, row, box, body };
        });
        this.shipBody = this.guise(this.shipX, SHIP_Y, SHIP_W);
        this.swingTargets();
        this.render();
    }

    private swingTargets() {
        this.targets.forEach(target => {
            const phase = this.elapsed * SWING_SPEED + target.row * Math.PI;
            target.box.x = target.home + Math.sin(phase) * SWING;
        });
    }

    private render() {
        this.shipBody.x = this.shipX;
        this.targets.forEach(target => {
            target.body.x = target.box.x;
        });
        if (this.bullet) this.bullet.body.y = this.bullet.box.y;
    }

    protected tick() {
        const dt = this.dt;
        this.elapsed += dt;
        this.swingTargets();

        const shipX = this.shipX + this.horizontalInput() * SHIP_SPEED * dt;
        this.shipX = clamp(shipX, FIELD.left + SHIP_W / 2, FIELD.right - SHIP_W / 2);

        if (!this.bullet && this.isHeld(' ')) this.fire();
        if (this.bullet && this.moveBullet(this.bullet)) return this.win();
        this.render();
    }

    private fire() {
        const y = SHIP_Y - this.shipBody.displayHeight / 2 - BULLET_H / 2; // geminin üstüne oturur
        const box = { x: this.shipX, y, halfW: BULLET_W / 2, halfH: BULLET_H / 2 };
        this.bullet = { box, body: this.rect(box.x, box.y, BULLET_W, BULLET_H, WHITE) };
    }

    /** @returns bütün hedefler vuruldu mu */
    private moveBullet(bullet: Bullet): boolean {
        bullet.box.y -= BULLET_SPEED * this.dt;

        const hit = this.targets.find(target => overlaps(target.box, bullet.box));
        if (hit) {
            hit.body.destroy();
            this.removeBullet();
            this.targets = this.targets.filter(target => target !== hit);
            this.progress(++this.hits, TARGETS_TO_HIT);
            return this.hits >= TARGETS_TO_HIT;
        }

        if (bullet.box.y < FIELD.top) {
            this.removeBullet();
            this.slip(); // kaybedilen zaman merminin yolculuğu
        }
        return false;
    }

    private removeBullet() {
        this.bullet?.body.destroy();
        this.bullet = null;
    }
}
