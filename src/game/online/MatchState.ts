// Maçın "beyni". İçinde ağ ya da ekran kodu yok; Turları, Etapları, Devri ve Sayıları yönetir.
// Yalnızca Oda Sahibinin cihazında çalışır (ADR 0001).
//
// Bu ilk sürümde bilerek basit tutulanlar:
//  - Turu kazanan Takım her zaman 1 Sayı alır (hıza göre artan Sayı henüz yok).
//  - Sayı sabit 1: Turu kazanan Takım her zaman 1 Sayı alır.
//  - Maç Hedef Sayıyla ya da Maç Süresi dolunca (timeUp) biter. Süre dolunca en çok Sayısı olan Takım kazanır;
//    en çok Sayıda birden fazla Takım berabereyse yalnızca onların oynadığı bir Final Turu yapılır: Turu ilk bitiren
//    Maçı kazanır (final_round). Finale kalamayan Takımların Oyuncuları o Tur İzleyici gibi davranır.

import { MIN_TEAMS } from '../../shared/limits.ts';
import type { MatchEndReason } from '../../shared/measure.ts';
import { randomId } from '../ids.ts';
import { shuffle, type Random } from '../random.ts';
import type { Ms, PlayerId, Score, TeamId } from './domain.ts';

/** Bir Takımın o Turdaki yarışı. */
export type TeamRace = {
    teamId: TeamId;
    /** Oyuncuların bu Turdaki Etap sırası (her Tur karıştırılır). */
    order: PlayerId[];
    /** Takımın şu an oynadığı Etabın sırası (0'dan başlar). */
    leg: number;
    /** O Etabı şu an oynayan Oyuncu. */
    runner: PlayerId;
    /** Oynanan Etabın ne kadarı bitti: 0 ile 1 arası. Yalnızca gösterim içindir. */
    progress: number;
    /** Takım Maçtan elendi: bağlı hiçbir Oyuncusu kalmadı. Bir daha Tur oynamaz, Sayısı kalır. */
    out: boolean;
};

/**
 * Oyuncunun bu Turda oynayacağı ilk Etap (0'dan); İzleyici ya da elenmiş Takımın Oyuncusuysa null.
 * Etap sırasındaki yeri yetmez: sıradaki ilk Oyuncu bağlı değilse ilk Etabı ondan sonraki bağlı Oyuncu oynar
 * (runner).
 */
export function firstLegOf(races: TeamRace[], playerId: PlayerId): number | null {
    const race = races.find(r => r.order.includes(playerId) && !r.out);
    if (!race) return null;
    return race.runner === playerId ? race.leg : race.order.indexOf(playerId);
}

/**
 * Tamamlanan bir Etap. ms: Oyuncunun kendi cihazında ölçüp bildirdiği Etap Süresi (ADR 0002 eki);
 * bilinmiyorsa null ve o Etap Etap Sonucu sıralamasına girmez.
 */
export type LegRecord = { leg: number; teamId: TeamId; player: PlayerId; ms: Ms | null };

/**
 * Etap Sonucu: Takımın o Etaptaki Oyuncusu, aynı Etabı tamamlayan rakip Takımların Oyuncuları arasında Etap
 * Süresine göre kaçıncı. rivals: Etap Süresi bilinen, o Etabı tamamlamış rakip sayısı (0 ise "şimdilik 1." ya da
 * "rakipler yetişemedi").
 * @param ms Verilirse kayıttaki süre yerine o kullanılır (Oda Sahibine henüz ulaşmamış bir bitiş).
 */
export function legResult(
    legs: LegRecord[],
    leg: number,
    teamId: TeamId,
    ms?: Ms
): { rank: number | null; rivals: number } {
    const mine = ms ?? legs.find(l => l.leg === leg && l.teamId === teamId)?.ms ?? null;
    const rivals = legs.filter(l => l.leg === leg && l.teamId !== teamId && l.ms !== null);
    if (mine === null) return { rank: null, rivals: 0 };
    return { rank: 1 + rivals.filter(l => l.ms! < mine).length, rivals: rivals.length };
}

/**
 * roundIntro: Tur Açılışı (Etap sırası tanıtılıyor, yarış henüz başlamadı). racing: yarış sürüyor.
 * roundOver: Tur Sonu (Turu kimin aldığı duyuruluyor). matchOver: Maç bitti.
 */
export type MatchPhase = 'roundIntro' | 'racing' | 'roundOver' | 'matchOver';

export type MatchSnapshot = {
    /** Maçın kimliği; ölçüm kayıtları ve Geri Bildirim bu kimlikle bağlanır. */
    id: string;
    targetScore: Score;
    /** Lobide seçilen Maç Süresi (dakika); kapalıysa null. Süreyi Oda Sahibinin cihazı sayar (MatchClock). */
    durationMin: number | null;
    round: number;
    /** Her Etabın Mini Oyunu; bütün Takımlar için aynı. */
    games: string[];
    races: TeamRace[];
    scores: Record<TeamId, Score>;
    phase: MatchPhase;
    roundWinner: TeamId | null;
    /** Turu alan Takımın bu Turda kazandığı Sayı; Turu alan Takım yoksa 0. */
    roundPoints: Score;
    winner: TeamId | null;
    /** Maç bittiyse neden bitti; sürüyorsa null. */
    endReason: MatchEndReason | null;
    /**
     * Süren Turda tamamlanan Etaplar (Etap Sonucu için). Tur Sonunda da o Turunkileri taşır: Recorder Etap Süresini
     * buradan okur.
     */
    legs: LegRecord[];
    /** Bu Tur Final Turu mu? Öyleyse races'ta yalnızca finalist Takımlar vardır. */
    final: boolean;
    /** Süren Tur bitince Final Turu başlayacak mı (süre doldu, en çok Sayıda beraberlik var). */
    finalNext: boolean;
    /** Şu ana kadarki Etap Kralı (ya da Kralları); birincilik yoksa null. */
    legKing: LegKing | null;
};

/** Etap Kralı: Maçta en çok Etap Sonucu birinciliği alan Oyuncu(lar). Berabere kalanların hepsi Etap Kralıdır. */
export type LegKing = { players: PlayerId[]; firsts: number };

/** Turu kazanan Takımın aldığı Sayı. */
const ROUND_POINTS: Score = 1;

/**
 * Takım süren Turu alırsa Hedef Sayıya ulaşıp Maçı da alır mı. Oda Sahibinin kararı da buradan çıkar; Oyuncunun
 * cihazı onu beklemeden Etap Sonucu kartında gösterir.
 */
export function winsMatchWithRound(match: Pick<MatchSnapshot, 'scores' | 'targetScore'>, teamId: TeamId): boolean {
    return match.scores[teamId] + ROUND_POINTS >= match.targetScore;
}

/** Maçta her Etabın Mini Oyunu başlamadan önceki geri sayım (kuralı okuma süresi). Etap Süresine dahil değildir. */
export const COUNTDOWN_MS: Ms = 3000;

/** Tur Açılışının süresi. Oda Sahibinin cihazı sayar (ADR 0001); ekranlar aynı süreyi kullanır. */
export const ROUND_INTRO_MS: Ms = 5000;
/** Tur Sonunun süresi. Oda Sahibinin cihazı sayar (ADR 0001); ekranlar aynı süreyi kullanır. */
export const ROUND_END_MS: Ms = 5000;

/**
 * Oda ve Maç durumunun rastgelelik kaynakları; testler sabitler. random: Etap sırası ve Mini Oyun seçimi
 * (varsayılan Math.random). newId: Oda ve Maç kimlikleri (varsayılan randomId).
 */
export type RandomSources = { random?: Random; newId?: () => string };

/**
 * Maçın kurulumu. teams: Takımlar ve Oyuncuları (Etap sırası her Tur karıştırılır). pool: Mini Oyun havuzu; her
 * Turda Etap sayısı kadar Mini Oyun buradan seçilir. isConnected: Oyuncu Odaya hâlâ bağlı mı.
 */
export type MatchSetup = {
    teams: { id: TeamId; members: PlayerId[] }[];
    pool: string[];
    targetScore: Score;
    /** Maç Süresi (dakika); kapalıysa null ya da verilmez. */
    durationMin?: number | null;
    isConnected: (playerId: PlayerId) => boolean;
};

/** Takımlarla Maçın neden başlayamadığı; başlayabilirse null. teamSizes: her Takımın Oyuncu sayısı. */
export function teamsProblem(teamSizes: number[]): string | null {
    if (teamSizes.length < MIN_TEAMS) return `En az ${MIN_TEAMS} Takım gerekli.`;
    if (teamSizes.some(size => size === 0)) return 'Her Takımda en az bir Oyuncu olmalı.';
    if (teamSizes.some(size => size !== teamSizes[0])) return 'Takımların Oyuncu sayısı eşit olmalı.';
    return null;
}

export class MatchState {
    readonly id: string;
    private roundNumber = 0;
    private games: string[] = [];
    private races: TeamRace[] = [];
    private readonly scores: Record<TeamId, Score> = {};
    private currentPhase: MatchPhase = 'roundIntro';
    private roundWin: { teamId: TeamId; points: Score } | null = null;
    private winner: TeamId | null = null;
    private endReason: MatchEndReason | null = null;
    private king: LegKing | null = null;
    private timeIsUp = false; // Maç Süresi bir Tur sürerken doldu: Tur bitince Maç biter
    private finalists: TeamId[] | null = null; // süre dolunca berabere kalanlar: sıradaki Tur Final Turu
    private finalRound = false; // süren Tur Final Turu

    private readonly teams: MatchSetup['teams'];
    private readonly pool: string[];
    private readonly targetScore: Score;
    private readonly durationMin: number | null;
    private readonly isConnected: (playerId: PlayerId) => boolean;
    private readonly legCount: number; // bir Turdaki Etap sayısı = bir Takımdaki Oyuncu sayısı
    private readonly eliminated = new Set<TeamId>(); // elenen Takım Maç boyunca geri gelmez
    private readonly finished: (LegRecord & { round: number })[] = []; // Maç boyunca tamamlanan bütün Etaplar
    private readonly random: Random;

    /** Takımlar teamsProblem'e takılıyorsa ya da havuz her Etaba bir Mini Oyun yetmiyorsa hata fırlatır. */
    constructor(
        { teams, pool, targetScore, durationMin = null, isConnected }: MatchSetup,
        { random = Math.random, newId = randomId }: RandomSources = {}
    ) {
        const problem = teamsProblem(teams.map(team => team.members.length));
        if (problem) throw new Error(problem);
        this.legCount = teams[0].members.length;
        if (pool.length < this.legCount)
            throw new Error(`Mini Oyun havuzunda en az ${this.legCount} Mini Oyun olmalı.`);

        this.id = newId();
        this.teams = teams;
        this.pool = pool;
        this.targetScore = targetScore;
        this.durationMin = durationMin;
        this.isConnected = isConnected;
        this.random = random;
        teams.forEach(team => {
            this.scores[team.id] = 0;
        });
        this.startRound();
    }

    get round() {
        return this.roundNumber;
    }

    get phase() {
        return this.currentPhase;
    }

    /**
     * Yeni Tur: Etapların Mini Oyunları seçilir ve her Takımın Oyuncu sırası karıştırılır.
     * Tur, Tur Açılışıyla başlar; yarış beginRace() ile başlar.
     */
    startRound() {
        this.roundNumber++;
        this.currentPhase = 'roundIntro';
        this.roundWin = null;
        this.games = shuffle(this.pool, this.random).slice(0, this.legCount);
        this.finalRound = this.finalists !== null;
        const playing = this.finalists === null ? this.teams : this.teams.filter(t => this.finalists!.includes(t.id));
        this.finalists = null;
        this.races = playing.map(team => {
            const order = shuffle(team.members, this.random);
            return {
                teamId: team.id,
                order,
                leg: 0,
                runner: this.firstConnected(order),
                progress: 0,
                out: this.eliminated.has(team.id)
            };
        });
        this.eliminateEmptyTeams();
    }

    private firstConnected(order: PlayerId[]): PlayerId {
        return order.find(this.isConnected) ?? order[0];
    }

    // Bağlı hiçbir Oyuncusu kalmayan Takımı Maçtan eler. Sonra Maçın bitip bitmediğine bakar:
    //  - tek Takım kaldıysa Maçı o kazanır (Sayısı Hedef Sayıdan az olsa da),
    //  - hiç Takım kalmadıysa Maç kazananı olmadan biter.
    // Böylece kimsenin bitiremeyeceği bir Tur'da Maç sonsuza kadar beklemez.
    private eliminateEmptyTeams() {
        if (this.currentPhase === 'matchOver') return;
        this.races.forEach(race => {
            if (!race.out && !race.order.some(this.isConnected)) {
                race.out = true;
                this.eliminated.add(race.teamId);
            }
        });
        const alive = this.races.filter(race => !race.out);
        if (alive.length > 1) return;
        this.currentPhase = 'matchOver';
        this.roundWin = null;
        this.winner = alive[0]?.teamId ?? null;
        this.endReason = alive.length === 1 ? 'last_team' : 'no_team';
    }

    /** Tur Açılışı bitti: yarış başlar. Tur Açılışında değilse false döner. */
    beginRace(): boolean {
        if (this.currentPhase !== 'roundIntro') return false;
        this.currentPhase = 'racing';
        return true;
    }

    /**
     * Bir Oyuncu Etabını bitirdi. Geçerli değilse (sırası değilse, Tur bittiyse) false döner.
     * @param legMs Oyuncunun ölçtüğü Etap Süresi; geçerli değilse Etap yine tamamlanır ama sıralamaya girmez.
     */
    completeLeg(playerId: PlayerId, legMs?: Ms): boolean {
        if (this.currentPhase !== 'racing') return false;
        const race = this.races.find(r => r.runner === playerId);
        if (!race || race.out) return false;

        const ms = typeof legMs === 'number' && Number.isFinite(legMs) && legMs >= 0 ? Math.round(legMs) : null;
        this.finished.push({ round: this.roundNumber, leg: race.leg, teamId: race.teamId, player: playerId, ms });
        this.king = this.legKing();

        race.leg++;
        race.progress = 0;
        if (race.leg < this.legCount) {
            // Devir: sıradaki Oyuncu bağlıysa yarış ona geçer; değilse aynı Oyuncu devam eder.
            const next = race.order[race.leg];
            if (this.isConnected(next)) race.runner = next;
            return true;
        }

        this.winRound(race);
        return true;
    }

    private winRound(race: TeamRace) {
        if (this.finalRound) {
            this.scores[race.teamId] += ROUND_POINTS;
            this.roundWin = { teamId: race.teamId, points: ROUND_POINTS };
            this.currentPhase = 'matchOver';
            this.winner = race.teamId;
            this.endReason = 'final_round';
            return;
        }
        const winsMatch = winsMatchWithRound({ scores: this.scores, targetScore: this.targetScore }, race.teamId);
        this.scores[race.teamId] += ROUND_POINTS;
        this.roundWin = { teamId: race.teamId, points: ROUND_POINTS };
        if (winsMatch) {
            this.currentPhase = 'matchOver';
            this.winner = race.teamId;
            this.endReason = 'target_reached';
        } else if (this.timeIsUp) {
            this.endByTime();
        } else {
            this.currentPhase = 'roundOver';
        }
    }

    /**
     * Maç Süresi doldu. Tur sürüyorsa o Tur normal tamamlanır, sonra Maç biter; Tur Açılışında ya da Tur Sonunda
     * yeni Tur başlamaz, Maç hemen biter. Maç bittiyse ya da süre zaten dolduysa false döner.
     */
    timeUp(): boolean {
        if (this.currentPhase === 'matchOver' || this.timeIsUp || this.finalRound) return false;
        this.timeIsUp = true;
        if (this.currentPhase !== 'racing') this.endByTime();
        return true;
    }

    // En çok Sayısı olan Takım kazanır. En çok Sayıda birden fazla (elenmemiş) Takım berabereyse Final Turu oynanır:
    // Tur Sonunda (roundOver) sıradaki Tur olarak beklenir; Tur Açılışında hemen başlar.
    private endByTime() {
        const best = Math.max(...Object.values(this.scores));
        const leaders = Object.entries(this.scores)
            .filter(([, score]) => score === best)
            .map(([teamId]) => Number(teamId));
        const finalists = leaders.filter(teamId => !this.eliminated.has(teamId));
        if (leaders.length > 1 && finalists.length > 1) {
            this.finalists = finalists;
            if (this.currentPhase === 'roundIntro') this.startRound();
            else this.currentPhase = 'roundOver';
            return;
        }
        this.currentPhase = 'matchOver';
        this.winner = leaders.length === 1 ? leaders[0] : finalists.length === 1 ? finalists[0] : null;
        this.endReason = 'time_up';
    }

    /**
     * Etabı oynayan Oyuncu Odadan çıktıysa Etabı bağlı bir Takım arkadaşı devralır.
     * Takımda kimse kalmadıysa Takım elenir.
     */
    playerLeft(playerId: PlayerId) {
        this.races.forEach(race => {
            if (race.runner !== playerId) return;
            race.runner = this.firstConnected(race.order);
            race.progress = 0; // devralan Oyuncu Etaba baştan başlar
        });
        this.eliminateEmptyTeams();
    }

    /**
     * Oyuncu Etabının içinde ne kadar ilerlediğini bildirdi. Kazananı etkilemez; yarış şeridi bunu gösterir.
     * Durum değiştiyse true döner.
     */
    setProgress(playerId: PlayerId, value: number): boolean {
        if (this.currentPhase !== 'racing') return false;
        const race = this.races.find(r => r.runner === playerId);
        const progress = Math.max(0, Math.min(1, value));
        if (!race || !Number.isFinite(progress) || race.progress === progress) return false;
        race.progress = progress;
        return true;
    }

    // Yalnızca en az bir rakip Takımın da Etap Süresiyle tamamladığı Etaplar birincilik sayılır; yoksa Etap Kralı
    // genelde Turu kazanan Takımın, rakipleri yetişemeden biten son Etaplarına giderdi.
    private legKing(): LegKing | null {
        const firsts = new Map<PlayerId, number>();
        const timed = this.finished.filter(l => l.ms !== null);
        timed.forEach(l => {
            const sameLeg = timed.filter(o => o.round === l.round && o.leg === l.leg);
            const { rank, rivals } = legResult(sameLeg, l.leg, l.teamId);
            if (rank === 1 && rivals > 0) firsts.set(l.player, (firsts.get(l.player) ?? 0) + 1);
        });
        if (firsts.size === 0) return null;
        const most = Math.max(...firsts.values());
        return { players: [...firsts].filter(([, count]) => count === most).map(([player]) => player), firsts: most };
    }

    snapshot(): MatchSnapshot {
        return {
            id: this.id,
            targetScore: this.targetScore,
            durationMin: this.durationMin,
            round: this.roundNumber,
            games: [...this.games],
            races: this.races.map(race => ({ ...race, order: [...race.order] })),
            scores: { ...this.scores },
            phase: this.currentPhase,
            roundWinner: this.roundWin?.teamId ?? null,
            roundPoints: this.roundWin?.points ?? 0,
            winner: this.winner,
            endReason: this.endReason,
            legs: this.finished.filter(l => l.round === this.roundNumber).map(({ round: _round, ...leg }) => leg),
            final: this.finalRound,
            finalNext: this.finalists !== null,
            legKing: this.king
        };
    }
}
