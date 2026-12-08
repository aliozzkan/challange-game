// PROTOTİP: Kanat Çırp Mini Oyunu. Tek tuşla havada kal, 5 kapının boşluğundan geç.
// Başarısız olmak yok: kapıya ya da yere çarpan kısa bir kilitten sonra o kapının biraz gerisinden devam eder.
// Kapıların yeri sabit (rastgele değil): aynı Etapta bütün Takımlar aynı parkuru uçar.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { FIELD, overlaps, passedObstacle, retryScroll, type Box } from '../arcade/geometry.ts';
import { BOX, GREEN, LOCK_MS, MiniGame, YELLOW } from '../picker/MiniGame.ts';

const BOTTOM = 720;
const BIRD_X = 250;
const BIRD_R = 14;
const SPEED = 230; // parkurun kayma hızı, piksel/saniye
const GRAVITY = 1500;
const FLAP = -450; // kanat çırpınca verilen yukarı hız
const GATE_W = 70;
const GAP = 190; // kapıdaki boşluğun yüksekliği
const FIRST_GATE = 720;
const SPACING = 380;
const RETRY_DISTANCE = 300; // çarpınca kapının ne kadar gerisine dönülür
const GAP_CENTERS = [430, 320, 520, 360, 540];

// x: kapının parkurdaki konumu; ekrandaki konumu x - scroll.
type Gate = { x: number; gapCenter: number; top: GameObjects.Rectangle; bottom: GameObjects.Rectangle };

/** Kapının boşluğun üstündeki ve altındaki boruları, kapı ekranda x'teyken. */
function pipes(x: number, gapCenter: number): [Box, Box] {
    const pipe = (top: number, bottom: number) => ({
        x,
        y: (top + bottom) / 2,
        halfW: GATE_W / 2,
        halfH: (bottom - top) / 2
    });
    return [pipe(FIELD.top, gapCenter - GAP / 2), pipe(gapCenter + GAP / 2, BOTTOM)];
}

export class FlappyPrototype extends MiniGame {
    private bird!: GameObjects.Arc;
    private gates: Gate[] = [];
    private scroll = 0; // parkurda ne kadar ilerlendi
    private y = 0;
    private vy = 0;
    private passed = 0;

    constructor() {
        super(
            'FlappyPrototype',
            'KANAT ÇIRP',
            'BOŞLUK ile kanat çırp, kapıların boşluğundan geç.\n5 kapı. Çarparsan o kapının biraz gerisine dönersin.'
        );
    }

    protected begin() {
        this.scroll = 0;
        this.y = 435;
        this.vy = FLAP;
        this.passed = 0;
        this.progress(0, GAP_CENTERS.length);

        this.track(this.add.rectangle(512, FIELD.top - 3, 1024, 6, BOX));
        this.track(this.add.rectangle(512, BOTTOM + 3, 1024, 6, BOX));

        this.gates = GAP_CENTERS.map((gapCenter, i) => {
            const [top, bottom] = pipes(0, gapCenter).map(pipe =>
                this.rect(pipe.x, pipe.y, GATE_W, pipe.halfH * 2, GREEN)
            );
            return { x: FIRST_GATE + i * SPACING, gapCenter, top, bottom };
        });
        this.bird = this.circle(BIRD_X, this.y, BIRD_R, YELLOW).setDepth(5);
        this.render();
    }

    private render() {
        this.gates.forEach(gate => {
            gate.top.x = gate.bottom.x = gate.x - this.scroll;
        });
        this.bird.y = this.y;
    }

    protected onKey(key: string, event: KeyboardEvent) {
        if ((key === ' ' || key === 'ArrowUp') && !event.repeat) this.vy = FLAP;
    }

    protected tick() {
        const dt = this.dt;
        this.vy += GRAVITY * dt;
        this.y += this.vy * dt;
        this.scroll += SPEED * dt;

        // Tavan cezasız: yalnızca daha yukarı çıkılamaz.
        if (this.y < FIELD.top + BIRD_R) {
            this.y = FIELD.top + BIRD_R;
            this.vy = 0;
        }

        const gate = this.gates[this.passed];
        const bird = { x: BIRD_X, y: this.y, halfW: BIRD_R, halfH: BIRD_R };
        const [top, bottom] = pipes(gate.x - this.scroll, gate.gapCenter);

        if (this.y > BOTTOM - BIRD_R || overlaps(bird, top) || overlaps(bird, bottom)) {
            this.miss(LOCK_MS.medium);
            this.scroll = retryScroll(gate.x, BIRD_X, RETRY_DISTANCE);
            this.y = 435;
            this.vy = FLAP; // kilit bitince hemen düşmesin diye küçük bir sıçrama
        } else if (passedObstacle(top, bird)) {
            this.progress(++this.passed, GAP_CENTERS.length);
            if (this.passed >= GAP_CENTERS.length) return this.win();
        }
        this.render();
    }
}
