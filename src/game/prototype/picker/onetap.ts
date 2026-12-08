// PROTOTİP: Tek ya da iki tuşla oynanan zamanlama oyunu adayları (25–30).
// Hepsi "yanınca biter" türünden esinlendi; burada yanmak yok, yanlış yalnızca zaman kaybettirir.

import { GameObjects } from 'phaser';
import { BOX, GREEN, MiniGame, YELLOW, pick, randomBelow, shuffle } from './MiniGame';

const TAU = Math.PI * 2;
const normalizeAngle = (angle: number) => ((angle % TAU) + TAU) % TAU;
// İki açı arasındaki en kısa uzaklık (350° ile 10° arası 20°'dir, 340° değil).
const angleGap = (a: number, b: number) => {
    const d = normalizeAngle(a - b);
    return Math.min(d, TAU - d);
};

// 25. İğne Sapla: dönen daireye, diğer iğnelere çarpmadan iğne sapla.
const PIN_TOTAL = 8;
const PIN_GAP = 0.17;     // iki iğne arasında olması gereken en küçük açı (radyan)
const DISK = { x: 512, y: 350, r: 60 };
const PIN_LENGTH = 100;

export class Pins extends MiniGame {
    private pins: number[] = [];   // saplı iğnelerin daireye göre açıları
    private placed = 0;
    private rotation = 0;
    private spin = 1.5;            // dönüş hızı (radyan/saniye); eksi ise ters yön
    private art!: GameObjects.Graphics;
    private left!: GameObjects.Text;

    constructor () {
        super('Pins', 'İĞNE SAPLA', 'BOŞLUK ile dönen daireye iğne sapla.\nBaşka bir iğneye çarpan iğne sayılmaz. 8 iğne.');
    }

    protected begin () {
        this.placed = 0;
        this.rotation = 0;
        this.spin = 1.5;
        // Oyun boş daireyle başlamasın: aralıklı 3 iğne hazır gelir.
        const start = Math.random() * TAU;
        this.pins = [0, 1, 2].map(i => normalizeAngle(start + i * (TAU / 3) + Math.random() * 0.6));
        this.art = this.track(this.add.graphics());
        this.left = this.text(DISK.x, DISK.y, String(PIN_TOTAL), 44).setDepth(1);
        this.progress(0, PIN_TOTAL);
    }

    protected tick () {
        this.rotation += this.spin * Math.min(this.game.loop.delta, 50) / 1000;
        this.draw();
    }

    private draw () {
        const g = this.art.clear();
        g.lineStyle(4, 0xffffff).fillStyle(0xffffff);
        this.pins.forEach(pin => {
            const a = pin + this.rotation;
            const tipX = DISK.x + Math.cos(a) * (DISK.r + PIN_LENGTH);
            const tipY = DISK.y + Math.sin(a) * (DISK.r + PIN_LENGTH);
            g.lineBetween(DISK.x + Math.cos(a) * DISK.r, DISK.y + Math.sin(a) * DISK.r, tipX, tipY);
            g.fillCircle(tipX, tipY, 9);
        });
        g.fillStyle(BOX).fillCircle(DISK.x, DISK.y, DISK.r);
        this.drawWaitingPin(g);
    }

    private drawWaitingPin (g: GameObjects.Graphics) {
        g.lineStyle(4, YELLOW).fillStyle(YELLOW);
        g.lineBetween(DISK.x, 600, DISK.x, 680);
        g.fillCircle(DISK.x, 680, 9);
    }

    protected onKey (key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        // İğne hep dairenin en altına (ekranda 90°) saplanır; dairenin o anki dönüşünü çıkarıp daireye göre açıyı bul.
        const angle = normalizeAngle(Math.PI / 2 - this.rotation);
        if (this.pins.some(pin => angleGap(pin, angle) < PIN_GAP)) return this.miss(400);

        this.pins.push(angle);
        this.placed++;
        this.progress(this.placed, PIN_TOTAL);
        this.left.setText(String(PIN_TOTAL - this.placed));
        if (this.placed >= PIN_TOTAL) return this.win();
        if (this.placed % 3 === 0) this.spin = -this.spin * 1.15;   // her 3 iğnede yön değişir, biraz hızlanır
    }
}

// 26. Kilit Noktası: dönen çizgi noktanın üstündeyken bas; her isabette yön değişir.
const LOCK = { x: 512, y: 410, r: 170 };
const LOCK_HITS = 6;
const LOCK_TOLERANCE = 0.2;   // çizgi ile nokta arasında kabul edilen en büyük açı (radyan)

export class LockDot extends MiniGame {
    private hits = 0;
    private angle = 0;
    private target = 0;
    private spin = 2.4;
    private marker!: GameObjects.Rectangle;
    private dot!: GameObjects.Arc;
    private left!: GameObjects.Text;

    constructor () {
        super('LockDot', 'KİLİT NOKTASI', 'Dönen çizgi sarı noktanın üstündeyken BOŞLUK\'a bas.\nHer isabette yön değişir. 6 isabet.');
    }

    protected begin () {
        this.hits = 0;
        this.angle = -Math.PI / 2;
        this.spin = 2.4;
        this.track(this.add.graphics()).lineStyle(34, BOX).strokeCircle(LOCK.x, LOCK.y, LOCK.r);
        this.dot = this.circle(0, 0, 15, YELLOW);
        this.marker = this.track(this.add.rectangle(0, 0, 54, 8, 0xffffff));
        this.left = this.text(LOCK.x, LOCK.y, String(LOCK_HITS), 72);
        this.placeTarget();
    }

    // Yeni noktayı çizginin gideceği yönde, biraz ileriye koy.
    private placeTarget () {
        this.target = this.angle + Math.sign(this.spin) * (1.3 + Math.random() * 2.4);
        this.dot.setPosition(LOCK.x + Math.cos(this.target) * LOCK.r, LOCK.y + Math.sin(this.target) * LOCK.r);
        this.progress(this.hits, LOCK_HITS);
        this.left.setText(String(LOCK_HITS - this.hits));
    }

    protected tick () {
        this.angle += this.spin * Math.min(this.game.loop.delta, 50) / 1000;
        this.marker.setPosition(LOCK.x + Math.cos(this.angle) * LOCK.r, LOCK.y + Math.sin(this.angle) * LOCK.r);
        this.marker.rotation = this.angle;
    }

    protected onKey (key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        if (angleGap(this.angle, this.target) > LOCK_TOLERANCE) return this.miss(300);
        if (++this.hits >= LOCK_HITS) return this.win();
        this.spin = -Math.sign(this.spin) * (Math.abs(this.spin) + 0.15);
        this.placeTarget();
    }
}

// 27. Kule: kayan bloğu alttakinin üstüne bırak; taşan kısım kesilir.
const TOWER_BLOCKS = 8;
const BLOCK_HEIGHT = 44;
const TOWER_BASE_Y = 690;
const MIN_BLOCK = 50;   // blok bundan dar olmaz; kötü giden oyun oynanmaz hale gelmesin

export class Tower extends MiniGame {
    private top = { x: 512, w: 280 };   // en üstteki yerleşmiş blok
    private count = 0;
    private direction = 1;
    private mover!: GameObjects.Rectangle;

    constructor () {
        super('Tower', 'KULE', 'Kayan blok alttakinin üstündeyken BOŞLUK\'a bas.\nTaşan kısım kesilir. 8 blok.');
    }

    protected begin () {
        this.count = 0;
        this.top = { x: 512, w: 280 };
        this.rect(this.top.x, TOWER_BASE_Y, this.top.w, BLOCK_HEIGHT - 4, BOX);
        this.spawn();
    }

    private spawn () {
        this.progress(this.count, TOWER_BLOCKS);
        this.direction = randomBelow(2) === 0 ? 1 : -1;
        const x = this.direction === 1 ? 150 : 874;   // gideceği yönün tersindeki kenardan başlar
        this.mover = this.rect(x, TOWER_BASE_Y - (this.count + 1) * BLOCK_HEIGHT, this.top.w, BLOCK_HEIGHT - 4, YELLOW);
    }

    protected tick () {
        if (!this.playing) return;   // yanlıştan sonraki kilitte blok da durur
        const speed = 420 + this.count * 35;
        this.mover.x += this.direction * speed * Math.min(this.game.loop.delta, 50) / 1000;
        if (this.mover.x > 874) this.direction = -1;
        if (this.mover.x < 150) this.direction = 1;
    }

    protected onKey (key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat) return;
        const overlapLeft = Math.max(this.mover.x - this.top.w / 2, this.top.x - this.top.w / 2);
        const overlapRight = Math.min(this.mover.x + this.top.w / 2, this.top.x + this.top.w / 2);
        if (overlapRight - overlapLeft <= 0) return this.miss(400);

        let w = overlapRight - overlapLeft;
        let x = (overlapLeft + overlapRight) / 2;
        if (w < MIN_BLOCK) {
            // En dar blok: alttaki bloğun dışına taşmayacak şekilde yerleştir.
            w = MIN_BLOCK;
            x = Math.min(Math.max(x, this.top.x - this.top.w / 2 + w / 2), this.top.x + this.top.w / 2 - w / 2);
        }
        this.mover.destroy();
        this.rect(x, this.mover.y, w, BLOCK_HEIGHT - 4, GREEN);
        this.top = { x, w };
        if (++this.count >= TOWER_BLOCKS) return this.win();
        this.spawn();
    }
}

// 28. Köprü Kur: BOŞLUK'u basılı tutarak çubuğu uzat, bırakınca köprü olur.
const BRIDGE_PLATFORMS = 5;
const GROUND = 540;   // platformların üst kenarı
const EDGE = 260;     // üstünde durulan platformun sağ kenarı; çubuk buradan çıkar
const GROW_SPEED = 430;   // çubuğun uzama hızı (piksel/saniye)

export class Bridge extends MiniGame {
    private crossed = 0;
    private nextGap = 0;
    private nextPlatformWidth = 0;
    private growing = false;
    private growStart = 0;
    private stickLength = 0;
    private stickLaid = false;
    private busy = false;     // sonuç gösterilirken tuş dinlenmez
    private stick!: GameObjects.Graphics;

    constructor () {
        super('Bridge', 'KÖPRÜ KUR', 'BOŞLUK\'u basılı tut: çubuk uzar. Bırak: köprü olur.\nUcu karşı platforma denk gelmeli. 5 platform.');
    }

    // İskelet yalnızca tuşa basılmasını bildiriyor; bırakılmasını burada kendimiz dinliyoruz.
    protected setup () {
        const onKeyUp = (event: KeyboardEvent) => { if (event.key === ' ') this.release(); };
        window.addEventListener('keyup', onKeyUp);
        this.events.once('shutdown', () => window.removeEventListener('keyup', onKeyUp));
    }

    protected begin () {
        this.crossed = 0;
        this.next();
    }

    private next () {
        this.clear();
        this.progress(this.crossed, BRIDGE_PLATFORMS);
        this.growing = this.stickLaid = this.busy = false;
        this.stickLength = 0;
        this.nextGap = 90 + randomBelow(290);
        this.nextPlatformWidth = 110 - this.crossed * 12 + randomBelow(20);   // platformlar gittikçe daralır

        const platform = (left: number, w: number) =>
            this.track(this.add.rectangle(left, GROUND, w, 180, BOX).setOrigin(0, 0));
        platform(EDGE - 140, 140);
        platform(EDGE + this.nextGap, this.nextPlatformWidth);
        this.drawBuilder();
        this.stick = this.track(this.add.graphics());
    }

    private drawBuilder () {
        this.rect(EDGE - 26, GROUND - 20, 24, 40, YELLOW);
    }

    protected tick () {
        if (this.growing) this.stickLength = Math.min(560, (this.time.now - this.growStart) / 1000 * GROW_SPEED);
        const g = this.stick.clear().lineStyle(6, 0xffffff);
        if (this.stickLaid) g.lineBetween(EDGE, GROUND, EDGE + this.stickLength, GROUND);
        else g.lineBetween(EDGE, GROUND, EDGE, GROUND - this.stickLength);
    }

    protected onKey (key: string, event: KeyboardEvent) {
        if (key !== ' ' || event.repeat || this.busy || this.growing) return;
        this.growing = true;
        this.growStart = this.time.now;
    }

    private release () {
        if (!this.growing) return;
        this.growing = false;
        this.stickLaid = true;
        this.busy = true;

        const reached = this.stickLength >= this.nextGap && this.stickLength <= this.nextGap + this.nextPlatformWidth;
        if (!reached) {
            this.miss(500);
            // Kilit bitince çubuğu kaldır, aynı boşluk yeniden denensin.
            this.time.delayedCall(500, () => { this.stickLength = 0; this.stickLaid = false; this.busy = false; });
            return;
        }
        this.time.delayedCall(250, () => {
            if (++this.crossed >= BRIDGE_PLATFORMS) this.win(); else this.next();
        });
    }
}

// 29. Oduncu: ağacı soldan ya da sağdan kes; dalın altında kalma.
type Side = 'L' | 'R';
const CHOPS = 30;
const TREE_X = 512;
const TREE_BOTTOM = 630;   // en alttaki katın ortası; oduncu bu hizada durur
const ROW_HEIGHT = 60;
const ROWS_SHOWN = 7;

export class Lumberjack extends MiniGame {
    private rows: (Side | null)[] = [];   // alttan üste her katın dalı
    private side: Side = 'L';
    private chops = 0;
    private art!: GameObjects.Graphics;

    constructor () {
        super('Lumberjack', 'ODUNCU', 'SOL ve SAĞ ok tuşlarıyla o tarafa geçip ağacı kes.\nHer kesimde ağaç bir kat iner: dalın altında kalma. 30 kesim.');
    }

    protected begin () {
        this.chops = 0;
        this.side = 'L';
        this.rows = [null];
        while (this.rows.length <= ROWS_SHOWN) this.grow();
        this.art = this.track(this.add.graphics());
        this.progress(0, CHOPS);
        this.draw();
    }

    // Üste yeni bir kat ekle. Dallı bir katın üstüne karşı tarafta dal gelmez; yoksa iki taraf da kapanırdı.
    private grow () {
        const below = this.rows[this.rows.length - 1];
        const roll = Math.random();
        if (below) this.rows.push(roll < 0.3 ? below : null);
        else this.rows.push(roll < 0.4 ? 'L' : roll < 0.8 ? 'R' : null);
    }

    private draw () {
        const g = this.art.clear();
        for (let i = 0; i < ROWS_SHOWN; i++) {
            const y = TREE_BOTTOM - i * ROW_HEIGHT;
            g.fillStyle(0x8d6e63).fillRect(TREE_X - 45, y - ROW_HEIGHT / 2 + 2, 90, ROW_HEIGHT - 4);
            const branch = this.rows[i];
            if (branch) g.fillStyle(GREEN).fillRect(branch === 'L' ? TREE_X - 185 : TREE_X + 45, y - 12, 140, 24);
        }
        g.fillStyle(YELLOW).fillRect((this.side === 'L' ? TREE_X - 115 : TREE_X + 115) - 20, TREE_BOTTOM - 26, 40, 56);
    }

    protected onKey (key: string, event: KeyboardEvent) {
        if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
        event.preventDefault();   // ok tuşları sayfayı kaydırmasın
        if (event.repeat) return;
        const side: Side = key === 'ArrowLeft' ? 'L' : 'R';
        // O tarafta şu an dal varsa geçilemez; bir üst katta varsa kesince tepene iner.
        if (this.rows[0] === side || this.rows[1] === side) return this.miss(400);

        this.side = side;
        this.rows.shift();
        this.grow();
        this.progress(++this.chops, CHOPS);
        if (this.chops >= CHOPS) return this.win();
        this.draw();
    }
}

// 30. Renk Kapısı: topu zıplat, dönen halkanın yalnızca kendi rengindeki diliminden geç.
const GATE_COLORS = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835];
const GATES = 4;
const GATE = { x: 512, y: 410, r: 95, thick: 22 };
const FLOOR = 690;      // topun durduğu zemin
const EXIT = 230;       // top bu çizginin üstüne çıkınca halka geçilmiş sayılır
const GRAVITY = 1100;   // piksel/saniye²
const JUMP = 380;       // her basışta topa verilen yukarı hız (piksel/saniye)
const BALL = 12;

export class ColorGate extends MiniGame {
    private passed = 0;
    private order: number[] = [];   // halkadaki dört dilimin renkleri, sırayla
    private ballColor = 0;
    private rotation = 0;
    private spin = 0;
    private y = FLOOR;
    private speed = 0;              // topun dikey hızı; eksi ise yukarı
    private ring!: GameObjects.Graphics;
    private ball!: GameObjects.Arc;

    constructor () {
        super('ColorGate', 'RENK KAPISI', 'BOŞLUK ile topu zıplat.\nHalkanın yalnızca topla aynı renkteki yerinden geç. 4 halka.');
    }

    protected begin () {
        this.passed = 0;
        this.next();
    }

    private next () {
        this.clear();
        this.progress(this.passed, GATES);
        this.order = shuffle(GATE_COLORS);
        this.ballColor = pick(GATE_COLORS);
        this.rotation = Math.random() * TAU;
        this.spin = (1.7 + this.passed * 0.35) * (this.passed % 2 === 0 ? 1 : -1);   // her halka daha hızlı, ters yöne
        this.y = FLOOR;
        this.speed = 0;

        this.track(this.add.rectangle(GATE.x, EXIT, 260, 4, GREEN));
        this.track(this.add.rectangle(GATE.x, FLOOR + BALL + 2, 260, 4, BOX));
        // Dört çeyrek yay. Halka döndürülürken yalnızca nesnenin rotation değeri değişir, yeniden çizilmez.
        this.ring = this.track(this.add.graphics()).setPosition(GATE.x, GATE.y);
        this.order.forEach((color, i) => {
            this.ring.lineStyle(GATE.thick, color).beginPath();
            this.ring.arc(0, 0, GATE.r, i * TAU / 4, (i + 1) * TAU / 4);
            this.ring.strokePath();
        });
        this.ball = this.circle(GATE.x, FLOOR, BALL, this.ballColor).setDepth(1);
    }

    // Halkanın ekrandaki verilen açısında şu an hangi renk var?
    private colorAt (angle: number) {
        return this.order[Math.floor(normalizeAngle(angle - this.rotation) / (TAU / 4))];
    }

    protected tick () {
        const dt = Math.min(this.game.loop.delta, 50) / 1000;
        this.rotation += this.spin * dt;
        this.ring.rotation = this.rotation;

        this.speed += GRAVITY * dt;
        this.y = Math.min(FLOOR, this.y + this.speed * dt);
        if (this.y === FLOOR) this.speed = 0;
        this.ball.y = this.y;
        if (!this.playing) return;

        if (this.y < EXIT) {
            if (++this.passed >= GATES) this.win(); else this.next();
            return;
        }
        // Top dikey gittiği için halkayı yalnızca en altta (90°) ve en üstte (-90°) keser.
        const reach = GATE.thick / 2 + BALL - 3;
        const crossings: [number, number][] = [[GATE.y + GATE.r, Math.PI / 2], [GATE.y - GATE.r, -Math.PI / 2]];
        for (const [crossY, angle] of crossings) {
            if (Math.abs(this.y - crossY) < reach && this.colorAt(angle) !== this.ballColor) {
                this.y = FLOOR;   // yanlış renk: top zemine geri düşer
                this.speed = 0;
                return this.miss(400);
            }
        }
    }

    protected onKey (key: string, event: KeyboardEvent) {
        if (key === ' ' && !event.repeat) this.speed = -JUMP;
    }
}
