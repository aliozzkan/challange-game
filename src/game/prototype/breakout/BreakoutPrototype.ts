// PROTOTİP: Tuğla Kırma Mini Oyunu. Raketle topu sektir, 18 tuğladan herhangi 8'ini kır.
// "Hepsini kır" değil "8 tane kır": son tek tuğlayı tutturmaya çalışırken geçen şans payını önlemek için.
// Başarısız olmak yok: top düşerse kısa bir kilitten sonra raketin üstünden yeniden çıkar.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { clamp, FIELD, overlaps, type Box } from '../arcade/geometry.ts';
import { MiniGame, YELLOW } from '../picker/MiniGame.ts';

const PADDLE_Y = 690;
const PADDLE_W = 130;
const PADDLE_H = 18;
const PADDLE_SPEED = 620;
const BALL_R = 9;
const BALL_SPEED = 540;
const BRICK_W = 140;
const BRICK_H = 30;
const GOAL = 8;
const BALL_LOST_Y = 745;
const BALL_LOST_LOCK_MS = 600;
const ROW_COLORS = [0xe57373, 0xffb74d, 0x64b5f6];

type Ball = { x: number; y: number; vx: number; vy: number };
type Brick = { box: Box; body: GameObjects.Rectangle };

export class BreakoutPrototype extends MiniGame {
    private paddleX = 0;
    private ball: Ball = { x: 0, y: 0, vx: 0, vy: 0 };
    private bricks: Brick[] = [];
    private broken = 0;
    private paddleBody!: GameObjects.Rectangle;
    private ballBody!: GameObjects.Arc;

    constructor() {
        super(
            'BreakoutPrototype',
            'TUĞLA KIRMA',
            '← → ile raketi kaydır, topu düşürme.\n8 tuğla kır. Top raketin kenarına çarparsa yana doğru gider.'
        );
    }

    protected begin() {
        this.broken = 0;
        this.paddleX = 512;
        this.progress(0, GOAL);

        this.drawFieldBorder();

        this.bricks = [];
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 6; col++) {
                const box = { x: 137 + col * 150, y: 210 + row * 42, halfW: BRICK_W / 2, halfH: BRICK_H / 2 };
                this.bricks.push({ box, body: this.rect(box.x, box.y, BRICK_W, BRICK_H, ROW_COLORS[row]) });
            }
        }
        this.paddleBody = this.rect(this.paddleX, PADDLE_Y, PADDLE_W, PADDLE_H, YELLOW);
        this.ballBody = this.circle(0, 0, BALL_R, 0xffffff);
        this.resetBall();
        this.render();
    }

    private drawFieldBorder() {
        this.track(this.add.rectangle(512, 445, FIELD.right - FIELD.left, 590).setStrokeStyle(2, 0xffffff, 0.25));
    }

    private render() {
        this.paddleBody.x = this.paddleX;
        this.ballBody.setPosition(this.ball.x, this.ball.y);
    }

    // Top raketin üstünden, hafif sağa eğik çıkar.
    private resetBall() {
        this.ball.x = this.paddleX;
        this.ball.y = PADDLE_Y - 30;
        this.aim(0.35);
    }

    // offset: -1 (tam sola) … 0 (dik yukarı) … 1 (tam sağa). En fazla 60 derece yatırır.
    private aim(offset: number) {
        const angle = offset * (Math.PI / 3);
        this.ball.vx = BALL_SPEED * Math.sin(angle);
        this.ball.vy = -BALL_SPEED * Math.cos(angle);
    }

    protected tick() {
        const dt = this.dt;
        const ball = this.ball;

        const half = PADDLE_W / 2;
        const paddleX = this.paddleX + this.horizontalInput() * PADDLE_SPEED * dt;
        this.paddleX = clamp(paddleX, FIELD.left + half, FIELD.right - half);

        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        this.bounceOffWalls();
        const ballBox = { x: ball.x, y: ball.y, halfW: BALL_R, halfH: BALL_R };

        // Raket: topun rakete çarptığı yer çıkış açısını belirler. Beceri burada.
        const paddleBox = { x: this.paddleX, y: PADDLE_Y, halfW: half, halfH: PADDLE_H / 2 };
        if (ball.vy > 0 && overlaps(ballBox, paddleBox)) {
            this.aim(clamp((ball.x - this.paddleX) / half, -1, 1));
        }

        if (ball.y > BALL_LOST_Y) {
            this.miss(BALL_LOST_LOCK_MS);
            this.resetBall();
        } else if (this.breakBrick(ballBox)) {
            return this.win();
        }
        this.render();
    }

    /**
     * Karede en fazla bir tuğla kırılır. Top hangi kenardan daha az içeri girdiyse o yönde seker.
     * @returns hedef sayıda tuğla kırıldı mı
     */
    private breakBrick(ballBox: Box): boolean {
        const brick = this.bricks.find(b => overlaps(ballBox, b.box));
        if (!brick) return false;

        const dx = ballBox.x - brick.box.x;
        const dy = ballBox.y - brick.box.y;
        const overlapX = brick.box.halfW + BALL_R - Math.abs(dx);
        const overlapY = brick.box.halfH + BALL_R - Math.abs(dy);
        if (overlapX < overlapY) this.ball.vx = Math.sign(dx || 1) * Math.abs(this.ball.vx);
        else this.ball.vy = Math.sign(dy || 1) * Math.abs(this.ball.vy);

        brick.body.destroy();
        this.bricks = this.bricks.filter(b => b !== brick);
        this.progress(++this.broken, GOAL);
        return this.broken >= GOAL;
    }

    private bounceOffWalls() {
        const ball = this.ball;
        if (ball.x < FIELD.left + BALL_R) {
            ball.x = FIELD.left + BALL_R;
            ball.vx = Math.abs(ball.vx);
        }
        if (ball.x > FIELD.right - BALL_R) {
            ball.x = FIELD.right - BALL_R;
            ball.vx = -Math.abs(ball.vx);
        }
        if (ball.y < FIELD.top + BALL_R) {
            ball.y = FIELD.top + BALL_R;
            ball.vy = Math.abs(ball.vy);
        }
    }
}
