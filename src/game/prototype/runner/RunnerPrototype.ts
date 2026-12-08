// PROTOTİP: Engelli Koşu Mini Oyunu. Koşucu kendiliğinden koşar; alçak engelin üstünden zıpla, yüksek engelin altından eğil. 10 engel.
// Başarısız olmak yok: engele çarpan kısa bir kilitten sonra o engelin biraz gerisinden devam eder.
// Engellerin sırası ve aralığı sabit (rastgele değil): aynı Etapta bütün Takımlar aynı parkuru koşar.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { WIDTH } from '../../display.ts';
import { overlaps, passedObstacle, retryScroll } from '../arcade/geometry.ts';
import { BLUE, BOX, RED, YELLOW } from '../picker/colors.ts';
import { LOCK_MS, MiniGame } from '../picker/MiniGame.ts';

const GROUND = 600;
const GROUND_LINE_H = 8;
const PLAYER_X = 220;
const PLAYER_W = 40;
const STAND_H = 80;
const DUCK_H = 38;
const DUCK_W = 56;
const PLAYER_DEPTH = 5;
const SPEED = 430; // parkurun kayma hızı, piksel/saniye
const GRAVITY = 2400;
const JUMP = -780; // zıplayınca verilen yukarı hız (yaklaşık 125 piksel yükselir)
const RETRY_DISTANCE = 320;
const LOW_HEIGHT = 56;
// Yüksek engelin üst ve alt kenarının yerden yüksekliği.
const HIGH_TOP = 180;
const HIGH_BOTTOM = 52;

// low: yerde durur, üstünden zıplanır. high: yukarıdan sarkar, altından eğilerek geçilir (zıplayarak aşılamaz).
const KINDS = {
    low: { width: 36, top: GROUND - LOW_HEIGHT, bottom: GROUND, color: RED },
    high: { width: 60, top: GROUND - HIGH_TOP, bottom: GROUND - HIGH_BOTTOM, color: BLUE }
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
export const OBSTACLES_TO_PASS = COURSE.length;

export class RunnerPrototype extends MiniGame {
    private standing!: GameObjects.Rectangle;
    private ducking!: GameObjects.Rectangle;
    private obstacles: { x: number; kind: Kind; body: GameObjects.Rectangle }[] = [];
    private scroll = 0;
    private feet = GROUND; // koşucunun ayaklarının y konumu
    private vy = 0;
    private isDucking = false;
    private passed = 0;

    protected begin() {
        this.scroll = 0;
        this.feet = GROUND;
        this.vy = 0;
        this.isDucking = false;
        this.passed = 0;
        this.progress(0, OBSTACLES_TO_PASS);

        this.track(this.add.rectangle(WIDTH / 2, GROUND + GROUND_LINE_H / 2, WIDTH, GROUND_LINE_H, BOX));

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
        this.standing = this.rect(PLAYER_X, 0, PLAYER_W, STAND_H, YELLOW).setDepth(PLAYER_DEPTH);
        this.ducking = this.rect(PLAYER_X, 0, DUCK_W, DUCK_H, YELLOW).setDepth(PLAYER_DEPTH);
        this.render();
    }

    private render() {
        this.obstacles.forEach(o => {
            o.body.x = o.x - this.scroll;
        });
        this.standing.setVisible(!this.isDucking).y = this.feet - STAND_H / 2;
        this.ducking.setVisible(this.isDucking).y = this.feet - DUCK_H / 2;
    }

    protected onKey(key: string, event: KeyboardEvent) {
        const onGround = this.feet >= GROUND;
        if ((key === ' ' || key === 'ArrowUp') && !event.repeat && onGround) this.vy = JUMP;
    }

    protected tick() {
        const dt = this.dt;
        this.scroll += SPEED * dt;
        this.vy += GRAVITY * dt;
        this.feet = Math.min(GROUND, this.feet + this.vy * dt);
        const landed = this.feet >= GROUND && this.vy > 0;
        if (landed) this.vy = 0;

        this.isDucking = this.feet >= GROUND && this.isHeld('ArrowDown');
        // Eğilince yalnızca boy kısalır; çarpışmada genişlik ayakta durana göre (çizim biraz daha geniş).
        const height = this.isDucking ? DUCK_H : STAND_H;
        const player = { x: PLAYER_X, y: this.feet - height / 2, halfW: PLAYER_W / 2, halfH: height / 2 };

        const obstacle = this.obstacles[this.passed];
        const shape = KINDS[obstacle.kind];
        const obstacleBox = {
            x: obstacle.x - this.scroll,
            y: (shape.top + shape.bottom) / 2,
            halfW: shape.width / 2,
            halfH: (shape.bottom - shape.top) / 2
        };

        if (overlaps(player, obstacleBox)) {
            this.miss(LOCK_MS.medium);
            this.scroll = retryScroll(obstacle.x, PLAYER_X, RETRY_DISTANCE);
            this.feet = GROUND;
            this.vy = 0;
        } else if (passedObstacle(obstacleBox, player)) {
            this.progress(++this.passed, OBSTACLES_TO_PASS);
            if (this.passed >= OBSTACLES_TO_PASS) return this.win();
        }
        this.render();
    }
}
