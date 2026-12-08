// PROTOTİP: Sayı ve mantık oyunlarının (numbers.ts) kuralları. Phaser'sız: tur üretir, cevabı denetler.

import { pick, randomBelow, shuffle, type Random } from '../../random.ts';

/** Ekranda yazan işlem ve sonucu. */
export type Question = { label: string; answer: number };

const SMALLEST_OPERAND = 2;
const OPERAND_CHOICES = 8; // işlenenler 2–9
const OPERATIONS: ((a: number, b: number) => Question)[] = [
    (a, b) => ({ label: `${a} + ${b}`, answer: a + b }),
    (a, b) => ({ label: `${a} × ${b}`, answer: a * b }),
    (a, b) => ({ label: `${a + b} − ${b}`, answer: a })
];

function randomQuestion(random: Random): Question {
    const a = SMALLEST_OPERAND + randomBelow(OPERAND_CHOICES, random);
    const b = SMALLEST_OPERAND + randomBelow(OPERAND_CHOICES, random);
    return pick(OPERATIONS, random)(a, b);
}

/** Hangisi Büyük? turu: sonuçları birbirinden farklı iki işlem ve sonucu büyük olanın sırası (0 sol, 1 sağ). */
export interface BiggerRound {
    questions: [Question, Question];
    biggerIndex: 0 | 1;
}

export function biggerRound(random: Random = Math.random): BiggerRound {
    const left = randomQuestion(random);
    let right = randomQuestion(random);
    while (right.answer === left.answer) right = randomQuestion(random);
    return { questions: [left, right], biggerIndex: left.answer > right.answer ? 0 : 1 };
}

const BAR_LEVEL_COUNT = 10;
const BAR_LEVELS = Array.from({ length: BAR_LEVEL_COUNT }, (_, i) => i);
const BARS_PER_ROUND = 5;

/** Sırala turu: çubuklar en kısadan en uzuna doğru tıklanır. */
export class SortBarsRound {
    private readonly shuffledLevels: number[];
    private readonly ascending: number[];
    private sortedCount = 0;

    constructor(random: Random = Math.random) {
        this.shuffledLevels = shuffle(BAR_LEVELS, random).slice(0, BARS_PER_ROUND);
        this.ascending = [...this.shuffledLevels].sort((a, b) => a - b);
    }

    /** Çubukların boy seviyeleri (0–9, hepsi farklı), ekranda soldan sağa. */
    get levels(): readonly number[] {
        return this.shuffledLevels;
    }

    get isSorted(): boolean {
        return this.sortedCount >= this.ascending.length;
    }

    /** Tıklanan çubuk kalanların en kısasıysa sayılır ve true döner; değilse tur değişmez. */
    take(level: number): boolean {
        if (level !== this.ascending[this.sortedCount]) return false;
        this.sortedCount++;
        return true;
    }
}
