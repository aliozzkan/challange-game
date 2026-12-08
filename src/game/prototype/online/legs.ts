// Sırası gelen Etap: bir Oyuncunun şu an hangi Etabı oynadığı. Maç ekranı, bot, Canlı Yayın ve Tepki kuralları aynı
// cevabı buradan alır. Ağ ya da ekran kodu yok (ADR 0001).

import type { MatchSnapshot, TeamRace } from './MatchState.ts';

/** token: o Etabın anahtarı (legToken); gameKey: Etabın Mini Oyununun sahne anahtarı. */
export type LegToPlay = { token: string; race: TeamRace; gameKey: string };

/**
 * Bir Etabın bütün Maçlar arasında tek anahtarı. Maç kimliğini içerir: art arda iki Maçta aynı Tur, Takım ve Etap
 * numarası farklı anahtar verir.
 */
export const legToken = (match: MatchSnapshot, race: Pick<TeamRace, 'teamId' | 'leg'>) =>
    `${match.id}:${match.round}:${race.teamId}:${race.leg}`;

/** Yarış sürüyor ve elenmemiş bir Takımın sırası bu Oyuncuda mı (o an bir Etabın Mini Oyununu oynuyor mu)? */
export function isRunning (match: MatchSnapshot | null, playerId: string): boolean {
    return runningRace(match, playerId) !== null;
}

/**
 * Bu Oyuncunun şimdi açması gereken Etap; sırası değilse null.
 * @param lastFinished Bu cihazda en son bitirilen Etabın anahtarı. Etap bitince Oda Sahibinin onayı gelene kadar
 *   sıra hâlâ bu Oyuncuda görünür; o Etap ikinci kez açılmasın diye atlanır.
 */
export function legToPlayNow (match: MatchSnapshot | null, myId: string, lastFinished: string): LegToPlay | null {
    const race = runningRace(match, myId);
    if (!match || !race) return null;
    const token = legToken(match, race);
    if (token === lastFinished) return null;
    return { token, race, gameKey: match.games[race.leg] };
}

function runningRace (match: MatchSnapshot | null, playerId: string): TeamRace | null {
    if (match?.phase !== 'racing') return null;
    return match.races.find(race => race.runner === playerId && !race.out) ?? null;
}
