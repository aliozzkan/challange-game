// Canlı Yayının kuralları (.scratch/canli-yayin/spec.md). Ağ ya da ekran kodu yok; Odanın
// o anki hâlinden kimin kimi izlediğini söyler. Bağlantıları FeedViewer ve FeedBroadcaster kurar.

import { isRunning } from './legs.ts';
import type { MatchSnapshot } from './MatchState.ts';
import type { RoomSnapshot } from './RoomState.ts';
import type { PlayerId, TeamId } from './domain.ts';
import { playerById } from './roomLookup.ts';

/** off: Oyuncu Canlı Yayını kapattı (cihazda hatırlanır). teamId: İzleyicinin seçtiği Takım; null ise lider. */
export type FeedPrefs = { off: boolean; teamId: TeamId | null };

/**
 * İzlenen: hangi Takımın hangi Oyuncusu. live false ise o Oyuncunun Canlı Yayını olamaz (ör. bot);
 * ekran yine onu gösterir ama bağlantı kurulmaz.
 */
export type WatchTarget = { teamId: TeamId; runner: PlayerId; live: boolean };

/** Bu Oyuncu şu an kimi izlemeli? Kimseyi izlemiyorsa null. */
export function watchTarget(room: RoomSnapshot, me: PlayerId, prefs: FeedPrefs): WatchTarget | null {
    if (prefs.off) return null;
    // Canlı Yayın yalnızca yarış sırasında var; Tur Açılışında, Tur Sonunda ve Maç sonunda herkes aynı ekranı görür.
    const match = room.match;
    if (match?.phase !== 'racing') return null;
    const player = playerById(room, me);
    if (!player) return null;
    // Takım üyesi yalnızca kendi Takımını izler; İzleyici seçtiği Takımı, seçmediyse ya da o Takım elendiyse lideri.
    const alive = (teamId: TeamId | null) => match.races.find(r => r.teamId === teamId && !r.out);
    const race = !isSpectating(room, me) ? alive(player.teamId) : (alive(prefs.teamId) ?? alive(leader(match)));
    if (!race || race.runner === me) return null;
    const bot = playerById(room, race.runner)?.bot === true;
    return { teamId: race.teamId, runner: race.runner, live: !bot };
}

/** Bu cihazın Canlı Yayın tercihi ve İzleyicinin Takım seçimi. Ağ kodu yok; bağlantıları FeedViewer kurar. */
export class FeedChoice {
    private teamId: TeamId | null = null;
    private matchId = '';

    constructor(private off: boolean) {}

    get isOff() {
        return this.off;
    }

    setOff(off: boolean) {
        this.off = off;
    }

    /** İzleyici başka bir Takımın Canlı Yayınına geçer. Takım üyesi için etkisizdir. */
    chooseTeam(teamId: TeamId) {
        this.teamId = teamId;
    }

    /**
     * Odanın bu hâlinde kimi izlemeli; İzleyicinin Takım seçimini de Odaya uydurur. Seçim her Maçta sıfırlanır.
     * Takım seçmemiş İzleyici lideri izler ve o Takım seçimi olur: lider sonra değişse de İzleyici aynı Takımda kalır.
     */
    follow(room: RoomSnapshot, me: PlayerId): WatchTarget | null {
        const matchId = room.match?.id ?? '';
        if (matchId !== this.matchId) {
            this.matchId = matchId;
            this.teamId = null;
        }
        const target = watchTarget(room, me, { off: this.off, teamId: this.teamId });
        const spectator = isSpectating(room, me);
        if (target && spectator && this.teamId === null) this.teamId = target.teamId;
        return target;
    }
}

/**
 * Oyuncu izleyici gibi mi davranıyor? İzleyiciyse, ya da Final Turunda Takımı finale kalamadıysa (races'ta yok).
 * Elenmiş Takımın Oyuncusu izleyici sayılmaz: Takımı races'ta durur.
 */
function isSpectating(room: RoomSnapshot, me: PlayerId): boolean {
    const teamId = playerById(room, me)?.teamId ?? null;
    return teamId === null || (room.match?.final === true && !room.match.races.some(r => r.teamId === teamId));
}

// En çok Sayısı olan, elenmemiş Takım. Berabere kalanlardan ilki.
function leader(match: MatchSnapshot): TeamId | null {
    const alive = match.races.filter(r => !r.out);
    if (alive.length === 0) return null;
    return alive.reduce((best, r) => (match.scores[r.teamId] > match.scores[best.teamId] ? r : best)).teamId;
}

/**
 * Bu Oyuncunun isteği hiç kabul edilebilir mi? Rakip Takımlar birbirinin Canlı Yayınını görmez; Takım arkadaşı ve
 * İzleyici kabul edilir. Sıranın gelip gelmediğine bakmaz: istek, Etap başlamadan da gelebilir ve bekletilir.
 */
export function mayAsk(room: RoomSnapshot, viewer: PlayerId, runner: PlayerId): boolean {
    const v = playerById(room, viewer);
    const r = playerById(room, runner);
    if (!v || !r || viewer === runner) return false;
    return isSpectating(room, viewer) || v.teamId === r.teamId;
}

/** Oynayan, izlemek isteyen bu Oyuncuya şu an Canlı Yayınını vermeli mi? */
export function mayWatch(room: RoomSnapshot, viewer: PlayerId, runner: PlayerId): boolean {
    return mayAsk(room, viewer, runner) && isRunning(room.match, runner);
}

/** İzleyen tarafın o anki hâli. streamFrom: görüntüsü gelen Oyuncu; Devirde bir süre eski oynayan olabilir. */
export type WatchState = { target: WatchTarget | null; streamFrom: PlayerId | null };

/**
 * Canlı Yayın penceresinin gösterdiği. runner: başlıktaki ve yedek görünümdeki Oyuncu; gameKey: onun Etabının Mini
 * Oyunu; stream: görüntü geliyor mu; teams: İzleyicinin Takım düğmeleri (Takım üyesine boş); progress: 0 ile 1 arası.
 */
export type FeedView = {
    teamId: TeamId;
    runner: PlayerId;
    gameKey: string;
    live: boolean;
    stream: boolean;
    teams: TeamId[];
    progress: number;
};

/** Pencerede ne görünmeli? Yarış sürmüyorsa ya da kimse izlenmiyorsa null. */
export function feedView(room: RoomSnapshot, me: PlayerId, feed: WatchState): FeedView | null {
    const { target, streamFrom } = feed;
    const match = room.match;
    const race = match?.races.find(r => r.teamId === target?.teamId);
    if (match?.phase !== 'racing' || !target || !race) return null;
    // Devirde, yenisi gelene kadar eski oynayanın görüntüsü (Etap Sonucu kartı) gösterilir; başlık da onu yazar.
    const handover = streamFrom !== null && streamFrom !== target.runner;
    const spectator = isSpectating(room, me);
    return {
        teamId: target.teamId,
        runner: handover ? streamFrom : target.runner,
        gameKey: match.games[handover ? race.leg - 1 : race.leg],
        live: target.live,
        stream: streamFrom !== null,
        teams: spectator ? match.races.filter(r => !r.out).map(r => r.teamId) : [],
        progress: handover ? 1 : race.progress
    };
}
