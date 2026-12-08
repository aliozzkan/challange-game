// PROTOTİP: Mini Oyunun ne zaman başladığına dair kurallar; Phaser'sız, test edilir.

import { MS_PER_SECOND } from './frameStep.ts';

/** count: kural kartında kalan saniye gösterilir. wait: kart yok, ekran açılıyor. start: oyun şimdi başlar. */
export type CountdownStep = { kind: 'count'; secondsLeft: number } | { kind: 'wait' } | { kind: 'start' };

/** Maç Etabının açılışı: Mini Oyun açıldıktan sonra ne zaman başlar, o arada kartta ne yazar. */
export class LegCountdown {
    private readonly startsAt: number;
    private readonly hasCountdown: boolean;

    /**
     * @param countdownMs 0: Turun ilk Etabı; geri sayım Tur Açılışında yapıldı.
     * @param fadeMs geri sayımsız açılışta da oyun, ekran açılma geçişi bitince başlar.
     * @param openedAt Mini Oyunun açıldığı an; step() ile aynı saatte.
     */
    constructor(countdownMs: number, fadeMs: number, openedAt: number) {
        this.hasCountdown = countdownMs > 0;
        this.startsAt = openedAt + (this.hasCountdown ? countdownMs : fadeMs);
    }

    /** Oyun başlayana kadar her kare sorulur. */
    step(now: number): CountdownStep {
        const msLeft = this.startsAt - now;
        if (msLeft <= 0) return { kind: 'start' };
        if (!this.hasCountdown) return { kind: 'wait' };
        return { kind: 'count', secondsLeft: Math.ceil(msLeft / MS_PER_SECOND) };
    }

    /** Geri sayımsız açılışta oyun, Tur Açılışındaki BAŞLA'nın devamı olarak kısa bir BAŞLA ile açılır. */
    get flashesGo() {
        return !this.hasCountdown;
    }
}

/** Tek başına oynanan Mini Oyunun bitişinden sonra BOŞLUK'un yok sayıldığı süre. */
export const RESTART_GUARD_MS = 800;

/**
 * Tek başına oynarken (hazır kartında ya da bitişten sonra) basılan tuş oyunu başlatır mı? Yalnızca BOŞLUK, basılı
 * tutulmadan. Bitişten hemen sonraki BOŞLUK yok sayılır: tuşa abanırken oyun kendiliğinden yeniden başlamasın.
 * @param msSinceFinish son bitişten bu yana geçen süre; oyun henüz hiç bitmediyse Infinity.
 */
export function startsRun(press: { key: string; repeat: boolean }, msSinceFinish: number) {
    return press.key === ' ' && !press.repeat && msSinceFinish > RESTART_GUARD_MS;
}
