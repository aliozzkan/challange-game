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
