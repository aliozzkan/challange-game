// PROTOTİP: Maçın zamanlı adımları. Tur Açılışı bitince yarışı, Tur Sonu bitince yeni Turun Tur Açılışını başlatır.
// Süreleri Oda Sahibinin cihazı sayar (ADR 0001). Ağ kodu yok; zamanlayıcı dışarıdan verilir.

import { ROUND_END_MS, ROUND_INTRO_MS } from './MatchState.ts';
import type { Ms } from './domain.ts';
import type { RoomState } from './RoomState.ts';

/** run'ı ms milisaniye sonra bir kez çağırır. */
export type Schedule = (ms: Ms, run: () => void) => void;

/** schedule: zamanlayıcı. onChange: bir zamanlayıcı Odayı değiştirdiğinde çağrılır. */
export type MatchClockOptions = { schedule: Schedule; onChange: () => void };

export class MatchClock {
    private readonly schedule: Schedule;
    private readonly onChange: () => void;
    private lastScheduled: string | null = null;
    private phaseEndsAt: Ms = 0;

    constructor(
        private readonly room: RoomState,
        { schedule, onChange }: MatchClockOptions
    ) {
        this.schedule = schedule;
        this.onChange = onChange;
    }

    /**
     * Oda her değiştiğinde çağrılır. Süren Tur, Tur Açılışına ya da Tur Sonuna yeni girdiyse o aşamanın bitişini
     * kurar; her Turun her aşaması için tek zamanlayıcı kurulur. Zamanlayıcı çalıştığında Maç bitmiş ya da Tur
     * ilerlemişse hiçbir şey olmaz (RoundRef).
     * Süren Tur Açılışının ya da Tur Sonunun bitmesine kalan süreyi döner; Oda başka aşamadaysa null. Alıcılar bunu
     * kendi saatlerine çevirir: ara çubuğu ve 3-2-1 Oda Sahibinin zamanlayıcısıyla aynı anda biter.
     * @param now epoch milisaniye
     */
    sync(now: Ms): Ms | null {
        const round = this.room.currentRound;
        const phase = this.room.matchPhase;
        if (!round || (phase !== 'roundIntro' && phase !== 'roundOver')) return null;
        const key = `${round.match}/${round.round}/${phase}`;
        if (key !== this.lastScheduled) {
            this.lastScheduled = key;
            if (phase === 'roundIntro') this.after(now, ROUND_INTRO_MS, () => this.room.beginRace(round));
            else this.after(now, ROUND_END_MS, () => this.room.startNextRound(round));
        }
        return Math.max(0, this.phaseEndsAt - now);
    }

    private after(now: Ms, ms: Ms, step: () => boolean) {
        this.phaseEndsAt = now + ms;
        this.schedule(ms, () => {
            if (step()) this.onChange();
        });
    }
}
