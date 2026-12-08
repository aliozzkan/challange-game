// PROTOTİP: Engelli Koşu Mini Oyunu. Koşucu kendiliğinden koşar; alçak engelin üstünden zıpla, yüksek engelin altından eğil. 10 engel.
// Başarısız olmak yok: engele çarpan kısa bir kilitten sonra o engelin biraz gerisinden devam eder.
// Engellerin sırası ve aralığı sabit (rastgele değil): aynı Etapta bütün Takımlar aynı parkuru koşar.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { BOX, MiniGame, YELLOW } from '../picker/MiniGame.ts';

const GROUND = 600;
const PLAYER_X = 220;
const PLAYER_W = 40;
const STAND_H = 80;
const DUCK_H = 38;
const SPEED = 430; // parkurun kayma hızı, piksel/saniye
const GRAVITY = 2400;
const JUMP = -780; // zıplayınca verilen yukarı hız (yaklaşık 125 piksel yükselir)
const RETRY_DISTANCE = 320;

// low: yerde durur, üstünden zıplanır. high: yukarıdan sarkar, altından eğilerek geçilir (zıplayarak aşılamaz).
const KINDS = {
    low: { width: 36, top: GROUND - 56, bottom: GROUND, color: 0xe57373 },
    high: { width: 60, top: GROUND - 180, bottom: GROUND - 52, color: 0x64b5f6 }
};
type Kind = keyof typeof KINDS;

// distance: bir önceki engelden uzaklık.
const COURSE: { kind: Kind; distance: number }[] = [
    { kind: 'low', distance: 700 },
    { kind: 'low', distance: 460 },
    { kind: 'high', distance: 440 },
    { kind: 'low', distance: 480 },
    { kind: 'high', distance: 430 },
    { kind: 'high', distance: 420 },
    { kind: 'low', distance: 470 },
    { kind: 'low', distance: 440 },
    { kind: 'high', distance: 430 },
    { kind: 'low', distance: 450 }
];

export class RunnerPrototype extends MiniGame {
    private standing!: GameObjects.Rectangle;
    private ducking!: GameObjects.Rectangle;
    private obstacles: { x: number; kind: Kind; body: GameObjects.Rectangle }[] = [];
    private scroll = 0;
    private feet = GROUND; // koşucunun ayaklarının y konumu
    private vy = 0;
    private passed = 0;

    constructor() {
        super(
            'RunnerPrototype',
            'ENGELLİ KOŞU',
            'Kırmızı engelde zıpla (BOŞLUK ya da ↑),\nmavi engelde eğil (↓ basılı tut). 10 engel.'
        );
    }

    protected begin() {
        this.scroll = 0;
        this.feet = GROUND;
        this.vy = 0;
        this.passed = 0;
        this.progress(0, COURSE.length);

        this.track(this.add.rectangle(512, GROUND + 4, 1024, 8, BOX));

        let x = 0;
        this.obstacles = COURSE.map(({ kind, distance }) => {
            x += distance;
            const shape = KINDS[kind];
            const body = this.rect(
                0,
                (shape.top + shape.bottom) / 2,
                shape.width,
                shape.bottom - shape.top,
                shape.color
            );
            return { x, kind, body };
        });

        // Ayakta ve eğilmiş hâl için iki ayrı dikdörtgen; hangisi geçerliyse o görünür.
        this.standing = this.rect(PLAYER_X, 0, PLAYER_W, STAND_H, YELLOW).setDepth(5);
        this.ducking = this.rect(PLAYER_X, 0, PLAYER_W + 16, DUCK_H, YELLOW).setDepth(5);
        this.render(false);
    }

    private render(isDucking: boolean) {
        this.obstacles.forEach(o => {
            o.body.x = o.x - this.scroll;
        });
        this.standing.setVisible(!isDucking).y = this.feet - STAND_H / 2;
        this.ducking.setVisible(isDucking).y = this.feet - DUCK_H / 2;
    }

    protected onKey(key: string, event: KeyboardEvent) {
        const onGround = this.feet >= GROUND;
        if ((key === ' ' || key === 'ArrowUp') && !event.repeat && onGround) this.vy = JUMP;
    }

    protected tick() {
        if (!this.playing) return;
        const dt = this.dt;
        this.scroll += SPEED * dt;
        this.vy += GRAVITY * dt;
        this.feet = Math.min(GROUND, this.feet + this.vy * dt);
        const landed = this.feet >= GROUND && this.vy > 0;
        if (landed) this.vy = 0;

        const isDucking = this.feet >= GROUND && this.held.has('ArrowDown');
        const head = this.feet - (isDucking ? DUCK_H : STAND_H);

        const obstacle = this.obstacles[this.passed];
        const shape = KINDS[obstacle.kind];
        const x = obstacle.x - this.scroll;
        const overlapsX = Math.abs(x - PLAYER_X) < (shape.width + PLAYER_W) / 2;
        const overlapsY = head < shape.bottom && this.feet > shape.top;

        if (overlapsX && overlapsY) {
            this.miss(500);
            this.scroll = obstacle.x - PLAYER_X - RETRY_DISTANCE;
            this.feet = GROUND;
            this.vy = 0;
        } else if (x + shape.width / 2 < PLAYER_X - PLAYER_W / 2) {
            this.progress(++this.passed, COURSE.length);
            if (this.passed >= COURSE.length) return this.win();
        }
        this.render(isDucking);
    }
}
