// PROTOTİP: Bir fonksiyonun çok sık çağrılmasını engelleyen sarmalayıcı. Ağ ve ekran kodu yok.

import type { Ms } from './domain.ts';

/**
 * send en fazla everyMs milisaniyede bir çalışır. Sınırın içinde gelen çağrılardan yalnızca sonuncusu, sınır
 * dolunca yollanır; aradakiler düşer.
 */
export function throttle(send: (value: number) => void, everyMs: Ms) {
    let lastSent = 0;
    let waiting: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    return (value: number) => {
        const sinceLast = Date.now() - lastSent;
        if (sinceLast >= everyMs && !timer) {
            lastSent = Date.now();
            return send(value);
        }
        waiting = value;
        timer ??= setTimeout(
            () => {
                timer = null;
                lastSent = Date.now();
                if (waiting !== null) send(waiting);
                waiting = null;
            },
            Math.max(0, everyMs - sinceLast)
        );
    };
}
