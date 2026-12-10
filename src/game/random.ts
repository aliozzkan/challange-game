// Ortak rastgelelik yardımcıları. Phaser'sız; Mini Oyunlar, Oda ve Maç durumu ve botlar kullanır.

/** Rastgelelik kaynağı: Math.random gibi [0, 1) aralığında bir sayı döndürür. Testler sabit bir kaynak verir. */
export type Random = () => number;

/** 0 ile n - 1 arasında (ikisi dahil) rastgele bir tam sayı. */
export function randomBelow(n: number, random: Random = Math.random): number {
    return Math.floor(random() * n);
}

/** Listeden rastgele bir eleman. Liste boş olmamalı. */
export function pick<T>(list: readonly T[], random: Random = Math.random): T {
    return list[randomBelow(list.length, random)];
}

/** Listenin karıştırılmış bir kopyası (Fisher–Yates); verilen liste değişmez. */
export function shuffle<T>(list: readonly T[], random: Random = Math.random): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = randomBelow(i + 1, random);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

/** Rastgele dizinin tohumu: 32 bitlik işaretsiz bir tam sayı. */
export type Seed = number;

/** 32 bitlik işaretsiz tam sayıların sayısı. */
const UINT32_RANGE = 0x1_0000_0000;
/** Bir Seed'in alabileceği değer sayısı; rastgele tohum randomBelow(SEED_RANGE) ile seçilir. */
export const SEED_RANGE = UINT32_RANGE;

// mulberry32 ve FNV-1a'nın yayımlanmış sabitleri; değiştirilirse aynı tohum başka bir dizi verir.
const MULBERRY_INCREMENT = 0x6d2b79f5;
const MULBERRY_SHIFT_A = 15;
const MULBERRY_SHIFT_B = 7;
const MULBERRY_SHIFT_C = 14;
const MULBERRY_ODD = 61;
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * Tohumdan üretilen rastgelelik kaynağı (mulberry32): aynı tohum her cihazda aynı diziyi verir. Aynı Etabı oynayan
 * Takımlar aynı soru ve engel dizisini bununla görür (GLOSSARY: Etap).
 */
export function seededRandom(seed: Seed): Random {
    let state = seed >>> 0;
    return () => {
        state = (state + MULBERRY_INCREMENT) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> MULBERRY_SHIFT_A), t | 1);
        t ^= t + Math.imul(t ^ (t >>> MULBERRY_SHIFT_B), t | MULBERRY_ODD);
        return ((t ^ (t >>> MULBERRY_SHIFT_C)) >>> 0) / UINT32_RANGE;
    };
}

/** Yazıdan bir tohum (FNV-1a özeti): aynı yazı her cihazda aynı tohumu verir. */
export function seedFrom(text: string): Seed {
    let hash = FNV_OFFSET;
    for (let i = 0; i < text.length; i++) {
        hash = Math.imul(hash ^ text.charCodeAt(i), FNV_PRIME);
    }
    return hash >>> 0;
}
