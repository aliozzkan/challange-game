// PROTOTİP: Tek ya da iki tuşla oynanan zamanlama oyunlarının (onetap.ts) kuralları. Phaser'sız.

import { randomBelow, type Random } from '../../random.ts';

export const TAU = Math.PI * 2;

export const normalizeAngle = (angle: number) => ((angle % TAU) + TAU) % TAU;

/** İki açı arasındaki en kısa uzaklık (350° ile 10° arası 20°'dir, 340° değil). */
export const angleGap = (a: number, b: number) => {
    const d = normalizeAngle(a - b);
    return Math.min(d, TAU - d);
};

// 25. İğne Sapla

const PIN_GAP = 0.17; // iki iğne arasında olması gereken en küçük açı (radyan)
const STARTING_PINS = 3;
const STARTING_PIN_JITTER = 0.6; // hazır iğnelerin eşit aralıktan en çok ne kadar saptığı (radyan)

/** Oyun boş daireyle başlamasın: aralıklı 3 iğne hazır gelir. Açılar daireye göre. */
export function startingPins(random: Random = Math.random): number[] {
    const start = random() * TAU;
    return Array.from({ length: STARTING_PINS }, (_, i) =>
        normalizeAngle(start + i * (TAU / STARTING_PINS) + random() * STARTING_PIN_JITTER)
    );
}

/**
 * İğne hep dairenin en altına (ekranda 90°) saplanır; dairenin o anki dönüşü çıkarılınca daireye göre açısı bulunur.
 */
export const landingAngle = (rotation: number) => normalizeAngle(Math.PI / 2 - rotation);

/** Bu açıya saplanan iğne saplı iğnelerden birine çarpar mı? */
export const hitsPin = (pins: readonly number[], angle: number) => pins.some(pin => angleGap(pin, angle) < PIN_GAP);

// 26. Kilit Noktası

const LOCK_TOLERANCE = 0.2; // çizgi ile nokta arasında kabul edilen en büyük açı (radyan)

export const isOnTarget = (angle: number, target: number) => angleGap(angle, target) <= LOCK_TOLERANCE;

// 27. Kule

/** Yatay bir blok: merkezi ve genişliği. */
export type Block = { x: number; w: number };

const MIN_BLOCK = 50; // blok bundan dar olmaz; kötü giden oyun oynanmaz hale gelmesin

/**
 * Alttakiyle aynı genişlikteki kayan blok, merkezi `moverX`'teyken bırakılınca yerleşen blok: taşan kısım kesilir.
 * Alttakiyle hiç örtüşmüyorsa null.
 */
export function stackBlock(top: Block, moverX: number): Block | null {
    const half = top.w / 2;
    const overlapLeft = Math.max(moverX - half, top.x - half);
    const overlapRight = Math.min(moverX + half, top.x + half);
    if (overlapRight - overlapLeft <= 0) return null;

    let w = overlapRight - overlapLeft;
    let x = (overlapLeft + overlapRight) / 2;
    if (w < MIN_BLOCK) {
        // En dar blok: alttaki bloğun dışına taşmayacak şekilde yerleştir.
        w = MIN_BLOCK;
        x = Math.min(Math.max(x, top.x - half + w / 2), top.x + half - w / 2);
    }
    return { x, w };
}

// 28. Köprü Kur

/** Üstünde durulan platformun kenarından sonraki boşluk ve karşı platformun genişliği (piksel). */
export type BridgeSpan = { gap: number; platformWidth: number };

const MIN_GAP = 90;
const GAP_CHOICES = 290;
const PLATFORM_WIDTH = 110;
const PLATFORM_SHRINK = 12; // geçilen her platformda karşı platform bu kadar daralır
const PLATFORM_WIDTH_CHOICES = 20;

export function nextSpan(crossed: number, random: Random = Math.random): BridgeSpan {
    const gap = MIN_GAP + randomBelow(GAP_CHOICES, random);
    const platformWidth = PLATFORM_WIDTH - crossed * PLATFORM_SHRINK + randomBelow(PLATFORM_WIDTH_CHOICES, random);
    return { gap, platformWidth };
}

/** Yere yatan çubuğun ucu karşı platformun üstüne denk geliyor mu? İki kenar da dahil. */
export const reachesPlatform = (span: BridgeSpan, stickLength: number) =>
    stickLength >= span.gap && stickLength <= span.gap + span.platformWidth;

// 29. Oduncu

export type Side = 'L' | 'R';

export const ROWS_SHOWN = 7;
const SAME_BRANCH_CHANCE = 0.3; // dallı katın üstüne aynı tarafta dal gelme olasılığı
const LEFT_BRANCH_CHANCE = 0.4; // dalsız katın üstünde: sol 0,4, sağ 0,4, dalsız 0,2
const RIGHT_BRANCH_CHANCE = 0.8;

/** Oduncunun ağacı: alttan üste her katın dalı (yoksa null). Her kesimde ağaç bir kat iner, üste yeni kat çıkar. */
export class Tree {
    private readonly rows: (Side | null)[] = [null];

    constructor(private readonly random: Random = Math.random) {
        while (this.rows.length <= ROWS_SHOWN) this.grow();
    }

    /** `row` alttan sayılır; 0 oduncunun durduğu kat. */
    branchAt(row: number): Side | null {
        return this.rows[row];
    }

    /** O tarafta şu an dal varsa geçilemez; bir üst katta varsa kesince oduncunun tepesine iner. */
    isBlocked(side: Side): boolean {
        return this.rows[0] === side || this.rows[1] === side;
    }

    chop() {
        this.rows.shift();
        this.grow();
    }

    // Dallı bir katın üstüne karşı tarafta dal gelmez; yoksa iki taraf da kapanırdı.
    private grow() {
        const below = this.rows[this.rows.length - 1];
        const roll = this.random();
        if (below) this.rows.push(roll < SAME_BRANCH_CHANCE ? below : null);
        else this.rows.push(roll < LEFT_BRANCH_CHANCE ? 'L' : roll < RIGHT_BRANCH_CHANCE ? 'R' : null);
    }
}

// 30. Renk Kapısı

/** Eşit dilimli, `rotation` kadar dönmüş halkanın ekrandaki `angle` açısındaki dilimi. */
export function sliceAt<T>(slices: readonly T[], rotation: number, angle: number): T {
    return slices[Math.floor(normalizeAngle(angle - rotation) / (TAU / slices.length))];
}
