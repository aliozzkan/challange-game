// PROTOTİP: Canlı Yayının kuralları (.scratch/canli-yayin/spec.md). Ağ ya da ekran kodu yok; Odanın
// o anki hâlinden kimin kimi izlediğini söyler. Bağlantıları LiveFeed kurar.

import type { MatchSnapshot } from './MatchState.ts';
import type { RoomSnapshot } from './RoomState.ts';

/** off: Oyuncu Canlı Yayını kapattı (cihazda hatırlanır). teamId: İzleyicinin seçtiği Takım; null ise lider. */
export type FeedPrefs = { off: boolean; teamId: number | null };

/**
 * İzlenen: hangi Takımın hangi Oyuncusu. live false ise o Oyuncunun Canlı Yayını olamaz (ör. bot);
 * ekran yine onu gösterir ama bağlantı kurulmaz.
 */
export type WatchTarget = { teamId: number; runner: string; live: boolean };

/** Bu Oyuncu şu an kimi izlemeli? Kimseyi izlemiyorsa null. */
export function watchTarget (room: RoomSnapshot, me: string, prefs: FeedPrefs): WatchTarget | null {
    if (prefs.off) return null;
    // Canlı Yayın yalnızca yarış sırasında var; Tur Açılışında, Tur Sonunda ve Maç sonunda herkes aynı ekranı görür.
    const match = room.match;
    if (match?.phase !== 'racing') return null;
    const player = room.players.find(p => p.id === me);
    if (!player) return null;
    // Takım üyesi yalnızca kendi Takımını izler; İzleyici seçtiği Takımı, seçmediyse ya da o Takım elendiyse lideri.
    const alive = (teamId: number | null) => match.races.find(r => r.teamId === teamId && !r.out);
    const race = player.teamId !== null ? alive(player.teamId) : alive(prefs.teamId) ?? alive(leader(match));
    if (!race || race.runner === me) return null;
    const bot = room.players.find(p => p.id === race.runner)?.bot === true;
    return { teamId: race.teamId, runner: race.runner, live: !bot };
}

// En çok Sayısı olan, elenmemiş Takım. Berabere kalanlardan ilki.
function leader (match: MatchSnapshot): number | null {
    const alive = match.races.filter(r => !r.out);
    if (alive.length === 0) return null;
    return alive.reduce((best, r) => (match.scores[r.teamId] > match.scores[best.teamId] ? r : best)).teamId;
}

/** Bu Oyuncu şu an bir Etabın Mini Oyununu oynuyor mu (yarış sürüyor ve elenmemiş bir Takımın sırası onda)? */
export function isRunning (room: RoomSnapshot, playerId: string): boolean {
    const match = room.match;
    return match?.phase === 'racing' && match.races.some(race => race.runner === playerId && !race.out);
}

/**
 * Bu Oyuncunun isteği hiç kabul edilebilir mi? Rakip Takımlar birbirinin Canlı Yayınını görmez; Takım arkadaşı ve
 * İzleyici kabul edilir. Sıranın gelip gelmediğine bakmaz: istek, Etap başlamadan da gelebilir ve bekletilir.
 */
export function mayAsk (room: RoomSnapshot, viewer: string, runner: string): boolean {
    const v = room.players.find(p => p.id === viewer);
    const r = room.players.find(p => p.id === runner);
    if (!v || !r || viewer === runner) return false;
    return v.teamId === null || v.teamId === r.teamId;
}

/** Oynayan, izlemek isteyen bu Oyuncuya şu an Canlı Yayınını vermeli mi? */
export function mayWatch (room: RoomSnapshot, viewer: string, runner: string): boolean {
    return mayAsk(room, viewer, runner) && isRunning(room, runner);
}
