// Takımların Sayıya göre sırası: Skor Tablosu ve Maç sonu podyumu. Ağ ya da ekran kodu yok (ADR 0001).

import type { MatchSnapshot } from './MatchState.ts';

/** Skor Tablosu sırası: çok Sayıdan aza, eşit Sayıda Takım sırası (id). scores: Takım id'si → Sayı. */
export const standings = (scores: Record<number, number>, teamIds: number[]): number[] =>
    [...teamIds].sort((a, b) => scores[b] - scores[a] || a - b);

/**
 * Podyum sırası: Maçı alan Takım birinci, diğerleri Skor Tablosu sırasında. Diğer Takımlar Odadan ayrıldıysa Maçı
 * alan Takımın Sayısı daha az olabilir; Skor Tablosu onu yine Sayısına göre sıralar.
 */
export function podium(match: Pick<MatchSnapshot, 'scores' | 'winner'>, teamIds: number[]): number[] {
    const others = standings(
        match.scores,
        teamIds.filter(teamId => teamId !== match.winner)
    );
    return match.winner !== null && teamIds.includes(match.winner) ? [match.winner, ...others] : others;
}
