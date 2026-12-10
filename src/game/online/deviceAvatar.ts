// Bu cihazda seçilen Avatar. Oyuncu bir sonraki ziyarette aynı Avatarla gelir.

import { randomBelow } from '../random.ts';
import { AVATAR_COUNT, isAvatar } from './avatars.ts';

const AVATAR_KEY = 'challange-race-avatar';

/** Bu cihazda seçilmiş Avatar; ilk ziyarette rastgele bir Avatar seçilir ve hatırlanır. */
export function loadOrCreateAvatar(): number {
    try {
        const stored = localStorage.getItem(AVATAR_KEY);
        if (stored !== null && isAvatar(Number(stored))) return Number(stored);
    } catch {
        /* localStorage yoksa her seferinde rastgele */
    }
    const picked = randomBelow(AVATAR_COUNT, Math.random);
    saveAvatar(picked);
    return picked;
}

export function saveAvatar(value: number) {
    try {
        localStorage.setItem(AVATAR_KEY, String(value));
    } catch {
        /* yalnızca bu oturumda */
    }
}
