// Nabız. Oda Sahibi ile Oyuncular birbirine düzenli olarak "buradayım" der. Sekmesi kapanan ya da
// interneti kesilen bir Oyuncu veda edemez; ondan bir süre ses gelmezse kopmuş sayılır. Ağ kodu yok: yoklamayı ve
// kopmayı Room.ts'in verdiği fonksiyonlar yapar; zamanlayıcı ve saat de dışarıdan verilir.

import type { Ms, PlayerId } from './domain.ts';

export const PING_EVERY_MS: Ms = 2000;
export const SILENT_AFTER_MS: Ms = 8000;

/** run'ı her ms milisaniyede bir çağırır; dönen fonksiyon durdurur. */
export type Repeat = (ms: Ms, run: () => void) => () => void;

/**
 * ping: eşe "buradayım" yollar. silent: eşten SILENT_AFTER_MS'den uzun süredir ses gelmedi.
 * repeat: zamanlayıcı. now: şimdiki an (epoch ms).
 */
export type HeartbeatOptions = {
    ping: (peer: PlayerId) => void;
    silent: (peer: PlayerId) => void;
    repeat: Repeat;
    now: () => Ms;
};

/** Her PING_EVERY_MS'de izlenen eşleri yoklar; sesi kesilen eşi bırakır ve silent ile bildirir. stop() ile durur. */
export class Heartbeat {
    private readonly lastHeard = new Map<PlayerId, Ms>();
    private readonly options: HeartbeatOptions;
    private readonly stopPulse: () => void;

    constructor(options: HeartbeatOptions) {
        this.options = options;
        this.stopPulse = options.repeat(PING_EVERY_MS, () => this.beat());
    }

    /** Eşi izlemeye başlar; sesi şimdi gelmiş sayılır. */
    watch(peer: PlayerId) {
        this.lastHeard.set(peer, this.options.now());
    }

    /** Eşten ses geldi. İzlenmeyen eş yok sayılır. */
    heard(peer: PlayerId) {
        if (this.lastHeard.has(peer)) this.watch(peer);
    }

    forget(peer: PlayerId) {
        this.lastHeard.delete(peer);
    }

    stop() {
        this.stopPulse();
    }

    private beat() {
        const now = this.options.now();
        this.lastHeard.forEach((time, peer) => {
            if (now - time <= SILENT_AFTER_MS) return this.options.ping(peer);
            this.forget(peer);
            this.options.silent(peer);
        });
    }
}
