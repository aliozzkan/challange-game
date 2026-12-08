// PROTOTİP: Nabız. Oda Sahibi ile Oyuncular birbirine düzenli olarak "buradayım" der. Sekmesi kapanan ya da
// interneti kesilen bir Oyuncu veda edemez; ondan bir süre ses gelmezse kopmuş sayılır. Ağ kodu yok: yoklamayı ve
// kopmayı Room.ts'in verdiği fonksiyonlar yapar.

import type { Ms, PlayerId } from './domain.ts';

export const PING_EVERY_MS: Ms = 2000;
export const SILENT_AFTER_MS: Ms = 8000;

/** ping: eşe "buradayım" yollar. silent: eşten SILENT_AFTER_MS'den uzun süredir ses gelmedi. */
export type HeartbeatOptions = { ping: (peer: PlayerId) => void; silent: (peer: PlayerId) => void };

/** Her PING_EVERY_MS'de izlenen eşleri yoklar; sesi kesilen eşi bırakır ve silent ile bildirir. stop() ile durur. */
export class Heartbeat {
    private readonly lastHeard = new Map<PlayerId, Ms>();
    private readonly pulse = setInterval(() => this.beat(), PING_EVERY_MS);

    constructor(private readonly options: HeartbeatOptions) {}

    /** Eşi izlemeye başlar; sesi şimdi gelmiş sayılır. */
    watch(peer: PlayerId) {
        this.lastHeard.set(peer, Date.now());
    }

    /** Eşten ses geldi. İzlenmeyen eş yok sayılır. */
    heard(peer: PlayerId) {
        if (this.lastHeard.has(peer)) this.watch(peer);
    }

    forget(peer: PlayerId) {
        this.lastHeard.delete(peer);
    }

    stop() {
        clearInterval(this.pulse);
    }

    private beat() {
        this.lastHeard.forEach((time, peer) => {
            if (Date.now() - time <= SILENT_AFTER_MS) return this.options.ping(peer);
            this.forget(peer);
            this.options.silent(peer);
        });
    }
}
