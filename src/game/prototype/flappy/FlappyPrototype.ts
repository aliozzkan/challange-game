// PROTOTİP: Kanat Çırp Mini Oyunu. Tek tuşla havada kal, 5 kapının boşluğundan geç.
// Başarısız olmak yok: kapıya ya da yere çarpan kısa bir kilitten sonra o kapının biraz gerisinden devam eder.
// Kapıların yeri sabit (rastgele değil): aynı Etapta bütün Takımlar aynı parkuru uçar.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { GameObjects } from 'phaser';
import { BOX, GREEN, MiniGame, YELLOW } from '../picker/MiniGame.ts';

const TOP = 150;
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

export class FlappyPrototype extends MiniGame {
    private bird!: GameObjects.Arc;
    private gates: { x: number; top: GameObjects.Rectangle; bottom: GameObjects.Rectangle }[] = [];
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

        this.track(this.add.rectangle(512, TOP - 3, 1024, 6, BOX));
        this.track(this.add.rectangle(512, BOTTOM + 3, 1024, 6, BOX));

        this.gates = GAP_CENTERS.map((center, i) => {
            const gapTop = center - GAP / 2;
            const gapBottom = center + GAP / 2;
            return {
                x: FIRST_GATE + i * SPACING,
                top: this.rect(0, (TOP + gapTop) / 2, GATE_W, gapTop - TOP, GREEN),
                bottom: this.rect(0, (gapBottom + BOTTOM) / 2, GATE_W, BOTTOM - gapBottom, GREEN)
            };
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
        if (!this.playing) return;
        const dt = this.dt;
        this.vy += GRAVITY * dt;
        this.y += this.vy * dt;
        this.scroll += SPEED * dt;

        // Tavan cezasız: yalnızca daha yukarı çıkılamaz.
        if (this.y < TOP + BIRD_R) {
            this.y = TOP + BIRD_R;
            this.vy = 0;
        }

        const gate = this.gates[this.passed];
        const gateX = gate.x - this.scroll;
        const insideGate = Math.abs(gateX - BIRD_X) < GATE_W / 2 + BIRD_R;
        const outsideGap = Math.abs(this.y - GAP_CENTERS[this.passed]) > GAP / 2 - BIRD_R;

        if (this.y > BOTTOM - BIRD_R || (insideGate && outsideGap)) {
            this.miss(500);
            this.scroll = gate.x - BIRD_X - RETRY_DISTANCE;
            this.y = 435;
            this.vy = FLAP; // kilit bitince hemen düşmesin diye küçük bir sıçrama
        } else if (gateX + GATE_W / 2 < BIRD_X - BIRD_R) {
            this.progress(++this.passed, GAP_CENTERS.length);
            if (this.passed >= GAP_CENTERS.length) return this.win();
        }
        this.render();
    }
}
