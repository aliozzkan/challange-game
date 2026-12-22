// Kalan Maç Süresinin ekranda yazılışı.

import type { Ms } from './domain.ts';

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const TWO_DIGITS = 2;

/** "Kalan 4:05"; Maç Süresi kapalıysa ya da Maç bittiyse boş. */
export function matchTimeText(matchEndsAt: Ms | null, now: Ms): string {
    if (matchEndsAt === null) return '';
    const seconds = Math.ceil(Math.max(0, matchEndsAt - now) / MS_PER_SECOND);
    const mm = Math.floor(seconds / SECONDS_PER_MINUTE);
    const ss = String(seconds % SECONDS_PER_MINUTE).padStart(TWO_DIGITS, '0');
    return `Kalan ${mm}:${ss}`;
}
