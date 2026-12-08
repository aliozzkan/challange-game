// PROTOTİP: Hızlı Yazma Mini Oyununun kuralları.
// Stroop'ta olduğu gibi burada da Phaser yok: yalnızca metni üretir,
// basılan harfin doğru olup olmadığına karar verir ve ilerlemeyi tutar.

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
export function isCharacterKey(key: string): boolean {
    return key.length === 1;
}

export class TypingRules {
    readonly text: string;
    /** Sıradaki yazılacak harfin yeri. */
    position = 0;
    mistakeCount = 0;

    constructor(
        wordCount = 14,
        private random: () => number = Math.random
    ) {
        this.text = this.pickWords(wordCount).join(' ');
    }

    get isFinished(): boolean {
        return this.position >= this.text.length;
    }

    get expectedChar(): string {
        return this.text[this.position];
    }

    /**
     * Oyuncu bir tuşa bastığında çağrılır. Mini Oyunda başarısız olunmaz:
     * yanlış harf yalnızca sayılır ve imleç ilerlemez; doğru harfi basana kadar aynı yerde kalınır.
     */
    type(key: string): 'correct' | 'wrong' | 'ignored' {
        if (this.isFinished) return 'ignored';
        if (!isCharacterKey(key)) return 'ignored';

        // Büyük/küçük harf fark etmesin. 'tr' sayesinde "I" → "ı", "İ" → "i" doğru çevrilir.
        if (key.toLocaleLowerCase('tr') !== this.expectedChar) {
            this.mistakeCount++;
            return 'wrong';
        }

        this.position++;
        return 'correct';
    }

    // Havuzu karıştırıp baştan `count` kelime alıyoruz; böylece bir oyunda hiçbir kelime tekrar etmez.
    private pickWords(count: number): string[] {
        const pool = [...WORDS];
        // Fisher–Yates karıştırma.
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(this.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        return pool.slice(0, count);
    }
}
