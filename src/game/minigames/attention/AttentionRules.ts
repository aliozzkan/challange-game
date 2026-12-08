// PROTOTİP: Dikkat ve göz oyunlarının (attention.ts) kuralları. Phaser'sız: tur üretir.

import { pick, randomBelow, shuffle, type Random } from '../../random.ts';

const LOOKALIKE_PAIRS = [
    ['O', 'Q'],
    ['E', 'F'],
    ['b', 'd'],
    ['6', '9'],
    ['p', 'q'],
    ['M', 'N'],
    ['C', 'G'],
    ['8', 'B']
];

export const ODD_ONE_CELLS = 30;

/** Farklı Olanı Bul turu: ızgaradaki her karakter `same`, yalnızca `oddIndex`'teki `odd`. */
export interface OddOneRound {
    same: string;
    odd: string;
    oddIndex: number;
}

export function oddOneRound(random: Random = Math.random): OddOneRound {
    const [same, odd] = shuffle(pick(LOOKALIKE_PAIRS, random), random);
    return { same, odd, oddIndex: randomBelow(ODD_ONE_CELLS, random) };
}

/** 3×3 alanda bir kare: [sütun, satır], ikisi de 0–2. */
export type Cell = [number, number];

const SHAPES: Cell[][] = [
    [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2]
    ],
    [
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1]
    ],
    [
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [1, 2]
    ],
    [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
        [0, 2]
    ]
];
const TURNS_PER_REVOLUTION = 4;
const QUARTER_TURNS = Array.from({ length: TURNS_PER_REVOLUTION }, (_, i) => i);

const mirror = (cells: Cell[]) => cells.map(([x, y]) => [2 - x, y] as Cell);
const rotateCellsClockwise = (cells: Cell[]) => cells.map(([x, y]) => [2 - y, x] as Cell);
const rotate = (cells: Cell[], turns: number) => {
    let out = cells;
    for (let i = 0; i < turns; i++) out = rotateCellsClockwise(out);
    return out;
};

/** Aynısını Seç turu: dört seçenekten yalnızca `answer`'daki şeklin döndürülmüşü, diğerleri ayna görüntüsü. */
export interface SameShapeRound {
    shape: Cell[];
    options: Cell[][];
    answer: number;
}

export function sameShapeRound(random: Random = Math.random): SameShapeRound {
    const shape = pick(SHAPES, random);
    const answer = randomBelow(QUARTER_TURNS.length, random);
    const wrongTurns = shuffle(QUARTER_TURNS, random);
    // Doğru seçenek en az çeyrek tur döner; yoksa üstteki şeklin aynısı olur ve bulmaca kalmaz.
    const options = QUARTER_TURNS.map(i =>
        i === answer
            ? rotate(shape, 1 + randomBelow(QUARTER_TURNS.length - 1, random))
            : rotate(mirror(shape), wrongTurns[i])
    );
    return { shape, options, answer };
}
