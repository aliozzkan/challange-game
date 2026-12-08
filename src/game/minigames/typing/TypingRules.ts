// PROTOTİP: Hızlı Yazma Mini Oyununun kuralları.
// Stroop'ta olduğu gibi burada da Phaser yok: yalnızca metni üretir,
// basılan harfin doğru olup olmadığına karar verir ve ilerlemeyi tutar.

import { shuffle, type Random } from '../../random.ts';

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
    'dağ',
    'köprü',
    'kedi',
    'kuş',
    'yıldız',
    'şehir',
    'orman',
    'nehir',
    'bahçe',
    'pencere',
    'yol',
    'ışık',
    'bardak'
];

/**
 * Harf, rakam ya da boşluk gibi yazı üreten bir tuş mu?
 * Shift, Enter gibi tuşların adı birden uzundur ("Shift").
 */
const WORD_COUNT = 14;

export function isCharacterKey(key: string): boolean {
    return key.length === 1;
}

export class TypingRules {
    readonly text: string;
    private cursor = 0;

    constructor(wordCount = WORD_COUNT, random: Random = Math.random) {
        // Havuzu karıştırıp baştan wordCount kelime alıyoruz; böylece bir oyunda hiçbir kelime tekrar etmez.
        this.text = shuffle(WORDS, random).slice(0, wordCount).join(' ');
    }

    /** Sıradaki yazılacak harfin yeri. */
    get position(): number {
        return this.cursor;
    }

    get isFinished(): boolean {
        return this.cursor >= this.text.length;
    }

    get expectedChar(): string {
        return this.text[this.cursor];
    }

    /**
     * Oyuncu bir tuşa bastığında çağrılır. Mini Oyunda başarısız olunmaz:
     * yanlış harfte imleç ilerlemez; doğru harfi basana kadar aynı yerde kalınır.
     */
    type(key: string): 'correct' | 'wrong' | 'ignored' {
        if (this.isFinished) return 'ignored';
        if (!isCharacterKey(key)) return 'ignored';

        // Büyük/küçük harf fark etmesin. 'tr' sayesinde "I" → "ı", "İ" → "i" doğru çevrilir.
        if (key.toLocaleLowerCase('tr') !== this.expectedChar) return 'wrong';

        this.cursor++;
        return 'correct';
    }
}
