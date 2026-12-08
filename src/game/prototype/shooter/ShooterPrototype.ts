// PROTOTİP: Uzay Nişancısı Mini Oyunu. Gemiyi sağa sola kaydır, sallanan 10 hedefi vur.
// Başarısız olmak yok: ekranda aynı anda tek mermi olabilir, yani ıskalayan mermi
// yukarı çıkıp kaybolana kadar yeniden ateş edilemez. Iskalamanın bedeli bu bekleme.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { clamp, FIELD, overlaps, type Box } from '../arcade/geometry.ts';
import { MiniGame, YELLOW } from '../picker/MiniGame.ts';

const SHIP_Y = 680;
const SHIP_W = 70;
const SHIP_SPEED = 460; // piksel/saniye
const BULLET_W = 6;
const BULLET_H = 22;
const BULLET_SPEED = 780;
const TARGET_W = 56;
const TARGET_H = 36;
const TARGET_COUNT = 10;
const SWING = 150; // hedeflerin sağa sola salınım genişliği

// home: salınımın ortası. row: 0 ya da 1; iki sıra birbirine zıt yönde salınır.
type Target = { home: number; row: number; box: Box; body: GameObjects.Rectangle };
type Bullet = { box: Box; body: GameObjects.Rectangle };

export class ShooterPrototype extends MiniGame {
    private shipX = 0;
    private bullet: Bullet | null = null;
    private targets: Target[] = [];
    private hits = 0;
    private elapsed = 0; // oyun içi süre; kilitliyken durur
    private shipBody!: GameObjects.Rectangle;

    constructor() {
        super(
            'ShooterPrototype',
            'UZAY NİŞANCISI',
            '← → ile gemiyi kaydır, BOŞLUK ile ateş et.\n10 hedefi vur. Iskalarsan mermin dönene kadar beklersin.'
        );
    }

    protected begin() {
        this.shipX = 512;
        this.hits = 0;
        this.elapsed = 0;
        this.bullet = null;
        this.progress(0, TARGET_COUNT);

        // 2 sıra × 5 hedef. Dizilim sabit: aynı Etapta bütün Takımlar aynı şeyi görür.
        this.targets = Array.from({ length: TARGET_COUNT }, (_, i) => {
            const row = Math.floor(i / 5);
            const box = { x: 0, y: 220 + row * 90, halfW: TARGET_W / 2, halfH: TARGET_H / 2 };
            const body = this.rect(box.x, box.y, TARGET_W, TARGET_H, 0xe57373);
            return { home: 272 + (i % 5) * 120, row, box, body };
        });
        this.shipBody = this.rect(this.shipX, SHIP_Y, SHIP_W, 26, YELLOW);
        this.swingTargets();
        this.render();
    }

    private swingTargets() {
        this.targets.forEach(target => {
            const phase = this.elapsed * 1.7 + target.row * Math.PI;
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
        const box = { x: this.shipX, y: SHIP_Y - 24, halfW: BULLET_W / 2, halfH: BULLET_H / 2 };
        this.bullet = { box, body: this.rect(box.x, box.y, BULLET_W, BULLET_H, 0xffffff) };
    }

    /** @returns bütün hedefler vuruldu mu */
    private moveBullet(bullet: Bullet): boolean {
        bullet.box.y -= BULLET_SPEED * this.dt;

        const hit = this.targets.find(target => overlaps(target.box, bullet.box));
        if (hit) {
            hit.body.destroy();
            this.removeBullet();
            this.targets = this.targets.filter(target => target !== hit);
            this.progress(++this.hits, TARGET_COUNT);
            return this.hits >= TARGET_COUNT;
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
