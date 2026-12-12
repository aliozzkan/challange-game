// Tek ya da iki tuşla oynanan zamanlama oyunları (25–30).
// Hepsi "yanınca biter" türünden esinlendi; burada yanmak yok, yanlış yalnızca zaman kaybettirir.
// Kurallar OneTapRules'ta; bu dosya çizer ve girdiyi iletir.

import { GameObjects } from 'phaser';
import { WIDTH } from '../../screen.ts';
import { pick, randomBelow, shuffle } from '../../random.ts';
import { BOX, GREEN, PAINTS, WHITE, YELLOW } from '../colors.ts';
import { MS_PER_SECOND } from '../../time.ts';
import { LOCK_MS, MiniGame } from '../MiniGame.ts';
import { RoundGame } from '../RoundGame.ts';
import {
    hitsPin,
    isOnTarget,
    landingAngle,
    nextSpan,
    reachesPlatform,
    ROWS_SHOWN,
    sliceAt,
    stackBlock,
    startingPins,
    TAU,
    Tree,
    type Block,
    type BridgeSpan,
    type Side
} from './OneTapRules.ts';

const MID_X = WIDTH / 2;

// 25. İğne Sapla: dönen daireye, diğer iğnelere çarpmadan iğne sapla.
export const PIN_TOTAL = 8;
const DISK = { x: MID_X, y: 350, r: 60, countSize: 44 } as const;
const PIN = { length: 100, stroke: 4, headRadius: 9 } as const;
const WAITING_PIN = { top: 600, bottom: 680 } as const;
// Dönüş hızı radyan/saniye; her reverseEvery iğnede yön değişir ve speedup katı hızlanır.
const PIN_SPIN = { start: 1.5, reverseEvery: 3, speedup: 1.15 } as const;

export class Pins extends MiniGame {
    private pins: number[] = []; // saplı iğnelerin daireye göre açıları
    private placed = 0;
    private rotation = 0;
    private spin: number = PIN_SPIN.start; // eksi ise ters yön
    private art!: GameObjects.Graphics;
    private left!: GameObjects.Text;

    protected begin() {
        this.placed = 0;
        this.rotation = 0;
        this.spin = PIN_SPIN.start;
        this.pins = startingPins(this.random);
        this.art = this.track(this.add.graphics());
        this.left = this.text(DISK.x, DISK.y, String(PIN_TOTAL), DISK.countSize).setDepth(1);
        this.progress(0, PIN_TOTAL);
    }

    protected animate() {
        this.rotation += this.spin * this.dt;
        this.draw();
    }

    private draw() {
        const g = this.art.clear();
        g.lineStyle(PIN.stroke, WHITE).fillStyle(WHITE);
        this.pins.forEach(pin => {
            const a = pin + this.rotation;
            const tipX = DISK.x + Math.cos(a) * (DISK.r + PIN.length);
            const tipY = DISK.y + Math.sin(a) * (DISK.r + PIN.length);
            g.lineBetween(DISK.x + Math.cos(a) * DISK.r, DISK.y + Math.sin(a) * DISK.r, tipX, tipY);
            g.fillCircle(tipX, tipY, PIN.headRadius);
        });
        g.fillStyle(BOX).fillCircle(DISK.x, DISK.y, DISK.r);
        this.drawWaitingPin(g);
    }

    private drawWaitingPin(g: GameObjects.Graphics) {
        g.lineStyle(PIN.stroke, YELLOW).fillStyle(YELLOW);
        g.lineBetween(DISK.x, WAITING_PIN.top, DISK.x, WAITING_PIN.bottom);
        g.fillCircle(DISK.x, WAITING_PIN.bottom, PIN.headRadius);
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        const angle = landingAngle(this.rotation);
        if (hitsPin(this.pins, angle)) return this.miss(LOCK_MS.short);

        this.pins.push(angle);
        this.placed++;
        this.progress(this.placed, PIN_TOTAL);
        this.left.setText(String(PIN_TOTAL - this.placed));
        if (this.placed >= PIN_TOTAL) return this.win();
        if (this.placed % PIN_SPIN.reverseEvery === 0) this.spin = -this.spin * PIN_SPIN.speedup;
    }
}

// 26. Kilit Noktası: dönen çizgi noktanın üstündeyken bas; her isabette yön değişir.
const LOCK = { x: MID_X, y: 410, r: 170, ringWidth: 34, dotRadius: 15, countSize: 72 } as const;
const LOCK_MARKER = { w: 54, h: 8 } as const;
// Dönüş hızı radyan/saniye; her isabette speedup kadar artar.
const LOCK_SPIN = { start: 2.4, speedup: 0.15 } as const;
// Yeni nokta çizginin gideceği yönde, en az min, en çok min + range radyan ileride çıkar.
const TARGET_AHEAD = { min: 1.3, range: 2.4 } as const;
export const LOCK_HITS = 6;

export class LockDot extends MiniGame {
    private hits = 0;
    private angle = 0;
    private target = 0;
    private spin: number = LOCK_SPIN.start;
    private marker!: GameObjects.Rectangle;
    private dot!: GameObjects.Arc;
    private left!: GameObjects.Text;

    protected begin() {
        this.hits = 0;
        this.angle = -Math.PI / 2;
        this.spin = LOCK_SPIN.start;
        this.track(this.add.graphics()).lineStyle(LOCK.ringWidth, BOX).strokeCircle(LOCK.x, LOCK.y, LOCK.r);
        this.dot = this.circle(0, 0, LOCK.dotRadius, YELLOW);
        this.marker = this.track(this.add.rectangle(0, 0, LOCK_MARKER.w, LOCK_MARKER.h, WHITE));
        this.left = this.text(LOCK.x, LOCK.y, String(LOCK_HITS), LOCK.countSize);
        this.placeTarget();
    }

    private placeTarget() {
        this.target = this.angle + Math.sign(this.spin) * (TARGET_AHEAD.min + this.random() * TARGET_AHEAD.range);
        this.dot.setPosition(LOCK.x + Math.cos(this.target) * LOCK.r, LOCK.y + Math.sin(this.target) * LOCK.r);
        this.progress(this.hits, LOCK_HITS);
        this.left.setText(String(LOCK_HITS - this.hits));
    }

    protected animate() {
        this.angle += this.spin * this.dt;
        this.marker.setPosition(LOCK.x + Math.cos(this.angle) * LOCK.r, LOCK.y + Math.sin(this.angle) * LOCK.r);
        this.marker.rotation = this.angle;
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        if (!isOnTarget(this.angle, this.target)) return this.miss(LOCK_MS.brief);
        if (++this.hits >= LOCK_HITS) return this.win();
        this.spin = -Math.sign(this.spin) * (Math.abs(this.spin) + LOCK_SPIN.speedup);
        this.placeTarget();
    }
}

// 27. Kule: kayan bloğu alttakinin üstüne bırak; taşan kısım kesilir.
export const TOWER_BLOCKS = 8;
const BLOCK_HEIGHT = 44;
const BLOCK_GAP = 4;
const BLOCK_DRAWN_HEIGHT = BLOCK_HEIGHT - BLOCK_GAP;
const TOWER_BASE_Y = 690;
const FIRST_BLOCK: Block = { x: MID_X, w: 280 };
// Kayan blok ekranın iki yanında bu kadar boşluk bırakarak gidip gelir.
const MOVER_MARGIN = 150;
const MOVER_SPEED = { start: 420, perBlock: 35 } as const;

export class Tower extends MiniGame {
    private top: Block = FIRST_BLOCK; // en üstteki yerleşmiş blok
    private count = 0;
    private direction = 1;
    private mover!: GameObjects.Rectangle;

    protected begin() {
        this.count = 0;
        this.top = FIRST_BLOCK;
        this.rect(this.top.x, TOWER_BASE_Y, this.top.w, BLOCK_DRAWN_HEIGHT, BOX);
        this.spawn();
    }

    private spawn() {
        this.progress(this.count, TOWER_BLOCKS);
        this.direction = randomBelow(2, this.random) === 0 ? 1 : -1;
        // Gideceği yönün tersindeki kenardan başlar.
        const x = this.direction === 1 ? MOVER_MARGIN : WIDTH - MOVER_MARGIN;
        const y = TOWER_BASE_Y - (this.count + 1) * BLOCK_HEIGHT;
        this.mover = this.rect(x, y, this.top.w, BLOCK_DRAWN_HEIGHT, YELLOW);
    }

    protected tick() {
        const speed = MOVER_SPEED.start + this.count * MOVER_SPEED.perBlock;
        this.mover.x += this.direction * speed * this.dt;
        if (this.mover.x > WIDTH - MOVER_MARGIN) this.direction = -1;
        if (this.mover.x < MOVER_MARGIN) this.direction = 1;
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        const placed = stackBlock(this.top, this.mover.x);
        if (!placed) return this.miss(LOCK_MS.short);

        this.mover.destroy();
        this.rect(placed.x, this.mover.y, placed.w, BLOCK_DRAWN_HEIGHT, GREEN);
        this.top = placed;
        if (++this.count >= TOWER_BLOCKS) return this.win();
        this.spawn();
    }
}

// 28. Köprü Kur: BOŞLUK'u basılı tutarak çubuğu uzat, bırakınca köprü olur.
export const BRIDGE_PLATFORMS = 5;
const GROUND = 540; // platformların üst kenarı
const EDGE = 260; // üstünde durulan platformun sağ kenarı; çubuk buradan çıkar
const GROW_SPEED = 430; // çubuğun uzama hızı (piksel/saniye)
const MAX_STICK = 560;
const STICK_WIDTH = 6;
const PLATFORM_HEIGHT = 180;
const START_PLATFORM_WIDTH = 140;
const BUILDER = { w: 24, h: 40, edgeGap: 14 } as const;
const NEXT_ROUND_DELAY_MS = 250;

export class Bridge extends RoundGame {
    protected readonly rounds = BRIDGE_PLATFORMS;
    private span!: BridgeSpan;
    private growing = false;
    private growStart = 0;
    private stickLength = 0;
    private stickLaid = false;
    private busy = false; // sonuç gösterilirken tuş dinlenmez
    private stick!: GameObjects.Graphics;

    protected showRound(round: number) {
        this.growing = this.stickLaid = this.busy = false;
        this.stickLength = 0;
        this.span = nextSpan(round, this.random);

        const platform = (left: number, w: number) =>
            this.track(this.add.rectangle(left, GROUND, w, PLATFORM_HEIGHT, BOX).setOrigin(0, 0));
        platform(EDGE - START_PLATFORM_WIDTH, START_PLATFORM_WIDTH);
        platform(EDGE + this.span.gap, this.span.platformWidth);
        this.drawBuilder();
        this.stick = this.track(this.add.graphics());
    }

    private drawBuilder() {
        const x = EDGE - BUILDER.edgeGap - BUILDER.w / 2;
        this.rect(x, GROUND - BUILDER.h / 2, BUILDER.w, BUILDER.h, YELLOW);
    }

    protected animate() {
        if (this.growing) {
            const grownMs = this.time.now - this.growStart;
            this.stickLength = Math.min(MAX_STICK, (grownMs / MS_PER_SECOND) * GROW_SPEED);
        }
        const g = this.stick.clear().lineStyle(STICK_WIDTH, WHITE);
        if (this.stickLaid) g.lineBetween(EDGE, GROUND, EDGE + this.stickLength, GROUND);
        else g.lineBetween(EDGE, GROUND, EDGE, GROUND - this.stickLength);
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat || this.busy || this.growing) return;
        this.growing = true;
        this.growStart = this.time.now;
    }

    protected onKeyUp(key: string) {
        if (key === ' ') this.release();
    }

    private release() {
        if (!this.growing) return;
        this.growing = false;
        this.stickLaid = true;
        this.busy = true;

        if (!reachesPlatform(this.span, this.stickLength)) {
            // Kilit bitince çubuğu kaldır, aynı boşluk yeniden denensin.
            this.miss(LOCK_MS.medium, () => {
                this.stickLength = 0;
                this.stickLaid = false;
                this.busy = false;
            });
            return;
        }
        this.time.delayedCall(NEXT_ROUND_DELAY_MS, () => {
            // Bu sırada Etap elden gittiyse ayrılmakta olan sahneye çizme.
            if (this.playing) this.roundWon();
        });
    }
}

// 29. Oduncu: ağacı soldan ya da sağdan kes; dalın altında kalma.
export const CHOPS = 30;
const TREE_X = MID_X;
const TREE_BOTTOM = 630; // en alttaki katın ortası; oduncu bu hizada durur
const ROW_HEIGHT = 60;
const TRUNK = { w: 90, rowGap: 4, color: 0x8d6e63 } as const;
const BRANCH = { w: 140, h: 24 } as const;
// Oduncu ağacın ortasından offsetX kadar yanda durur; ayakları en alttaki katın ortasından feet kadar aşağıda.
const JACK = { offsetX: 115, w: 56, feet: 30 } as const;

export class Lumberjack extends MiniGame {
    private tree!: Tree;
    private side: Side = 'L';
    private chops = 0;
    private art!: GameObjects.Graphics;
    private jack!: GameObjects.Image;

    protected begin() {
        this.chops = 0;
        this.side = 'L';
        this.tree = new Tree(this.random);
        this.art = this.track(this.add.graphics());
        this.jack = this.guise(0, 0, JACK.w);
        this.jack.y = TREE_BOTTOM + JACK.feet - this.jack.displayHeight / 2;
        this.progress(0, CHOPS);
        this.draw();
    }

    private draw() {
        const g = this.art.clear();
        for (let i = 0; i < ROWS_SHOWN; i++) {
            const y = TREE_BOTTOM - i * ROW_HEIGHT;
            const trunkTop = y - ROW_HEIGHT / 2 + TRUNK.rowGap / 2;
            g.fillStyle(TRUNK.color).fillRect(TREE_X - TRUNK.w / 2, trunkTop, TRUNK.w, ROW_HEIGHT - TRUNK.rowGap);
            const branch = this.tree.branchAt(i);
            if (!branch) continue;
            const branchLeft = branch === 'L' ? TREE_X - TRUNK.w / 2 - BRANCH.w : TREE_X + TRUNK.w / 2;
            g.fillStyle(GREEN).fillRect(branchLeft, y - BRANCH.h / 2, BRANCH.w, BRANCH.h);
        }
        // Kılık sağa, ağaca bakar; ağacın sağındayken aynalanır.
        const left = this.side === 'L';
        this.jack.setX(left ? TREE_X - JACK.offsetX : TREE_X + JACK.offsetX).setFlipX(!left);
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if ((key !== 'ArrowLeft' && key !== 'ArrowRight') || event.repeat) return;
        const side: Side = key === 'ArrowLeft' ? 'L' : 'R';
        if (this.tree.isBlocked(side)) return this.miss(LOCK_MS.short);

        this.side = side;
        this.tree.chop();
        this.progress(++this.chops, CHOPS);
        if (this.chops >= CHOPS) return this.win();
        this.draw();
    }
}

// 30. Renk Kapısı: topu zıplat, dönen halkanın yalnızca kendi rengindeki diliminden geç.
const GATE_COLORS = Object.values(PAINTS);
export const COLOR_GATE_RINGS = 4;
const GATE = { x: MID_X, y: 410, r: 95, thick: 22 } as const;
const GATE_SPIN = { start: 1.7, perRound: 0.35 } as const; // radyan/saniye
const GATE_LINE = { w: 260, h: 4 } as const;
const GRAZE = 3; // top halkaya bu kadar değebilir
const FLOOR = 690; // topun durduğu zemin
const EXIT = 230; // top bu çizginin üstüne çıkınca halka geçilmiş sayılır
const GRAVITY = 1100; // piksel/saniye²
const JUMP = 380; // her basışta topa verilen yukarı hız (piksel/saniye)
const BALL = 12;

export class ColorGate extends RoundGame {
    protected readonly rounds = COLOR_GATE_RINGS;
    private order: number[] = []; // halkadaki dilimlerin renkleri, sırayla
    private ballColor = 0;
    private rotation = 0;
    private spin = 0;
    private y = FLOOR;
    private speed = 0; // topun dikey hızı; eksi ise yukarı
    private ring!: GameObjects.Graphics;
    private ball!: GameObjects.Arc;

    protected showRound(round: number) {
        this.order = shuffle(GATE_COLORS, this.random);
        this.ballColor = pick(GATE_COLORS, this.random);
        this.rotation = this.random() * TAU;
        // Her halka daha hızlı, bir öncekinin ters yönüne döner.
        this.spin = (GATE_SPIN.start + round * GATE_SPIN.perRound) * (round % 2 === 0 ? 1 : -1);
        this.y = FLOOR;
        this.speed = 0;

        this.track(this.add.rectangle(GATE.x, EXIT, GATE_LINE.w, GATE_LINE.h, GREEN));
        this.track(this.add.rectangle(GATE.x, FLOOR + BALL + GATE_LINE.h / 2, GATE_LINE.w, GATE_LINE.h, BOX));
        // Renk başına eşit bir yay. Halka döndürülürken yalnızca nesnenin rotation değeri değişir, yeniden çizilmez.
        this.ring = this.track(this.add.graphics()).setPosition(GATE.x, GATE.y);
        const slice = TAU / this.order.length;
        this.order.forEach((color, i) => {
            this.ring.lineStyle(GATE.thick, color).beginPath();
            this.ring.arc(0, 0, GATE.r, i * slice, (i + 1) * slice);
            this.ring.strokePath();
        });
        this.ball = this.circle(GATE.x, FLOOR, BALL, this.ballColor).setDepth(1);
    }

    // Yanlıştan sonraki kilitte de halka döner ve top zemine düşer.
    protected animate() {
        const dt = this.dt;
        this.rotation += this.spin * dt;
        this.ring.rotation = this.rotation;

        this.speed += GRAVITY * dt;
        this.y = Math.min(FLOOR, this.y + this.speed * dt);
        if (this.y === FLOOR) this.speed = 0;
        this.ball.y = this.y;
    }

    protected tick() {
        if (this.y < EXIT) return this.roundWon();
        // Top dikey gittiği için halkayı yalnızca en altta (90°) ve en üstte (-90°) keser.
        const reach = GATE.thick / 2 + BALL - GRAZE;
        const crossings: [number, number][] = [
            [GATE.y + GATE.r, Math.PI / 2],
            [GATE.y - GATE.r, -Math.PI / 2]
        ];
        for (const [crossY, angle] of crossings) {
            if (Math.abs(this.y - crossY) < reach && sliceAt(this.order, this.rotation, angle) !== this.ballColor) {
                this.y = FLOOR; // yanlış renk: top zemine geri düşer
                this.speed = 0;
                return this.miss(LOCK_MS.short);
            }
        }
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (key === ' ' && !event.repeat) this.speed = -JUMP;
    }
}
