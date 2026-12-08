// Takımların Sayıya göre sırası: Skor Tablosu ve Maç sonu podyumu. Ağ ya da ekran kodu yok (ADR 0001).

import type { MatchSnapshot } from './MatchState.ts';
import type { Score, TeamId } from './domain.ts';

/** Skor Tablosu sırası: çok Sayıdan aza, eşit Sayıda Takım sırası (id). */
export const standings = (scores: Record<TeamId, Score>, teamIds: TeamId[]): TeamId[] =>
    [...teamIds].sort((a, b) => scores[b] - scores[a] || a - b);

/**
 * Podyum sırası: Maçı alan Takım birinci, diğerleri Skor Tablosu sırasında. Diğer Takımlar Odadan ayrıldıysa Maçı
 * alan Takımın Sayısı daha az olabilir; Skor Tablosu onu yine Sayısına göre sıralar.
 */
export function podium(match: Pick<MatchSnapshot, 'scores' | 'winner'>, teamIds: TeamId[]): TeamId[] {
    const others = standings(
        match.scores,
        teamIds.filter(teamId => teamId !== match.winner)
    );
    return match.winner !== null && teamIds.includes(match.winner) ? [match.winner, ...others] : others;
}
