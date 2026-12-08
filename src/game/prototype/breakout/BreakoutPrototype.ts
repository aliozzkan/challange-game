// PROTOTİP: Tuğla Kırma Mini Oyunu. Raketle topu sektir, 18 tuğladan herhangi 8'ini kır.
// "Hepsini kır" değil "8 tane kır": son tek tuğlayı tutturmaya çalışırken geçen şans payını önlemek için.
// Başarısız olmak yok: top düşerse kısa bir kilitten sonra raketin üstünden yeniden çıkar.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { MiniGame, YELLOW } from '../picker/MiniGame.ts';

const LEFT = 62;
const RIGHT = 962;
const TOP = 150;
const PADDLE_Y = 690;
const PADDLE_W = 130;
const PADDLE_SPEED = 620;
const BALL_R = 9;
const BALL_SPEED = 540;
const BRICK_W = 140;
const BRICK_H = 30;
const GOAL = 8;
const BALL_LOST_Y = 745;
const BALL_LOST_LOCK_MS = 600;
const ROW_COLORS = [0xe57373, 0xffb74d, 0x64b5f6];

export class BreakoutPrototype extends MiniGame {
    private paddle!: GameObjects.Rectangle;
    private ball!: GameObjects.Arc;
    private bricks: GameObjects.Rectangle[] = [];
    private vx = 0;
    private vy = 0;
    private broken = 0;

    constructor() {
        super(
            'BreakoutPrototype',
            'TUĞLA KIRMA',
            '← → ile raketi kaydır, topu düşürme.\n8 tuğla kır. Top raketin kenarına çarparsa yana doğru gider.'
        );
    }

    protected begin() {
        this.broken = 0;
        this.progress(0, GOAL);

        this.drawFieldBorder();

        this.bricks = [];
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 6; col++) {
                this.bricks.push(this.rect(137 + col * 150, 210 + row * 42, BRICK_W, BRICK_H, ROW_COLORS[row]));
            }
        }
        this.paddle = this.rect(512, PADDLE_Y, PADDLE_W, 18, YELLOW);
        this.ball = this.circle(0, 0, BALL_R, 0xffffff);
        this.resetBall();
    }

    private drawFieldBorder() {
        this.track(this.add.rectangle(512, 445, RIGHT - LEFT, 590).setStrokeStyle(2, 0xffffff, 0.25));
    }

    // Top raketin üstünden, hafif sağa eğik çıkar.
    private resetBall() {
        this.ball.setPosition(this.paddle.x, PADDLE_Y - 30);
        this.aim(0.35);
    }

    // offset: -1 (tam sola) … 0 (dik yukarı) … 1 (tam sağa). En fazla 60 derece yatırır.
    private aim(offset: number) {
        const angle = offset * (Math.PI / 3);
        this.vx = BALL_SPEED * Math.sin(angle);
        this.vy = -BALL_SPEED * Math.cos(angle);
    }

    protected tick() {
        const dt = this.dt;
        const ball = this.ball;

        const direction = (this.isHeld('ArrowRight') ? 1 : 0) - (this.isHeld('ArrowLeft') ? 1 : 0);
        const half = PADDLE_W / 2;
        this.paddle.x = Math.max(LEFT + half, Math.min(RIGHT - half, this.paddle.x + direction * PADDLE_SPEED * dt));

        ball.x += this.vx * dt;
        ball.y += this.vy * dt;

        this.bounceOffWalls();

        // Raket: topun rakete çarptığı yer çıkış açısını belirler. Beceri burada.
        const onPaddle = Math.abs(ball.y - PADDLE_Y) < 9 + BALL_R && Math.abs(ball.x - this.paddle.x) < half + BALL_R;
        if (this.vy > 0 && onPaddle) {
            this.aim(Math.max(-1, Math.min(1, (ball.x - this.paddle.x) / half)));
        }

        if (ball.y > BALL_LOST_Y) {
            this.miss(BALL_LOST_LOCK_MS);
            this.resetBall();
            return;
        }

        // Tuğlalar: karede en fazla bir tuğla kırılır. Top hangi kenardan daha az içeri girdiyse o yönde seker.
        const brick = this.bricks.find(
            b => Math.abs(ball.x - b.x) < BRICK_W / 2 + BALL_R && Math.abs(ball.y - b.y) < BRICK_H / 2 + BALL_R
        );
        if (!brick) return;

        const dx = ball.x - brick.x;
        const dy = ball.y - brick.y;
        const overlapX = BRICK_W / 2 + BALL_R - Math.abs(dx);
        const overlapY = BRICK_H / 2 + BALL_R - Math.abs(dy);
        if (overlapX < overlapY) this.vx = Math.sign(dx || 1) * Math.abs(this.vx);
        else this.vy = Math.sign(dy || 1) * Math.abs(this.vy);

        brick.destroy();
        this.bricks = this.bricks.filter(b => b !== brick);
        this.progress(++this.broken, GOAL);
        if (this.broken >= GOAL) this.win();
    }

    private bounceOffWalls() {
        const ball = this.ball;
        if (ball.x < LEFT + BALL_R) {
            ball.x = LEFT + BALL_R;
            this.vx = Math.abs(this.vx);
        }
        if (ball.x > RIGHT - BALL_R) {
            ball.x = RIGHT - BALL_R;
            this.vx = -Math.abs(this.vx);
        }
        if (ball.y < TOP + BALL_R) {
            ball.y = TOP + BALL_R;
            this.vy = Math.abs(this.vy);
        }
    }
}
