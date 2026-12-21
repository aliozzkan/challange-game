// Oda ve Maç testlerinin ortak kurulumu. Rastgelelik sabittir: Etap sırası Takımdaki sırayla aynı kalır, Mini Oyunlar
// havuzun başından seçilir ve kimlikler sırayla verilir (id1, id2, ...).

import { MatchState, type RandomSources } from '../src/game/online/MatchState.ts';
import { RoomState } from '../src/game/online/RoomState.ts';

export const GAME_POOL = ['Stroop', 'Typing', 'Mash'];
// Karıştırmada j = floor(random * (i + 1)) = i olur: 1000 elemana kadar hiçbir eleman yer değiştirmez.
const KEEP_ORDER = 0.999;

/** Her çağrıda yeni bir kaynak: kimlik sayacı testler arasında paylaşılmaz. */
export function unshuffled(): RandomSources {
    let lastId = 0;
    return {
        random: () => KEEP_ORDER,
        newId: () => `id${++lastId}`
    };
}

/**
 * Takım başına Oyuncular (Kırmızı 0, Mavi 1, ...) ile kurulmuş Maç. online: bağlı Oyuncular; offline'dakiler Maç
 * başlarken bağlı değildir. Bir Oyuncunun bağlantısı kopunca online'dan silinir, sonra match.playerLeft çağrılır.
 * id: art arda iki Maçı ayırt etmek gerekiyorsa Maçın kimliği.
 */
export function matchOf(
    teams: string[][],
    {
        target = 3,
        offline = [],
        id,
        durationMin = null
    }: { target?: number; offline?: string[]; id?: string; durationMin?: number | null } = {}
) {
    const online = new Set(teams.flat().filter(playerId => !offline.includes(playerId)));
    const match = new MatchState(
        {
            teams: teams.map((members, teamId) => ({ id: teamId, members })),
            pool: GAME_POOL,
            targetScore: target,
            durationMin,
            isConnected: playerId => online.has(playerId)
        },
        id === undefined ? unshuffled() : { ...unshuffled(), newId: () => id }
    );
    return { match, online };
}

/**
 * Oda Sahibi ('owner') ile açılmış, Oyuncuları Takımlara atanmış Oda. teams'teki Oyuncular sırayla Takım 0, 1, ...'e
 * atanır; Oda Sahibi de bir Takımda yer alabilir. spectators İzleyici olarak katılır. Oyuncunun adı kimliğidir.
 */
export function roomWithTeams(teams: string[][], { spectators = [] as string[] } = {}) {
    const room = new RoomState({ id: 'owner', name: 'owner' }, unshuffled());
    teams.forEach((members, teamId) => {
        if (teamId >= room.snapshot().teams.length) room.addTeam();
        members.forEach(id => {
            room.add({ id, name: id });
            room.assign(id, teamId);
        });
    });
    spectators.forEach(id => room.add({ id, name: id }));
    return room;
}

/** roomWithTeams ile kurulmuş, Maçı başlamış ve Tur Açılışı bitip yarışı başlamış Oda. target: Hedef Sayı. */
export function racingRoom(teams: string[][], { spectators = [] as string[], target = 3 } = {}) {
    const room = roomWithTeams(teams, { spectators });
    room.setTargetScore(target);
    room.startMatch(GAME_POOL);
    room.beginRace(room.currentRound!);
    return room;
}
