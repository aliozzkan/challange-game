// Sırası gelen Etap: bir Oyuncunun şu an hangi Etabı oynadığı. Maç ekranı, bot, Canlı Yayın ve Tepki kuralları aynı
// cevabı buradan alır. Ağ ya da ekran kodu yok (ADR 0001).

import type { MatchSnapshot, TeamRace } from './MatchState.ts';
import type { PlayerId } from './domain.ts';
import { seedFrom, type Seed } from '../random.ts';

export type LegToPlay = {
    /** O Etabın anahtarı (legToken). */
    token: string;
    race: TeamRace;
    /** Etabın Mini Oyununun sahne anahtarı. */
    gameKey: string;
    /** Mini Oyunun soru ve engel dizisinin tohumu (legSeed). */
    seed: Seed;
};

/**
 * Bir Etabın bütün Maçlar arasında tek anahtarı. Maç kimliğini içerir: art arda iki Maçta aynı Tur, Takım ve Etap
 * numarası farklı anahtar verir.
 */
export const legToken = (match: MatchSnapshot, race: Pick<TeamRace, 'teamId' | 'leg'>) =>
    `${match.id}:${match.round}:${race.teamId}:${race.leg}`;

/**
 * Etabın Mini Oyununun tohumu. Takımı içermez: aynı Etapta bütün Takımlar aynı soru ve engel dizisini görür
 * (GLOSSARY: Etap). Maç kimliğini Oda Sahibi verdiği için tohum da onun kararıdır (ADR 0001).
 */
export const legSeed = (match: MatchSnapshot, leg: number) => seedFrom(`${match.id}:${match.round}:${leg}`);

/** Yarış sürüyor ve elenmemiş bir Takımın sırası bu Oyuncuda mı (o an bir Etabın Mini Oyununu oynuyor mu)? */
export function isRunning(match: MatchSnapshot | null, playerId: PlayerId): boolean {
    return currentLeg(match, playerId) !== null;
}

/** Yarış sürüyorsa ve elenmemiş Takımının sırası bu Oyuncudaysa oynadığı Etap; değilse null. */
export function currentLeg(match: MatchSnapshot | null, playerId: PlayerId): LegToPlay | null {
    if (match?.phase !== 'racing') return null;
    const race = match.races.find(r => r.runner === playerId && !r.out);
    if (!race) return null;
    return { token: legToken(match, race), race, gameKey: match.games[race.leg], seed: legSeed(match, race.leg) };
}

/**
 * Bu Oyuncunun şimdi açması gereken Etap; sırası değilse null.
 * @param lastFinished Bu cihazda en son bitirilen Etabın anahtarı. Etap bitince Oda Sahibinin onayı gelene kadar
 *   sıra hâlâ bu Oyuncuda görünür; o Etap ikinci kez açılmasın diye atlanır.
 */
export function legToPlayNow(match: MatchSnapshot | null, myId: PlayerId, lastFinished: string): LegToPlay | null {
    const leg = currentLeg(match, myId);
    if (!leg || leg.token === lastFinished) return null;
    return leg;
}

/**
 * Takımın o Etabını kim oynadı, oynuyor ya da oynayacak. Biten Etabı bitiren Oyuncu (Devir olmadıysa sıradaki
 * değil), süren Etabı sırası gelen Oyuncu (sıradaki bağlı değilse başkası), gelecek Etabı Etap sırasındaki Oyuncu.
 */
export function playerOfLeg(match: MatchSnapshot, race: TeamRace, leg: number): PlayerId {
    if (leg < race.leg) {
        const finished = match.legs.find(record => record.leg === leg && record.teamId === race.teamId);
        return finished?.player ?? race.order[leg];
    }
    const running = leg === race.leg && match.phase === 'racing' && !race.out;
    return running ? race.runner : race.order[leg];
}
