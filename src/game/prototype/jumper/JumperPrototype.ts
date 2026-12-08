// PROTOTİP: Yukarı Zıpla Mini Oyunu. Karakter kendiliğinden zıplar; sağa sola yönlendirip platformdan platforma en üstteki yeşile çık.
// Başarısız olmak yok: aşağı düşen kısa bir kilitten sonra ulaştığı en yüksek platformdan devam eder.
// Platformların yeri sabit (rastgele değil): aynı Etapta bütün Takımlar aynı kuleye tırmanır.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { FIELD } from '../arcade/geometry.ts';
import { BOX, GREEN, YELLOW } from '../picker/colors.ts';
import { LOCK_MS, MiniGame } from '../picker/MiniGame.ts';

const GRAVITY = 1800;
const JUMP = -840; // platforma değince verilen yukarı hız (yaklaşık 195 piksel yükselir)
const MOVE_SPEED = 430;
const PLATFORM_W = 110;
const PLATFORM_H = 18;
const PLAYER_SIZE = 36;
const PLAYER_DEPTH = 5;
// Karakterin ortası platformun kenarından en çok bu kadar dışarıdayken basabilir; yarı boyundan (18) az, yani
// platformun ucuna yalnızca köşesiyle değen düşer.
const LANDING_REACH = 14;
const STEP = 135; // iki platform arası yükseklik
const FIRST_PLATFORM_Y = 660;

// Ekrandaki y konumları.
const HUD_BOTTOM = 140; // bunun üstünde kalan nesneler gizlenir, süre ve başlıkla karışmasın
const RESPAWN_PLATFORM_Y = 560; // karakter yeniden başlarken altındaki platform
const CAMERA_FOLLOW_Y = 380; // karakter bundan yukarı çıkınca kamera da yukarı kayar
const FALL_Y = 800; // karakter bundan aşağı inince düşmüş sayılır

// Aşağıdan yukarıya platformlar. Sonuncusu hedef.
const PLATFORMS = [
    { x: 512 },
    { x: 380 },
    { x: 620 },
    { x: 800 },
    { x: 560 },
    { x: 300 },
    { x: 150 },
    { x: 420 },
    { x: 680 },
    { x: 860 },
    { x: 600 },
    { x: 340 },
    { x: 520 },
    { x: 760 },
    { x: 512 }
];
const GOAL = PLATFORMS.length - 1;

export class JumperPrototype extends MiniGame {
    private player!: GameObjects.Rectangle;
    private platforms: { x: number; y: number; body: GameObjects.Rectangle }[] = [];
    private x = 0;
    private y = 0; // karakterin merkezinin dünyadaki konumu (yukarı çıktıkça küçülür)
    private vy = 0;
    private camera = 0; // ekranın üst kenarının dünyadaki y konumu
    private best = 0; // ulaşılan en yüksek platform

    protected begin() {
        this.best = 0;
        this.progress(0, GOAL);
        this.platforms = PLATFORMS.map(({ x }, i) => {
            const y = FIRST_PLATFORM_Y - i * STEP;
            return { x, y, body: this.rect(x, y, PLATFORM_W, PLATFORM_H, i === GOAL ? GREEN : BOX) };
        });
        this.player = this.rect(0, 0, PLAYER_SIZE, PLAYER_SIZE, YELLOW).setDepth(PLAYER_DEPTH);
        this.respawn();
        this.render();
    }

    // Karakteri ulaştığı en yüksek platformun üstüne koyar ve zıplatır.
    private respawn() {
        const platform = this.platforms[this.best];
        this.x = platform.x;
        this.y = platform.y - PLATFORM_H / 2 - PLAYER_SIZE / 2;
        this.vy = JUMP;
        this.camera = Math.min(0, platform.y - RESPAWN_PLATFORM_Y);
    }

    private render() {
        const show = (obj: GameObjects.Rectangle, x: number, worldY: number) => {
            const screenY = worldY - this.camera;
            obj.setPosition(x, screenY).setVisible(screenY > HUD_BOTTOM);
        };
        this.platforms.forEach(p => show(p.body, p.x, p.y));
        show(this.player, this.x, this.y);
    }

    protected tick() {
        const dt = this.dt;

        this.x += this.horizontalInput() * MOVE_SPEED * dt;
        if (this.x < FIELD.left) this.x = FIELD.right;
        if (this.x > FIELD.right) this.x = FIELD.left;

        const feetBefore = this.y + PLAYER_SIZE / 2;
        this.vy += GRAVITY * dt;
        this.y += this.vy * dt;
        const feet = this.y + PLAYER_SIZE / 2;

        // Yalnızca düşerken ve ayaklar bu karede platformun üst yüzünü geçtiyse basılmış sayılır.
        if (this.vy > 0) {
            const landed = this.platforms.findIndex(p => {
                const top = p.y - PLATFORM_H / 2;
                return feetBefore <= top && feet >= top && Math.abs(this.x - p.x) < PLATFORM_W / 2 + LANDING_REACH;
            });
            if (landed >= 0) {
                this.y = this.platforms[landed].y - PLATFORM_H / 2 - PLAYER_SIZE / 2;
                this.vy = JUMP;
                this.best = Math.max(this.best, landed);
                this.progress(this.best, GOAL);
                if (landed === GOAL) return this.win();
            }
        }

        // Kamera yalnızca yukarı kayar; karakter ekranın altından çıkarsa düşmüş sayılır.
        this.camera = Math.min(this.camera, this.y - CAMERA_FOLLOW_Y);
        if (this.y - this.camera > FALL_Y) {
            this.miss(LOCK_MS.medium);
            this.respawn();
        }
        this.render();
    }
}
