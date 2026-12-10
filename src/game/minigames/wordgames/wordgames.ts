// Kelime oyunları (14–17).

import { GameObjects } from 'phaser';
import { WIDTH } from '../../screen.ts';
import { hex } from '../../ui/palette.ts';
import { randomBelow, shuffle } from '../../random.ts';
import { DONE, YELLOW } from '../colors.ts';
import { LOCK_MS, SLIP_SHAKE } from '../MiniGame.ts';
import { RoundGame } from '../RoundGame.ts';
import { isCharacterKey } from '../typing/TypingRules.ts';

const WORDS = [
    'elma',
    'kitap',
    'deniz',
    'bulut',
    'kalem',
    'araba',
    'masa',
    'güneş',
    'kapı',
    'ağaç',
    'çiçek',
    'köprü',
    'kedi',
    'yıldız',
    'şehir',
    'orman',
    'nehir',
    'bahçe',
    'pencere',
    'ışık',
    'bardak'
];

// Türkçe kurallarıyla küçük/büyük harf: I → ı, i → İ.
const lower = (s: string) => s.toLocaleLowerCase('tr');
const upper = (s: string) => s.toLocaleUpperCase('tr');

const MID_X = WIDTH / 2;
const WORD_SIZE = 96;

// 14. Karışık Harfler: harfleri karışık kelimeyi yaz. Takılırsan bir süre sonra sıradaki harf kendiliğinden açılır.
export const ANAGRAM_WORDS = 4;
export const HINT_AFTER_MS = 4000;
const ANAGRAM_MIN_LETTERS = 5;
const MIXED = { y: 290, size: 80 } as const;
const SLOT = { pitch: 70, y: 480, size: 72 } as const;

export class Anagram extends RoundGame {
    protected readonly rounds = ANAGRAM_WORDS;
    private words: string[] = [];
    private word = '';
    private position = 0;
    private lastAdvance = 0;
    private slots: GameObjects.Text[] = [];

    protected prepareRounds() {
        this.words = shuffle(
            WORDS.filter(w => w.length >= ANAGRAM_MIN_LETTERS),
            this.random
        ).slice(0, ANAGRAM_WORDS);
    }

    protected showRound(round: number) {
        this.word = this.words[round];
        this.position = 0;
        this.lastAdvance = this.time.now;

        let mixed = this.word;
        while (mixed === this.word) mixed = shuffle([...this.word], this.random).join('');
        this.text(MID_X, MIXED.y, [...upper(mixed)].join(' '), MIXED.size, YELLOW);
        const letters = [...this.word];
        this.slots = letters.map((_, i) =>
            this.text(MID_X + (i - (letters.length - 1) / 2) * SLOT.pitch, SLOT.y, '_', SLOT.size)
        );
    }

    private advance() {
        this.slots[this.position].setText(upper(this.word[this.position])).setColor(hex(DONE));
        this.position++;
        this.lastAdvance = this.time.now;
        if (this.position === this.word.length) this.roundWon();
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) === this.word[this.position]) this.advance();
        else this.slip(SLIP_SHAKE.light);
    }

    protected tick() {
        if (this.time.now - this.lastAdvance > HINT_AFTER_MS) this.advance();
    }
}

// 15. Eksik Harf: kelimedeki boşluğa gelen harfe bas.
export const MISSING_LETTER_WORDS = 8;
const MISSING_LETTER_MIN_LETTERS = 4;
const MISSING_LETTER_Y = 380;

export class MissingLetter extends RoundGame {
    protected readonly rounds = MISSING_LETTER_WORDS;
    private words: string[] = [];
    private missing = '';

    protected prepareRounds() {
        this.words = shuffle(
            WORDS.filter(w => w.length >= MISSING_LETTER_MIN_LETTERS),
            this.random
        ).slice(0, MISSING_LETTER_WORDS);
    }

    protected showRound(round: number) {
        const letters = [...this.words[round]];
        const gap = randomBelow(letters.length, this.random);
        this.missing = letters[gap];
        letters[gap] = '_';
        this.text(MID_X, MISSING_LETTER_Y, upper(letters.join(' ')), WORD_SIZE);
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) !== this.missing) return this.miss(LOCK_MS.medium);
        this.roundWon();
    }
}

// 16. Tersten Yaz: kelimeyi sondan başa yaz.
export const REVERSE_WORDS = 5;
const REVERSE = { wordY: 300, typedY: 480 } as const;

export class Reverse extends RoundGame {
    protected readonly rounds = REVERSE_WORDS;
    private words: string[] = [];
    private target = '';
    private position = 0;
    private typed!: GameObjects.Text;

    protected prepareRounds() {
        this.words = shuffle(WORDS, this.random).slice(0, REVERSE_WORDS);
    }

    protected showRound(round: number) {
        const word = this.words[round];
        this.target = [...word].reverse().join('');
        this.position = 0;
        this.text(MID_X, REVERSE.wordY, upper(word), WORD_SIZE, YELLOW);
        this.typed = this.text(MID_X, REVERSE.typedY, '_', WORD_SIZE, DONE);
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) !== this.target[this.position]) return this.slip(SLIP_SHAKE.light);
        this.position++;
        this.typed.setText(upper(this.target.slice(0, this.position)));
        if (this.position === this.target.length) this.roundWon();
    }
}
