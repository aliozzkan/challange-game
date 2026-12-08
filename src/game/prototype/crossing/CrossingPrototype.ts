// PROTOTİP: Karşıya Geç Mini Oyunu. Ok tuşlarıyla kare kare ilerle, 5 şeritli yolu 3 kez geç.
// Başarısız olmak yok: araca çarpan kısa bir kilitten sonra yolun başına döner.
// Trafik CrossingRules'ta; oyuncunun yürümesi ve çarpışma burada.

import { GameObjects } from 'phaser';
import { WIDTH } from '../../display.ts';
import { overlaps, type Box } from '../arcade/geometry.ts';
import { BOX, GREEN, RED, YELLOW } from '../picker/colors.ts';
import { LOCK_MS, MiniGame } from '../picker/MiniGame.ts';
import { carX, LANES, trafficSlots, type CarSlot } from './CrossingRules.ts';

const CELL = 70;
const COLS = 13; // oyuncunun durabileceği sütun sayısı
const START_COL = (COLS - 1) / 2;
// 0: karşı kaldırım, 1…LANES.length: şeritler, sonuncusu başlangıç kaldırımı.
const START_ROW = LANES.length + 1;
const FIRST_ROW_Y = 200;
export const CROSSINGS_TO_WIN = 3;
const CAR_H = 44;
const PLAYER_SIZE = 40;
// Çarpışmada oyuncu karesinin yarı boyu: çizilen kareden her yanda 2 piksel dar, araca sıyırmak çarpma sayılmaz.
const PLAYER_HIT_HALF = 18;
const PLAYER_DEPTH = 5;
const ROAD = 0x2a2f3c;

const rowY = (row: number) => FIRST_ROW_Y + row * CELL;
const colX = (col: number) => WIDTH / 2 + (col - START_COL) * CELL;

type Car = CarSlot & { body: GameObjects.Rectangle };

export class CrossingPrototype extends MiniGame {
    private player!: GameObjects.Rectangle;
    private cars: Car[] = [];
    private row = START_ROW;
    private col = START_COL;
    private crossings = 0;
    private elapsed = 0; // oyun içi süre; kilitliyken trafik de durur

    protected begin() {
        this.row = START_ROW;
        this.col = START_COL;
        this.crossings = 0;
        this.elapsed = 0;
        this.progress(0, CROSSINGS_TO_WIN);

        this.track(this.add.rectangle(WIDTH / 2, rowY(0), WIDTH, CELL, GREEN));
        this.track(this.add.rectangle(WIDTH / 2, rowY(START_ROW / 2), WIDTH, CELL * LANES.length, ROAD));
        this.track(this.add.rectangle(WIDTH / 2, rowY(START_ROW), WIDTH, CELL, BOX));

        this.cars = trafficSlots().map(slot => ({
            ...slot,
            body: this.rect(0, rowY(slot.lane + 1), LANES[slot.lane].width, CAR_H, RED)
        }));

        this.player = this.rect(0, 0, PLAYER_SIZE, PLAYER_SIZE, YELLOW).setDepth(PLAYER_DEPTH);
        this.render();
    }

    private render() {
        this.cars.forEach(car => {
            car.body.x = this.carBox(car).x;
        });
        this.player.setPosition(colX(this.col), rowY(this.row));
    }

    private carBox(car: Car): Box {
        return {
            x: carX(car, this.elapsed),
            y: rowY(car.lane + 1),
            halfW: LANES[car.lane].width / 2,
            halfH: CAR_H / 2
        };
    }

    protected tick() {
        this.elapsed += this.dt;
        this.render();

        const player = { x: colX(this.col), y: rowY(this.row), halfW: PLAYER_HIT_HALF, halfH: PLAYER_HIT_HALF };
        if (this.cars.some(car => overlaps(this.carBox(car), player))) {
            this.miss(LOCK_MS.medium);
            this.row = START_ROW;
            this.col = START_COL;
            this.render();
        }
    }

    protected onKey(key: string) {
        if (key === 'ArrowUp') this.row--;
        else if (key === 'ArrowDown') this.row = Math.min(START_ROW, this.row + 1);
        else if (key === 'ArrowLeft') this.col = Math.max(0, this.col - 1);
        else if (key === 'ArrowRight') this.col = Math.min(COLS - 1, this.col + 1);
        else return;

        if (this.row === 0) {
            this.progress(++this.crossings, CROSSINGS_TO_WIN);
            if (this.crossings >= CROSSINGS_TO_WIN) return this.win();
            this.row = START_ROW; // bir sonraki geçiş için başa dön, sütun aynı kalır
        }
        this.render();
    }
}
