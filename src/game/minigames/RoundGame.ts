// Turlardan oluşan Mini Oyunların ortak tur döngüsü (soru soru, kelime kelime, platform platform).

import { MiniGame } from './MiniGame.ts';

/** Turun rastgelelik dizisinin adı (randomFor); aynı tur her Takımda aynı diziyi alır. */
export const roundPart = (round: number) => `round:${round}`;

/**
 * Turlardan oluşan Mini Oyun. Her tur önceki turun nesnelerini silip ekranı baştan kurar (showRound); oyun bir turu
 * kazanınca roundWon() çağırır. Son tur kazanılınca Mini Oyun biter.
 */
export abstract class RoundGame extends MiniGame {
    private round = 0;

    /** Kazanılması gereken tur sayısı. */
    protected abstract readonly rounds: number;

    /** Turun ekranını kurar; önceki turun nesneleri silinmiştir. @param round 0'dan başlayan tur sırası */
    protected abstract showRound(round: number): void;

    /** Koşu başında, ilk turdan önce bir kez: bütün turların kullandığı alanları kur (ör. turların kelimeleri). */
    protected prepareRounds(): void {}

    protected begin() {
        this.round = 0;
        this.prepareRounds();
        this.startRound();
    }

    /** Tur kazanıldı: son tursa Mini Oyun biter, değilse sonraki tur başlar. */
    protected roundWon() {
        this.round++;
        if (this.round >= this.rounds) this.win();
        else this.startRound();
    }

    /** Aynı turu baştan kurar (ör. yanlış cevaptan sonra yeni soru); tur sayılmaz. */
    protected retryRound() {
        this.startAttempt();
    }

    // Her tur kendi dizisini alır: bir turda yanlıştan sonra yeni soru çekilse de (retryRound) sonraki turlar
    // bütün Takımlarda aynı kalır.
    private startRound() {
        this.random = this.randomFor(roundPart(this.round));
        this.startAttempt();
    }

    private startAttempt() {
        this.clear();
        this.progress(this.round, this.rounds);
        this.showRound(this.round);
    }
}
