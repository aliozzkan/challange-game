// PROTOTİP: Tuğla Kırma Mini Oyunu. Raketle topu sektir, 18 tuğladan herhangi 8'ini kır.
// "Hepsini kır" değil "8 tane kır": son tek tuğlayı tutturmaya çalışırken geçen şans payını önlemek için.
// Başarısız olmak yok: top düşerse kısa bir kilitten sonra raketin üstünden yeniden çıkar.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects, Math as PhaserMath } from 'phaser';
import { clamp, FIELD, overlaps, type Box } from '../arcade/geometry.ts';
import { BLUE, RED, WHITE, YELLOW } from '../picker/colors.ts';
import { MiniGame } from '../picker/MiniGame.ts';

const PADDLE_Y = 690;
const PADDLE_W = 130;
const PADDLE_H = 18;
const PADDLE_SPEED = 620;
const BALL_R = 9;
const BALL_SPEED = 540;
const BALL_START_ABOVE_PADDLE = 30;
// Top raketin üstünden, dik yukarıya göre bu kadar sağa eğik çıkar (1: en fazla eğim).
const BALL_START_AIM = 0.35;
const MAX_TILT_DEGREES = 60;
const BRICK_W = 140;
const BRICK_H = 30;
export const BRICKS_TO_BREAK = 8;
const BALL_LOST_Y = 745;
const BALL_LOST_LOCK_MS = 600;
const ORANGE = 0xffb74d;
const ROW_COLORS = [RED, ORANGE, BLUE];
const BRICK_COLS = 6;
const BRICK_STEP_X = (FIELD.right - FIELD.left) / BRICK_COLS;
const BRICK_STEP_Y = 42;
const BRICK_TOP = 210;
const FIELD_BOTTOM = 740;
const BORDER_ALPHA = 0.25;

type Ball = { x: number; y: number; vx: number; vy: number };
type Brick = { box: Box; body: GameObjects.Rectangle };

export class BreakoutPrototype extends MiniGame {
    private paddleX = 0;
    private ball: Ball = { x: 0, y: 0, vx: 0, vy: 0 };
    private bricks: Brick[] = [];
    private broken = 0;
    private paddleBody!: GameObjects.Rectangle;
    private ballBody!: GameObjects.Arc;

    protected begin() {
        this.broken = 0;
        this.paddleX = (FIELD.left + FIELD.right) / 2;
        this.progress(0, BRICKS_TO_BREAK);

        this.drawFieldBorder();

        this.bricks = [];
        for (let row = 0; row < ROW_COLORS.length; row++) {
            for (let col = 0; col < BRICK_COLS; col++) {
                const box = {
                    x: FIELD.left + BRICK_STEP_X / 2 + col * BRICK_STEP_X,
                    y: BRICK_TOP + row * BRICK_STEP_Y,
                    halfW: BRICK_W / 2,
                    halfH: BRICK_H / 2
                };
                this.bricks.push({ box, body: this.rect(box.x, box.y, BRICK_W, BRICK_H, ROW_COLORS[row]) });
            }
        }
        this.paddleBody = this.rect(this.paddleX, PADDLE_Y, PADDLE_W, PADDLE_H, YELLOW);
        this.ballBody = this.circle(0, 0, BALL_R, WHITE);
        this.resetBall();
        this.render();
    }

    private drawFieldBorder() {
        const x = (FIELD.left + FIELD.right) / 2;
        const y = (FIELD.top + FIELD_BOTTOM) / 2;
        const border = this.add.rectangle(x, y, FIELD.right - FIELD.left, FIELD_BOTTOM - FIELD.top);
        this.track(border.setStrokeStyle(2, WHITE, BORDER_ALPHA));
    }

    private render() {
        this.paddleBody.x = this.paddleX;
        this.ballBody.setPosition(this.ball.x, this.ball.y);
    }

    private resetBall() {
        this.ball.x = this.paddleX;
        this.ball.y = PADDLE_Y - BALL_START_ABOVE_PADDLE;
        this.aim(BALL_START_AIM);
    }

    // offset: -1 (tam sola) … 0 (dik yukarı) … 1 (tam sağa).
    private aim(offset: number) {
        const angle = offset * PhaserMath.DegToRad(MAX_TILT_DEGREES);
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
        this.progress(++this.broken, BRICKS_TO_BREAK);
        return this.broken >= BRICKS_TO_BREAK;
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
