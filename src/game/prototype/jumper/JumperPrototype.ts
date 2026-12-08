// PROTOTİP: Yukarı Zıpla Mini Oyunu. Karakter kendiliğinden zıplar; sağa sola yönlendirip platformdan platforma en üstteki yeşile çık.
// Başarısız olmak yok: aşağı düşen kısa bir kilitten sonra ulaştığı en yüksek platformdan devam eder.
// Platformların yeri sabit (rastgele değil): aynı Etapta bütün Takımlar aynı kuleye tırmanır.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { FIELD } from '../arcade/geometry.ts';
import { BOX, GREEN, LOCK_MS, MiniGame, YELLOW } from '../picker/MiniGame.ts';

const GRAVITY = 1800;
const JUMP = -840; // platforma değince verilen yukarı hız (yaklaşık 195 piksel yükselir)
const MOVE_SPEED = 430;
const PLATFORM_W = 110;
const PLATFORM_H = 18;
const PLAYER_SIZE = 36;
// Karakterin ortası platformun kenarından en çok bu kadar dışarıdayken basabilir; yarı boyundan (18) az, yani
// platformun ucuna yalnızca köşesiyle değen düşer.
const LANDING_REACH = 14;
const STEP = 135; // iki platform arası yükseklik
const HUD_BOTTOM = 140; // bunun üstünde kalan nesneler gizlenir, süre ve başlıkla karışmasın

// Aşağıdan yukarıya platformların yatay konumu. Sonuncusu hedef.
const PLATFORM_XS = [512, 380, 620, 800, 560, 300, 150, 420, 680, 860, 600, 340, 520, 760, 512];
const GOAL = PLATFORM_XS.length - 1;

export class JumperPrototype extends MiniGame {
    private player!: GameObjects.Rectangle;
    private platforms: { x: number; y: number; body: GameObjects.Rectangle }[] = [];
    private x = 0;
    private y = 0; // karakterin merkezinin dünyadaki konumu (yukarı çıktıkça küçülür)
    private vy = 0;
    private camera = 0; // ekranın üst kenarının dünyadaki y konumu
    private best = 0; // ulaşılan en yüksek platform

    constructor() {
        super(
            'JumperPrototype',
            'YUKARI ZIPLA',
            '← → ile yönlendir, platformlara basarak yeşile çık.\nKenardan çıkınca öbür kenardan girersin. Düşersen son platformuna dönersin.'
        );
    }

    protected begin() {
        this.best = 0;
        this.progress(0, GOAL);
        this.platforms = PLATFORM_XS.map((x, i) => {
            const y = 660 - i * STEP;
            return { x, y, body: this.rect(x, y, PLATFORM_W, PLATFORM_H, i === GOAL ? GREEN : BOX) };
        });
        this.player = this.rect(0, 0, PLAYER_SIZE, PLAYER_SIZE, YELLOW).setDepth(5);
        this.respawn();
        this.render();
    }

    // Karakteri ulaştığı en yüksek platformun üstüne koyar ve zıplatır.
    private respawn() {
        const platform = this.platforms[this.best];
        this.x = platform.x;
        this.y = platform.y - PLATFORM_H / 2 - PLAYER_SIZE / 2;
        this.vy = JUMP;
        this.camera = Math.min(0, platform.y - 560);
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
        this.camera = Math.min(this.camera, this.y - 380);
        if (this.y - this.camera > 800) {
            this.miss(LOCK_MS.medium);
            this.respawn();
        }
        this.render();
    }
}
