// PROTOTİP: Uzay Nişancısı Mini Oyunu. Gemiyi sağa sola kaydır, sallanan 10 hedefi vur.
// Başarısız olmak yok: ekranda aynı anda tek mermi olabilir, yani ıskalayan mermi
// yukarı çıkıp kaybolana kadar yeniden ateş edilemez. Iskalamanın bedeli bu bekleme.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { MiniGame, YELLOW } from '../picker/MiniGame';

const LEFT = 62;
const RIGHT = 962;
const TOP = 150;
const SHIP_Y = 680;
const SHIP_SPEED = 460;     // piksel/saniye
const BULLET_SPEED = 780;
const TARGET_COUNT = 10;
const SWING = 150;          // hedeflerin sağa sola salınım genişliği

export class ShooterPrototype extends MiniGame {
    private ship!: GameObjects.Rectangle;
    private bullet: GameObjects.Rectangle | null = null;
    private targets: GameObjects.Rectangle[] = [];
    private hits = 0;
    private elapsed = 0;   // oyun içi süre; kilitliyken durur

    constructor () {
        super('ShooterPrototype', 'UZAY NİŞANCISI', '← → ile gemiyi kaydır, BOŞLUK ile ateş et.\n10 hedefi vur. Iskalarsan mermin dönene kadar beklersin.');
    }

    protected begin () {
        this.hits = 0;
        this.elapsed = 0;
        this.bullet = null;
        this.progress(0, TARGET_COUNT);

        // 2 sıra × 5 hedef. Dizilim sabit: aynı Etapta bütün Takımlar aynı şeyi görür.
        this.targets = Array.from({ length: TARGET_COUNT }, (_, i) => {
            const row = Math.floor(i / 5);
            const target = this.rect(0, 220 + row * 90, 56, 36, 0xe57373);
            target.setData('home', 272 + (i % 5) * 120);
            target.setData('row', row);
            return target;
        });
        this.ship = this.rect(512, SHIP_Y, 70, 26, YELLOW);
        this.placeTargets();
    }

    // İki sıra birbirine zıt yönde salınır.
    private placeTargets () {
        this.targets.forEach(target => {
            const phase = this.elapsed * 1.7 + target.getData('row') * Math.PI;
            target.x = target.getData('home') + Math.sin(phase) * SWING;
        });
    }

    protected tick () {
        if (!this.playing) return;
        const dt = this.dt;
        this.elapsed += dt;
        this.placeTargets();

        const direction = (this.held.has('ArrowRight') ? 1 : 0) - (this.held.has('ArrowLeft') ? 1 : 0);
        this.ship.x = Math.max(LEFT + 35, Math.min(RIGHT - 35, this.ship.x + direction * SHIP_SPEED * dt));

        // Ateş: BOŞLUK basılıyken ve ekranda mermi yokken.
        if (!this.bullet && this.held.has(' ')) {
            this.bullet = this.rect(this.ship.x, SHIP_Y - 24, 6, 22, 0xffffff);
        }
        if (!this.bullet) return;

        this.bullet.y -= BULLET_SPEED * dt;
        const bullet = this.bullet;

        const hit = this.targets.find(t => Math.abs(t.x - bullet.x) < 31 && Math.abs(t.y - bullet.y) < 29);
        if (hit) {
            hit.destroy();
            bullet.destroy();
            this.bullet = null;
            this.targets = this.targets.filter(t => t !== hit);
            this.progress(++this.hits, TARGET_COUNT);
            if (this.hits >= TARGET_COUNT) this.win();
            return;
        }

        if (bullet.y < TOP) {
            bullet.destroy();
            this.bullet = null;
            this.mistakes++;   // ıskalama: kilit yok, kaybedilen zaman merminin yolculuğu
        }
    }
}
