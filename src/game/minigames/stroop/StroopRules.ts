// PROTOTİP: Stroop Mini Oyununun kuralları.
// Bu dosyada Phaser yok. Ekrana hiçbir şey çizmez, yalnızca "oyunun beyni"dir:
// soruyu üretir, cevabın doğru olup olmadığına karar verir, ilerlemeyi sayar.

import { pick, type Random } from '../../random.ts';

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

/** Stroop'u bitirmek için gereken doğru cevap sayısı. */
export const STROOP_TARGET_CORRECT = 6;
const ASK_FOR_TEXT_CHANCE = 0.5;

export class StroopRules {
    private correct = 0;
    private question: StroopQuestion;

    constructor(
        readonly targetCorrect = STROOP_TARGET_CORRECT,
        private readonly random: Random = Math.random
    ) {
        this.question = this.nextQuestion();
    }

    get correctCount(): number {
        return this.correct;
    }

    get current(): StroopQuestion {
        return this.question;
    }

    get isFinished(): boolean {
        return this.correct >= this.targetCorrect;
    }

    /**
     * Oyuncu bir renge bastığında çağrılır. Mini Oyunda başarısız olunmaz:
     * yanlış cevapta oyuncu aynı soruda kalır.
     */
    answer(choice: StroopColor): 'correct' | 'wrong' {
        const expected = this.question.askFor === 'YAZI' ? this.question.word : this.question.ink;
        if (choice !== expected) return 'wrong';

        this.correct++;
        if (!this.isFinished) {
            this.question = this.nextQuestion();
        }
        return 'correct';
    }

    // Art arda aynı soru gelmesin; yoksa oyuncu cevabının sayılmadığını sanar.
    private nextQuestion(): StroopQuestion {
        const previous = this.question as StroopQuestion | undefined;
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
        const word = pick(STROOP_COLORS, this.random);
        // Kelime ile rengi hiçbir zaman aynı yapmıyoruz; Stroop'u zor yapan bu çakışma.
        const otherColors = STROOP_COLORS.filter(c => c !== word);
        const ink = pick(otherColors, this.random);
        const askFor: AskFor = this.random() < ASK_FOR_TEXT_CHANCE ? 'YAZI' : 'RENK';
        return { word, ink, askFor };
    }
}
