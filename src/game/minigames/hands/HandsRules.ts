// El becerisi oyunlarının (hands.ts) kuralları. Phaser'sız: Boruları Çevir bulmacasını kurar ve denetler.

import { pick, randomBelow, type Random } from '../../random.ts';

// Her parçanın açık uçları bir bit maskesiyle tutuluyor: yukarı 1, sağ 2, aşağı 4, sol 8.
const UP = 1,
    RIGHT = 2,
    DOWN = 4,
    LEFT = 8;
const ALL_SIDES = UP | RIGHT | DOWN | LEFT;
// Saat yönünde her uç bir sonraki bite kayar; sol uç (en yüksek bit) yukarıya (en düşük bit) döner.
const LEFT_TO_UP_SHIFT = Math.log2(LEFT);
const rotateClockwise = (mask: number) => ((mask << 1) & ALL_SIDES) | (mask >> LEFT_TO_UP_SHIFT);

/** Parçanın dört ucu: [maske biti, sütun yönü, satır yönü]. */
export const PIPE_SIDES: readonly [number, number, number][] = [
    [UP, 0, -1],
    [RIGHT, 1, 0],
    [DOWN, 0, 1],
    [LEFT, -1, 0]
];

/** Bulmaca GRID×GRID parça; parça sırası satır satır, sol üstten başlar. */
export const GRID = 3;

// Sol üstten girip sağ alttan çıkan dört olası yol (sütun, satır).
const ROUTES: [number, number][][] = [
    [
        [0, 0],
        [1, 0],
        [1, 1],
        [1, 2],
        [2, 2]
    ],
    [
        [0, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [2, 2]
    ],
    [
        [0, 0],
        [1, 0],
        [2, 0],
        [2, 1],
        [2, 2]
    ],
    [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2],
        [2, 2]
    ]
];
const FILLER_PIECES = [UP | DOWN, UP | RIGHT];
const QUARTER_TURNS = 4;

function solutionMasks(route: [number, number][]): Map<number, number> {
    const sideTo = (from: [number, number], to: [number, number]) =>
        PIPE_SIDES.find(([, dx, dy]) => dx === to[0] - from[0] && dy === to[1] - from[1])![0];
    const need = new Map<number, number>();
    route.forEach((cell, i) => {
        const a = i === 0 ? LEFT : sideTo(cell, route[i - 1]);
        const b = i === route.length - 1 ? RIGHT : sideTo(cell, route[i + 1]);
        need.set(cell[1] * GRID + cell[0], a | b);
    });
    return need;
}

/** Boruları Çevir bulmacası: tıklanan parça çeyrek tur döner; yoldaki parçaların hepsi yerine oturunca çözülür. */
export class PipesPuzzle {
    private readonly solution: Map<number, number>;
    private readonly masks: number[] = [];

    constructor(random: Random) {
        this.solution = solutionMasks(pick(ROUTES, random));
        for (let i = 0; i < GRID * GRID; i++) {
            const solved = this.solution.get(i);
            // Yoldaki parçalar çözümden 1–3 çeyrek tur döndürülür; diğerleri rastgele dolgu parçasıdır.
            let mask = solved ?? pick(FILLER_PIECES, random);
            const turns =
                solved === undefined ? randomBelow(QUARTER_TURNS, random) : 1 + randomBelow(QUARTER_TURNS - 1, random);
            for (let t = turns; t > 0; t--) {
                mask = rotateClockwise(mask);
            }
            this.masks.push(mask);
        }
    }

    /** Parçanın açık uçları; `PIPE_SIDES`'taki bitlerle okunur. */
    maskAt(index: number): number {
        return this.masks[index];
    }

    rotate(index: number) {
        this.masks[index] = rotateClockwise(this.masks[index]);
    }

    /** Yolda yerine oturmamış parça sayısı (Kalan); yol dışındaki dolgu parçaları sayılmaz. */
    get misplaced(): number {
        return [...this.solution].filter(([index, mask]) => this.masks[index] !== mask).length;
    }

    get isSolved(): boolean {
        return this.misplaced === 0;
    }
}
