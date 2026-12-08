// PROTOTİP: Stroop Mini Oyununun kuralları.
// Bu dosyada Phaser yok. Ekrana hiçbir şey çizmez, yalnızca "oyunun beyni"dir:
// soruyu üretir, cevabın doğru olup olmadığına karar verir, ilerlemeyi sayar.

export const STROOP_COLORS = ['KIRMIZI', 'MAVİ', 'YEŞİL', 'SARI'] as const;
export type StroopColor = (typeof STROOP_COLORS)[number];

/** Oyuncuya neyi seçmesi gerektiği söylenir: yazının anlamını mı, yazının boyandığı rengi mi? */
export type AskFor = 'YAZI' | 'RENK';

export interface StroopQuestion {
    /** Ekranda yazan kelime, örneğin "MAVİ". */
    word: StroopColor;
    /** Kelimenin boyandığı renk, örneğin kırmızı. */
    ink: StroopColor;
    askFor: AskFor;
}

export class StroopRules {
    correctCount = 0;
    mistakeCount = 0;
    current: StroopQuestion;

    constructor(
        readonly targetCorrect = 6,
        private random: () => number = Math.random
    ) {
        this.current = this.nextQuestion();
    }

    get isFinished(): boolean {
        return this.correctCount >= this.targetCorrect;
    }

    /**
     * Oyuncu bir renge bastığında çağrılır. Mini Oyunda başarısız olunmaz:
     * yanlış cevap yalnızca sayılır, oyuncu aynı soruda kalır.
     */
    answer(choice: StroopColor): 'correct' | 'wrong' {
        const expected = this.current.askFor === 'YAZI' ? this.current.word : this.current.ink;

        if (choice !== expected) {
            this.mistakeCount++;
            return 'wrong';
        }

        this.correctCount++;
        if (!this.isFinished) {
            this.current = this.nextQuestion();
        }
        return 'correct';
    }

    // Art arda aynı soru gelmesin; yoksa oyuncu cevabının sayılmadığını sanar.
    private nextQuestion(): StroopQuestion {
        const previous = this.current as StroopQuestion | undefined;
        let next = this.randomQuestion();
        while (
            previous &&
            next.word === previous.word &&
            next.ink === previous.ink &&
            next.askFor === previous.askFor
        ) {
            next = this.randomQuestion();
        }
        return next;
    }

    private randomQuestion(): StroopQuestion {
        const word = this.pick(STROOP_COLORS);
        // Kelime ile rengi hiçbir zaman aynı yapmıyoruz; Stroop'u zor yapan bu çakışma.
        const ink = this.pick(STROOP_COLORS.filter(c => c !== word));
        const askFor: AskFor = this.random() < 0.5 ? 'YAZI' : 'RENK';
        return { word, ink, askFor };
    }

    private pick<T>(items: readonly T[]): T {
        return items[Math.floor(this.random() * items.length)];
    }
}
