// El becerisi ve zamanlama oyunları (18–24). Boruları Çevir'in kuralları HandsRules'ta.

import { GameObjects, Input } from 'phaser';
import { WIDTH } from '../../screen.ts';
import { hex } from '../../ui/palette.ts';
import { pick, randomBelow } from '../../random.ts';
import { BOX, DONE, GREEN, PENDING, WHITE, YELLOW } from '../colors.ts';
import { GRID, PIPE_SIDES, PipesPuzzle } from './HandsRules.ts';
import { LOCK_MS, MiniGame, SLIP_SHAKE } from '../MiniGame.ts';
import { roundPart } from '../RoundGame.ts';
import { ORIGIN } from '../../ui/widgets.ts';

const MID_X = WIDTH / 2;

// 18. Tuşa Abanma: BOŞLUK'a art arda bas.
export const MASH_PRESSES = 40;
const MASH_Y = 400;
const MASH_TRACK = { w: 608, h: 68 } as const;
const MASH_BAR = { w: 600, h: 56 } as const;
const MASH_BAR_PER_PRESS = MASH_BAR.w / MASH_PRESSES;
const MASH_PROMPT = { y: 520, size: 32 } as const;

export class Mash extends MiniGame {
    private count = 0;
    private bar!: GameObjects.Rectangle;

    protected begin() {
        this.count = 0;
        this.progress(0, MASH_PRESSES);
        this.rect(MID_X, MASH_Y, MASH_TRACK.w, MASH_TRACK.h, BOX);
        const barLeft = MID_X - MASH_BAR.w / 2;
        this.bar = this.track(
            this.add.rectangle(barLeft, MASH_Y, 0, MASH_BAR.h, YELLOW).setOrigin(...ORIGIN.leftMiddle)
        );
        this.text(MID_X, MASH_PROMPT.y, 'BOŞLUK!  BOŞLUK!  BOŞLUK!', MASH_PROMPT.size);
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        this.count++;
        this.bar.setSize(this.count * MASH_BAR_PER_PRESS, MASH_BAR.h);
        this.progress(this.count, MASH_PRESSES);
        if (this.count >= MASH_PRESSES) this.win();
    }
}

// 19. Ok Dizisi: okları sırayla bas.
export const ARROW_COUNT = 20;
const ARROWS: Record<string, string> = { ArrowLeft: '←', ArrowUp: '↑', ArrowRight: '→', ArrowDown: '↓' };
const ARROW_GRID = { columns: 10, pitchX: 84, pitchY: 130, top: 330, size: 64 } as const;
const ARROW_LEFT = MID_X - ((ARROW_GRID.columns - 1) / 2) * ARROW_GRID.pitchX;

export class Arrows extends MiniGame {
    private sequence: string[] = [];
    private glyphs: GameObjects.Text[] = [];
    private position = 0;

    protected begin() {
        this.position = 0;
        this.progress(0, ARROW_COUNT);
        this.sequence = Array.from({ length: ARROW_COUNT }, () => pick(Object.keys(ARROWS), this.random));
        const { columns, pitchX, pitchY, top, size } = ARROW_GRID;
        this.glyphs = this.sequence.map((key, i) => {
            const x = ARROW_LEFT + (i % columns) * pitchX;
            const y = top + Math.floor(i / columns) * pitchY;
            return this.text(x, y, ARROWS[key], size, PENDING);
        });
        this.glyphs[0].setColor(hex(WHITE));
    }

    protected onKey(key: string) {
        if (!(key in ARROWS)) return;
        if (key !== this.sequence[this.position]) return this.miss(LOCK_MS.brief);
        this.glyphs[this.position].setColor(hex(DONE));
        this.position++;
        this.progress(this.position, ARROW_COUNT);
        if (this.position >= ARROW_COUNT) return this.win();
        this.glyphs[this.position].setColor(hex(WHITE));
    }
}

const SWEEP_MS = 800; // ibrenin bir uçtan öbür uca gitme süresi

// 1 → 0 → 1 → …: t her tam sayıda yön değiştirir.
const pingPong = (t: number) => Math.abs((t % 2) - 1);

// 20. Tam Zamanında: ibre yeşil bölgedeyken BOŞLUK.
export const TIMING_HITS = 5;
const TIMING_Y = 400;
const TIMING_TRACK = { w: 700, h: 60 } as const;
const TIMING_LEFT = MID_X - TIMING_TRACK.w / 2;
const ZONE = { w: 90, endMargin: 58 } as const;
const NEEDLE = { w: 8, h: 96 } as const;

export class Timing extends MiniGame {
    private hits = 0;
    private sweepStart = 0;
    private zone!: GameObjects.Rectangle;
    private needle!: GameObjects.Rectangle;

    protected begin() {
        this.hits = 0;
        this.sweepStart = this.time.now;
        this.rect(MID_X, TIMING_Y, TIMING_TRACK.w, TIMING_TRACK.h, BOX);
        this.zone = this.track(this.add.rectangle(0, TIMING_Y, ZONE.w, TIMING_TRACK.h, GREEN));
        this.needle = this.track(this.add.rectangle(TIMING_LEFT, TIMING_Y, NEEDLE.w, NEEDLE.h, WHITE));
        this.placeZone();
    }

    private placeZone() {
        const zoneRange = TIMING_TRACK.w - 2 * ZONE.endMargin;
        this.zone.x = TIMING_LEFT + ZONE.endMargin + randomBelow(zoneRange, this.random);
        this.progress(this.hits, TIMING_HITS);
    }

    protected animate() {
        const t = (this.time.now - this.sweepStart) / SWEEP_MS;
        this.needle.x = TIMING_LEFT + pingPong(t) * TIMING_TRACK.w;
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        if (Math.abs(this.needle.x - this.zone.x) > ZONE.w / 2) return this.miss(LOCK_MS.brief);
        if (++this.hits >= TIMING_HITS) this.win();
        else this.placeZone();
    }
}

// 21. Dar Yol: fareyi koridorun içinden, duvara değmeden sona götür.
const CORRIDOR_HALF_WIDTH = 24;
const CORNERS = [
    { x: 110, y: 260 },
    { x: 400, y: 260 },
    { x: 400, y: 580 },
    { x: 660, y: 580 },
    { x: 660, y: 300 },
    { x: 920, y: 300 }
];
const CHECKPOINTS = CORNERS.length - 1; // ilk köşe başlangıç
const FLIP_AXIS_Y = 420;
const MARK_RADIUS = 14;
const DOT_RADIUS = 8;
const REACH_RADIUS = 18;

export class NarrowPath extends MiniGame {
    private points: [number, number][] = [];
    private walls: { cx: number; cy: number; w: number; h: number }[] = [];
    private marks: GameObjects.Arc[] = [];
    private dot!: GameObjects.Arc;
    private reached = 0; // en son ulaşılan köşe; düşünce buraya dönülür
    private onPath = false;

    protected setup() {
        // worldX/worldY: farenin oyun dünyasındaki yeri. Maçta kamera küçüldüğü için ekrandaki yerinden farklıdır.
        this.input.on('pointermove', (pointer: Input.Pointer) => this.move(pointer.worldX, pointer.worldY));
    }

    protected begin() {
        const flip = randomBelow(2, this.random) === 1; // yolu yarı ihtimalle dikey çevir, ezberlenmesin
        this.points = CORNERS.map(({ x, y }) => [x, flip ? 2 * FLIP_AXIS_Y - y : y]);
        this.reached = 0;
        this.onPath = false;
        this.progress(0, CHECKPOINTS);
        this.buildCorridors();
        this.marks = this.points.map(([x, y]) => this.circle(x, y, MARK_RADIUS, PENDING));
        this.dot = this.circle(0, 0, DOT_RADIUS, WHITE).setVisible(false);
        this.paintMarks();
    }

    private buildCorridors() {
        this.walls = [];
        for (let i = 0; i < this.points.length - 1; i++) {
            const [ax, ay] = this.points[i];
            const [bx, by] = this.points[i + 1];
            const wall = {
                cx: (ax + bx) / 2,
                cy: (ay + by) / 2,
                w: Math.abs(bx - ax) + CORRIDOR_HALF_WIDTH * 2,
                h: Math.abs(by - ay) + CORRIDOR_HALF_WIDTH * 2
            };
            this.walls.push(wall);
            this.track(this.add.rectangle(wall.cx, wall.cy, wall.w, wall.h, BOX));
        }
    }

    private paintMarks() {
        this.marks.forEach((mark, i) =>
            mark.setFillStyle(i < this.reached ? GREEN : i === this.reached ? YELLOW : PENDING)
        );
    }

    private move(x: number, y: number) {
        if (!this.playing) return;
        const near = (i: number) => Math.hypot(x - this.points[i][0], y - this.points[i][1]) < REACH_RADIUS;

        if (!this.onPath) {
            if (!near(this.reached)) return; // yola yalnızca sarı noktadan girilir
            this.onPath = true;
            this.dot.setVisible(true);
        }
        this.dot.setPosition(x, y);

        const inside = this.walls.some(w => Math.abs(x - w.cx) <= w.w / 2 && Math.abs(y - w.cy) <= w.h / 2);
        if (!inside) {
            this.onPath = false;
            this.dot.setVisible(false);
            return this.slip(SLIP_SHAKE.medium);
        }
        if (near(this.reached + 1)) {
            this.reached++;
            this.progress(this.reached, CHECKPOINTS);
            if (this.reached >= CHECKPOINTS) return this.win();
            this.paintMarks();
        }
    }
}

// 24. Boruları Çevir: parçaları tıklayarak döndür, giriş ile çıkış birleşsin.
const TILE = 120;
const TILE_GAP = 8;
const PIPE = { width: 20, arm: (TILE - TILE_GAP) / 2, hubRadius: 10 } as const;
const PIPES_LEFT = MID_X - ((GRID - 1) / 2) * TILE;
const PIPES_TOP = 290;
const LAST_TILE_OFFSET = (GRID - 1) * TILE;
const END_MARK = { gap: 30, size: 36 } as const;
const PIPES_ROUNDS = 2;

/** Kalan, bütün bulmacalarda yolda yerine oturmamış parçaların toplamı; yanlış çevirmek Kalanı artırır ve yanlış sayılır. */
export class Pipes extends MiniGame {
    private puzzles: PipesPuzzle[] = [];
    private round = 0;
    private startMisplaced = 0;

    protected begin() {
        this.puzzles = Array.from({ length: PIPES_ROUNDS }, (_, r) => new PipesPuzzle(this.randomFor(roundPart(r))));
        this.round = 0;
        this.startMisplaced = this.misplaced();
        this.showProgress();
        this.showPuzzle();
    }

    private misplaced() {
        return this.puzzles.reduce((sum, puzzle) => sum + puzzle.misplaced, 0);
    }

    private showProgress() {
        this.progress(this.startMisplaced - this.misplaced(), this.startMisplaced);
    }

    private showPuzzle() {
        this.clear();
        const puzzle = this.puzzles[this.round];
        for (let i = 0; i < GRID * GRID; i++) {
            const x = PIPES_LEFT + (i % GRID) * TILE;
            const y = PIPES_TOP + Math.floor(i / GRID) * TILE;
            const tile = this.rect(x, y, TILE - TILE_GAP, TILE - TILE_GAP, BOX);
            const pipe = this.track(this.add.graphics()).setPosition(x, y);
            const draw = () => {
                pipe.clear().lineStyle(PIPE.width, YELLOW);
                PIPE_SIDES.forEach(([side, dx, dy]) => {
                    if (puzzle.maskAt(i) & side) pipe.lineBetween(0, 0, dx * PIPE.arm, dy * PIPE.arm);
                });
                pipe.fillStyle(YELLOW).fillCircle(0, 0, PIPE.hubRadius);
            };
            draw();
            this.click(tile, () => {
                const before = puzzle.misplaced;
                puzzle.rotate(i);
                draw();
                if (puzzle.misplaced > before) this.slip();
                this.showProgress();
                if (puzzle.isSolved) this.puzzleSolved();
            });
        }
        const markOffset = TILE / 2 + END_MARK.gap;
        this.text(PIPES_LEFT - markOffset, PIPES_TOP, '▶', END_MARK.size, DONE);
        const exitX = PIPES_LEFT + LAST_TILE_OFFSET + markOffset;
        this.text(exitX, PIPES_TOP + LAST_TILE_OFFSET, '▶', END_MARK.size, DONE);
    }

    private puzzleSolved() {
        this.round++;
        if (this.round >= PIPES_ROUNDS) this.win();
        else this.showPuzzle();
    }
}
