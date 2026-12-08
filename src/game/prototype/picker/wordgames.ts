// PROTOTİP: Kelime oyunları (14–17).

import { GameObjects } from 'phaser';
import { MiniGame, randomBelow, shuffle } from './MiniGame.ts';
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
const HINT_AFTER_MS = 4000;

export class Anagram extends MiniGame {
    private words: string[] = [];
    private round = 0;
    private word = '';
    private position = 0;
    private lastAdvance = 0;
    private slots: GameObjects.Text[] = [];

    constructor() {
        super(
            'Anagram',
            'KARIŞIK HARFLER',
            'Harfleri karışık kelimeyi doğru sırayla yaz.\n4 saniye takılırsan bir harf açılır.\n4 kelime.'
        );
    }

    protected begin() {
        this.words = shuffle(WORDS.filter(w => w.length >= 5)).slice(0, 4);
        this.round = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.round, 4);
        this.word = this.words[this.round];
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
        if (this.position < this.word.length) return;
        if (++this.round >= 4) this.win();
        else this.next();
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) === this.word[this.position]) return this.advance();
        this.mistakes++;
        this.cameras.main.shake(80, 0.004);
    }

    protected tick() {
        if (this.playing && this.time.now - this.lastAdvance > HINT_AFTER_MS) this.advance();
    }
}

// 15. Eksik Harf: kelimedeki boşluğa gelen harfe bas.
export class MissingLetter extends MiniGame {
    private words: string[] = [];
    private round = 0;
    private missing = '';

    constructor() {
        super('MissingLetter', 'EKSİK HARF', 'Kelimedeki eksik harfe bas.\n8 kelime.');
    }

    protected begin() {
        this.words = shuffle(WORDS.filter(w => w.length >= 4)).slice(0, 8);
        this.round = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.round, 8);
        const letters = [...this.words[this.round]];
        const gap = randomBelow(letters.length);
        this.missing = letters[gap];
        letters[gap] = '_';
        this.text(512, 380, upper(letters.join(' ')), 96);
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) !== this.missing) return this.miss(500);
        if (++this.round >= 8) this.win();
        else this.next();
    }
}

// 16. Tersten Yaz: kelimeyi sondan başa yaz.
export class Reverse extends MiniGame {
    private words: string[] = [];
    private round = 0;
    private target = '';
    private position = 0;
    private typed!: GameObjects.Text;

    constructor() {
        super('Reverse', 'TERSTEN YAZ', 'Kelimeyi son harfinden başlayarak yaz.\n5 kelime.');
    }

    protected begin() {
        this.words = shuffle(WORDS).slice(0, 5);
        this.round = 0;
        this.next();
    }

    private next() {
        this.clear();
        this.progress(this.round, 5);
        const word = this.words[this.round];
        this.target = [...word].reverse().join('');
        this.position = 0;
        this.text(512, 300, upper(word), 96, '#ffd166');
        this.typed = this.text(512, 480, '_', 96, '#6bd36b');
    }

    protected onKey(key: string) {
        if (!isCharacterKey(key)) return;
        if (lower(key) !== this.target[this.position]) {
            this.mistakes++;
            this.cameras.main.shake(80, 0.004);
            return;
        }
        this.position++;
        this.typed.setText(upper(this.target.slice(0, this.position)));
        if (this.position < this.target.length) return;
        if (++this.round >= 5) this.win();
        else this.next();
    }
}
