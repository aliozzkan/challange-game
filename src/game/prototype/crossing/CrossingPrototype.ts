// PROTOTİP: Karşıya Geç Mini Oyunu. Ok tuşlarıyla kare kare ilerle, 5 şeritli yolu 3 kez geç.
// Başarısız olmak yok: araca çarpan kısa bir kilitten sonra yolun başına döner.
// Araçların düzeni ve hızı sabit (rastgele değil): aynı Etapta bütün Takımlar aynı trafiği görür.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { BOX, GREEN, MiniGame, YELLOW } from '../picker/MiniGame.ts';

const CELL = 70;
const COLS = 13; // oyuncunun durabileceği sütun sayısı
const START_ROW = 6; // 0: karşı kaldırım, 1–5: şeritler, 6: başlangıç kaldırımı
const GOAL = 3;

// Yukarıdan aşağıya şeritler. speed: piksel/saniye (eksi = sola), gap: iki araç arası, width: araç boyu.
const LANES = [
    { speed: 170, gap: 300, width: 90 },
    { speed: -230, gap: 380, width: 120 },
    { speed: 140, gap: 250, width: 80 },
    { speed: -300, gap: 460, width: 110 },
    { speed: 200, gap: 330, width: 90 }
];

const rowY = (row: number) => 200 + row * CELL;
const colX = (col: number) => 512 + (col - 6) * CELL;

type Car = { body: GameObjects.Rectangle; lane: number; offset: number; track: number };

export class CrossingPrototype extends MiniGame {
    private player!: GameObjects.Rectangle;
    private cars: Car[] = [];
    private row = START_ROW;
    private col = 6;
    private crossings = 0;
    private elapsed = 0; // oyun içi süre; kilitliyken trafik de durur

    constructor() {
        super(
            'CrossingPrototype',
            'KARŞIYA GEÇ',
            'Ok tuşlarıyla kare kare ilerle, araçlara çarpmadan\nkarşıya 3 kez geç. Çarparsan yolun başına dönersin.'
        );
    }

    protected begin() {
        this.row = START_ROW;
        this.col = 6;
        this.crossings = 0;
        this.elapsed = 0;
        this.progress(0, GOAL);

        this.track(this.add.rectangle(512, rowY(0), 1024, CELL, GREEN));
        this.track(this.add.rectangle(512, rowY(3), 1024, CELL * 5, 0x2a2f3c));
        this.track(this.add.rectangle(512, rowY(START_ROW), 1024, CELL, BOX));

        this.cars = [];
        LANES.forEach((lane, i) => {
            // Şerit, ekrandan biraz uzun bir halka gibi düşünülür; araçlar bir uçtan çıkıp diğerinden girer.
            const count = Math.ceil(1250 / lane.gap);
            for (let n = 0; n < count; n++) {
                const body = this.rect(0, rowY(i + 1), lane.width, 44, 0xe57373);
                this.cars.push({ body, lane: i, offset: n * lane.gap, track: count * lane.gap });
            }
        });

        this.player = this.rect(0, 0, 40, 40, YELLOW).setDepth(5);
        this.render();
    }

    private render() {
        this.cars.forEach(car => {
            const travelled = car.offset + LANES[car.lane].speed * this.elapsed;
            car.body.x = (((travelled % car.track) + car.track) % car.track) - 110;
        });
        this.player.setPosition(colX(this.col), rowY(this.row));
    }

    protected tick() {
        if (!this.playing) return;
        this.elapsed += this.dt;
        this.render();

        const lane = this.row - 1;
        if (lane < 0 || lane >= LANES.length) return; // kaldırımda güvende
        const reach = LANES[lane].width / 2 + 18;
        if (this.cars.some(car => car.lane === lane && Math.abs(car.body.x - this.player.x) < reach)) {
            this.miss(500);
            this.row = START_ROW;
            this.col = 6;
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
            this.progress(++this.crossings, GOAL);
            if (this.crossings >= GOAL) return this.win();
            this.row = START_ROW; // bir sonraki geçiş için başa dön, sütun aynı kalır
        }
        this.render();
    }
}
