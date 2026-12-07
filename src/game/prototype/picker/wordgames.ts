// PROTOTİP: Kelime oyunları (14–17).

import { GameObjects } from 'phaser';
import { BOX, MiniGame, rnd, shuffle } from './MiniGame';

const WORDS = [
    'elma', 'kitap', 'deniz', 'bulut', 'kalem', 'araba', 'masa', 'güneş', 'kapı', 'ağaç', 'çiçek', 'köprü',
    'kedi', 'yıldız', 'şehir', 'orman', 'nehir', 'bahçe', 'pencere', 'ışık', 'bardak'
];
// Gerçek kelimeye benzeyen uydurma kelimeler.
const FAKES = [
    'kipat', 'dezin', 'butul', 'abara', 'güşen', 'çikeç', 'körpü', 'yızdıl', 'şihir', 'omran',
    'nihar', 'baçhe', 'bardap', 'pencire', 'elmo', 'kedu', 'ışak'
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

    constructor () {
        super('Anagram', 'KARIŞIK HARFLER', 'Harfleri karışık kelimeyi doğru sırayla yaz.\n4 saniye takılırsan bir harf açılır.\n4 kelime.');
    }

    protected begin () {
        this.words = shuffle(WORDS.filter(w => w.length >= 5)).slice(0, 4);
        this.round = 0;
        this.next();
    }

    private next () {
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

    private advance () {
        this.slots[this.position].setText(upper(this.word[this.position])).setColor('#6bd36b');
        this.position++;
        this.lastAdvance = this.time.now;
        if (this.position < this.word.length) return;
        if (++this.round >= 4) this.win(); else this.next();
    }

    protected onKey (key: string) {
        if (key.length !== 1) return;   // Shift, Enter gibi tuşlar tek karakter değildir
        if (lower(key) === this.word[this.position]) return this.advance();
        this.mistakes++;
        this.cameras.main.shake(80, 0.004);
    }

    protected tick () {
        if (this.playing && this.time.now - this.lastAdvance > HINT_AFTER_MS) this.advance();
    }
}

// 15. Eksik Harf: kelimedeki boşluğa gelen harfe bas.
export class MissingLetter extends MiniGame {
    private words: string[] = [];
    private round = 0;
    private missing = '';

    constructor () {
        super('MissingLetter', 'EKSİK HARF', 'Kelimedeki eksik harfe bas.\n8 kelime.');
    }

    protected begin () {
        this.words = shuffle(WORDS.filter(w => w.length >= 4)).slice(0, 8);
        this.round = 0;
        this.next();
    }

    private next () {
        this.clear();
        this.progress(this.round, 8);
        const letters = [...this.words[this.round]];
        const gap = rnd(letters.length);
        this.missing = letters[gap];
        letters[gap] = '_';
        this.text(512, 380, upper(letters.join(' ')), 96);
    }

    protected onKey (key: string) {
        if (key.length !== 1) return;
        if (lower(key) !== this.missing) return this.miss(500);
        if (++this.round >= 8) this.win(); else this.next();
    }
}

// 16. Tersten Yaz: kelimeyi sondan başa yaz.
export class Reverse extends MiniGame {
    private words: string[] = [];
    private round = 0;
    private target = '';
    private position = 0;
    private typed!: GameObjects.Text;

    constructor () {
        super('Reverse', 'TERSTEN YAZ', 'Kelimeyi son harfinden başlayarak yaz.\n5 kelime.');
    }

    protected begin () {
        this.words = shuffle(WORDS).slice(0, 5);
        this.round = 0;
        this.next();
    }

    private next () {
        this.clear();
        this.progress(this.round, 5);
        const word = this.words[this.round];
        this.target = [...word].reverse().join('');
        this.position = 0;
        this.text(512, 300, upper(word), 96, '#ffd166');
        this.typed = this.text(512, 480, '_', 96, '#6bd36b');
    }

    protected onKey (key: string) {
        if (key.length !== 1) return;
        if (lower(key) !== this.target[this.position]) {
            this.mistakes++;
            this.cameras.main.shake(80, 0.004);
            return;
        }
        this.position++;
        this.typed.setText(upper(this.target.slice(0, this.position)));
        if (this.position < this.target.length) return;
        if (++this.round >= 5) this.win(); else this.next();
    }
}

// 17. Kelime mi, Değil mi?: gerçek kelime mi, uydurma mı?
export class RealOrFake extends MiniGame {
    private deck: { word: string; real: boolean }[] = [];
    private round = 0;

    constructor () {
        super('RealOrFake', 'KELİME Mİ, DEĞİL Mİ?', 'Kelime gerçekse ←, uydurmaysa → tuşuna bas\nya da tıkla. 10 kelime.');
    }

    protected begin () {
        this.deck = shuffle([
            ...shuffle(WORDS).slice(0, 5).map(word => ({ word, real: true })),
            ...shuffle(FAKES).slice(0, 5).map(word => ({ word, real: false }))
        ]);
        this.round = 0;
        this.next();
    }

    private next () {
        this.clear();
        this.progress(this.round, 10);
        this.text(512, 300, upper(this.deck[this.round].word), 96, '#ffd166');
        ['GERÇEK  [←]', 'UYDURMA  [→]'].forEach((label, i) => {
            const x = 322 + i * 380;
            const box = this.rect(x, 540, 340, 110, BOX);
            this.text(x, 540, label, 30);
            this.click(box, () => this.choose(i === 0));
        });
    }

    private choose (real: boolean) {
        if (real !== this.deck[this.round].real) return this.miss();
        if (++this.round >= 10) this.win(); else this.next();
    }

    protected onKey (key: string) {
        if (key === 'ArrowLeft') this.choose(true);
        if (key === 'ArrowRight') this.choose(false);
    }
}
