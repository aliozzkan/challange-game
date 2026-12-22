// Maçın zamanlı adımları. Tur Açılışı bitince yarışı, Tur Sonu bitince yeni Turun Tur Açılışını başlatır.
// Süreleri Oda Sahibinin cihazı sayar (ADR 0001). Ağ kodu yok; zamanlayıcı dışarıdan verilir.

import { ROUND_END_MS, ROUND_INTRO_MS } from './MatchState.ts';
import type { Ms } from './domain.ts';
import type { RoomState } from './RoomState.ts';

const MS_PER_MINUTE: Ms = 60_000;

/** run'ı ms milisaniye sonra bir kez çağırır. */
export type Schedule = (ms: Ms, run: () => void) => void;

/** schedule: zamanlayıcı. onChange: bir zamanlayıcı Odayı değiştirdiğinde çağrılır. */
export type MatchClockOptions = { schedule: Schedule; onChange: () => void };

export class MatchClock {
    private readonly schedule: Schedule;
    private readonly onChange: () => void;
    private lastScheduled: string | null = null;
    private phaseEndsAt: Ms = 0;
    private timedMatch: string | null = null;
    private matchEndsAt: Ms | null = null;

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
        this.syncMatchTime(now);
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

    /**
     * Maç Süresine kalan süre; Maç Süresi kapalıysa, Maç bittiyse ya da Oda Lobideyse null. Maç Süresi Maç başlayınca
     * işlemeye başlar (Tur Açılışı ve Tur Sonu dahil).
     */
    matchMsLeft(now: Ms): Ms | null {
        if (this.matchEndsAt === null || this.room.matchPhase === null || this.room.matchPhase === 'matchOver')
            return null;
        return Math.max(0, this.matchEndsAt - now);
    }

    // Her Maç için tek zamanlayıcı kurulur; süre dolunca Maç timeUp ile biter ya da süren Tur bitince biter.
    private syncMatchTime(now: Ms) {
        const match = this.room.currentRound?.match ?? null;
        if (match === this.timedMatch) return;
        this.timedMatch = match;
        const minutes = this.room.matchDurationMin;
        this.matchEndsAt = match !== null && minutes !== null ? now + minutes * MS_PER_MINUTE : null;
        if (match === null || this.matchEndsAt === null) return;
        this.schedule(this.matchEndsAt - now, () => {
            if (this.room.timeUp(match)) this.onChange();
        });
    }

    private after(now: Ms, ms: Ms, step: () => boolean) {
        this.phaseEndsAt = now + ms;
        this.schedule(ms, () => {
            if (step()) this.onChange();
        });
    }
}
