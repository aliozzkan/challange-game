// PROTOTİP: Kelime oyunları (14–17).

import { GameObjects } from 'phaser';
import { randomBelow, shuffle } from '../../random.ts';
import { LOCK_MS } from './MiniGame.ts';
import { RoundGame } from './RoundGame.ts';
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

// 14. Karışık Harfler: harfleri karışık kelimeyi yaz. 4 saniye takılırsan sıradaki harf kendiliğinden açılır.
export const ANAGRAM_WORDS = 4;
export const HINT_AFTER_MS = 4000;

export class Anagram extends RoundGame {
    protected readonly rounds = ANAGRAM_WORDS;
    private words: string[] = [];
    private word = '';
    private position = 0;
    private lastAdvance = 0;
    private slots: GameObjects.Text[] = [];

    constructor() {
        super(
            'Anagram',
            'KARIŞIK HARFLER',
            `Harfleri karışık kelimeyi doğru sırayla yaz.\n${HINT_AFTER_MS / 1000} saniye takılırsan bir harf açılır.\n${ANAGRAM_WORDS} kelime.`
        );
    }

    protected prepareRounds() {
        this.words = shuffle(WORDS.filter(w => w.length >= 5)).slice(0, ANAGRAM_WORDS);
    }

    protected showRound(round: number) {
        this.word = this.words[round];
        this.position = 0;
        this.lastAdvance = this.time.now;

        let mixed = this.word;
        while (mixed === this.word) mixed = shuffle([...this.word]).join('');
        this.text(512, 290, [...upper(mixed)].join(' '), 80, '#ffd166');
        const letters = [...this.word];
        this.slots = letters.map((_, i) => this.text(512 + (i - (letters.length - 1) / 2) * 70, 480, '_', 72));
    }

    private advance() {
        this.slots[this.position].setText(upper(this.word[this.position])).setColor('#6bd36b');
        this.position++;
        this.lastAdvance = this.time.now;
        if (this.position === this.word.length) this.roundWon();
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) === this.word[this.position]) this.advance();
        else this.slip();
    }

    protected tick() {
        if (this.time.now - this.lastAdvance > HINT_AFTER_MS) this.advance();
    }
}

// 15. Eksik Harf: kelimedeki boşluğa gelen harfe bas.
export const MISSING_LETTER_WORDS = 8;

export class MissingLetter extends RoundGame {
    protected readonly rounds = MISSING_LETTER_WORDS;
    private words: string[] = [];
    private missing = '';

    constructor() {
        super('MissingLetter', 'EKSİK HARF', `Kelimedeki eksik harfe bas.\n${MISSING_LETTER_WORDS} kelime.`);
    }

    protected prepareRounds() {
        this.words = shuffle(WORDS.filter(w => w.length >= 4)).slice(0, MISSING_LETTER_WORDS);
    }

    protected showRound(round: number) {
        const letters = [...this.words[round]];
        const gap = randomBelow(letters.length);
        this.missing = letters[gap];
        letters[gap] = '_';
        this.text(512, 380, upper(letters.join(' ')), 96);
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) !== this.missing) return this.miss(LOCK_MS.medium);
        this.roundWon();
    }
}

// 16. Tersten Yaz: kelimeyi sondan başa yaz.
export const REVERSE_WORDS = 5;

export class Reverse extends RoundGame {
    protected readonly rounds = REVERSE_WORDS;
    private words: string[] = [];
    private target = '';
    private position = 0;
    private typed!: GameObjects.Text;

    constructor() {
        super('Reverse', 'TERSTEN YAZ', `Kelimeyi son harfinden başlayarak yaz.\n${REVERSE_WORDS} kelime.`);
    }

    protected prepareRounds() {
        this.words = shuffle(WORDS).slice(0, REVERSE_WORDS);
    }

    protected showRound(round: number) {
        const word = this.words[round];
        this.target = [...word].reverse().join('');
        this.position = 0;
        this.text(512, 300, upper(word), 96, '#ffd166');
        this.typed = this.text(512, 480, '_', 96, '#6bd36b');
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) !== this.target[this.position]) return this.slip();
        this.position++;
        this.typed.setText(upper(this.target.slice(0, this.position)));
        if (this.position === this.target.length) this.roundWon();
    }
}
