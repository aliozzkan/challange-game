// PROTOTİP: Odanın "beyni". İçinde ağ ya da ekran kodu yok; Odada kimlerin olduğunu ve Takımları bilir.
// Bu sınıf sadece Oda Sahibinin cihazında çalışır (ADR 0001: Maçı Oda Sahibinin cihazı yönetir).

import { MAX_PLAYERS, MAX_TARGET_SCORE, MAX_TEAMS, MIN_TARGET_SCORE, MIN_TEAMS } from '../../../shared/limits.ts';
import {
    MatchState,
    randomId,
    teamsProblem,
    type MatchPhase,
    type MatchSnapshot,
    type RandomSources
} from './MatchState.ts';
import { isAvatar } from './avatars.ts';
import { canReact, isReaction, ReactionGate } from './reactions.ts';

/**
 * teamId null ise Oyuncu hiçbir Takımda değildir, yani İzleyicidir. avatar: Avatar havuzundaki sırası.
 * bot: geliştirme botu (src/bots); ekranı ve Mini Oyunu yok, bu yüzden Canlı Yayını da olmaz.
 */
export type Player = {
    id: string;
    name: string;
    isOwner: boolean;
    teamId: number | null;
    avatar: number;
    bot?: boolean;
};
export type Team = { id: number; name: string };

/** Odanın o anki hâlinin tamamı. Oda Sahibi bunu her değişiklikte bütün Oyunculara yollar. */
export type RoomSnapshot = {
    /** Odanın kimliği (ölçüm kayıtları için); linkteki kısa koddan farklıdır. */
    id: string;
    players: Player[];
    teams: Team[];
    /** Maç neden başlayamıyor; null ise başlayabilir. */
    startProblem: string | null;
    /** Lobide seçilen Hedef Sayı. */
    targetScore: number;
    /** null ise Oda Lobi durumundadır. */
    match: MatchSnapshot | null;
};

export { MAX_PLAYERS, MAX_TEAMS, MIN_TEAMS };
export const MAX_NAME_LENGTH = 12;
/** Takımın id'si bu listedeki sırasıdır. */
export const TEAM_NAMES = ['Kırmızı', 'Mavi', 'Yeşil', 'Sarı'];

/** Odayı açan Oda Sahibi. avatar ağdan değil cihazdan gelir ama yine doğrulanır; geçersizse ilk Avatar verilir. */
export type RoomOwner = { id: string; name: string; avatar?: unknown };

/**
 * Bir Maçın bir Turu. Zamanlayıcılar kurulduğu Turu verir; o arada Maç bitip yenisi başladıysa ya da Tur
 * ilerlediyse istek yok sayılır.
 */
export type RoundRef = { match: string; round: number };

export class RoomState {
    readonly id: string;
    private readonly players: Player[] = [];
    private readonly teams: Team[] = [];
    private targetScore = 5;
    private match: MatchState | null = null;
    private readonly reactions = new ReactionGate();

    constructor(
        { id, name, avatar = 0 }: RoomOwner,
        private readonly sources: RandomSources = {}
    ) {
        this.id = (sources.newId ?? randomId)();
        this.players.push({
            id,
            name: playerName(name, 'Oda Sahibi'),
            isOwner: true,
            teamId: null,
            avatar: isAvatar(avatar) ? avatar : 0
        });
        for (let i = 0; i < MIN_TEAMS; i++) this.addTeam();
    }

    get isFull() {
        return this.players.length >= MAX_PLAYERS;
    }

    /** Maç yoksa Oda Lobidedir; Takımlar, Avatarlar ve Hedef Sayı yalnızca Lobide değişir. */
    get inLobby() {
        return this.match === null;
    }

    /**
     * Oyuncuyu Odaya ekler. Oda doluysa eklemez ve false döner; Odada zaten olan Oyuncu için Oda dolu olsa da
     * true döner. Yeni gelen Oyuncu İzleyici olarak başlar. Ad kırpılır ve MAX_NAME_LENGTH'e kısaltılır.
     * Avatar ağdan geldiği için doğrulanır; geçersizse ilk Avatar verilir.
     */
    add(id: string, name: string, avatar: unknown = 0, bot = false): boolean {
        if (this.has(id)) return true;
        if (this.isFull) return false;
        this.players.push({
            id,
            name: playerName(name, 'Oyuncu'),
            isOwner: false,
            teamId: null,
            avatar: isAvatar(avatar) ? avatar : 0,
            ...(bot ? { bot: true } : {})
        });
        return true;
    }

    private has(playerId: string) {
        return this.players.some(p => p.id === playerId);
    }

    /** Yalnızca Lobide; geçersiz Avatar yok sayılır. Oyuncunun Avatarı değiştiyse true döner. */
    setAvatar(playerId: string, avatar: unknown): boolean {
        const player = this.players.find(p => p.id === playerId);
        if (!this.inLobby || !player || !isAvatar(avatar) || player.avatar === avatar) return false;
        player.avatar = avatar;
        return true;
    }

    remove(id: string) {
        const index = this.players.findIndex(p => p.id === id);
        if (index >= 0) this.players.splice(index, 1);
        this.match?.playerLeft(id);
    }

    setTargetScore(value: number) {
        if (!this.inLobby) return;
        this.targetScore = Math.max(MIN_TARGET_SCORE, Math.min(MAX_TARGET_SCORE, value));
    }

    /** Takımlar hazır değilse başlatmaz ve false döner. */
    startMatch(gamePool: string[]): boolean {
        if (!this.inLobby || this.startProblem) return false;
        const teams = this.teams.map(team => ({ id: team.id, members: this.membersOf(team.id) }));
        this.match = new MatchState(
            { teams, pool: gamePool, targetScore: this.targetScore, isConnected: id => this.has(id) },
            this.sources
        );
        return true;
    }

    /** Maçı bitirip Odayı Lobi durumuna döndürür. */
    endMatch() {
        this.match = null;
    }

    /** Süren Maçın süren Turu; Lobide null. */
    get currentRound(): RoundRef | null {
        return this.match ? { match: this.match.id, round: this.match.round } : null;
    }

    /** Lobide null. */
    get matchPhase(): MatchPhase | null {
        return this.match?.phase ?? null;
    }

    /** Tur Açılışı bitti: yarış başlar. round süren Tur değilse ya da Tur Açılışında değilse false döner. */
    beginRace(round: RoundRef): boolean {
        return this.isCurrent(round) && this.match!.beginRace();
    }

    /** Tur Sonu bitti: yeni Turun Tur Açılışı başlar. round süren Tur değilse ya da Tur Sonunda değilse false döner. */
    startNextRound(round: RoundRef): boolean {
        if (!this.isCurrent(round) || this.match!.phase !== 'roundOver') return false;
        this.match!.startRound();
        return true;
    }

    private isCurrent(round: RoundRef) {
        const current = this.currentRound;
        return current?.match === round.match && current.round === round.round;
    }

    /** MatchState.completeLeg; Lobide false döner. */
    completeLeg(playerId: string, legMs?: number): boolean {
        return this.match?.completeLeg(playerId, legMs) ?? false;
    }

    /** MatchState.setProgress; Lobide false döner. */
    setProgress(playerId: string, value: number): boolean {
        return this.match?.setProgress(playerId, value) ?? false;
    }

    /**
     * Oyuncunun gönderdiği Tepki herkese yayılır mı: hazır listede olmalı, Oyuncu Odada olmalı ve o an Tepki
     * gönderebilmeli (reactions.ts canReact), sıklık sınırını (ReactionGate) aşmamalı. Yayılan Tepki sınıra sayılır,
     * yayılmayan sayılmaz. now: epoch milisaniye.
     */
    admitReaction(playerId: string, reaction: unknown, now: number): reaction is number {
        return (
            isReaction(reaction) &&
            this.has(playerId) &&
            canReact(this.match?.snapshot() ?? null, playerId) &&
            this.reactions.allow(playerId, now)
        );
    }

    /** Boştaki ilk renkle yeni bir Takım açar. */
    addTeam() {
        if (!this.inLobby || this.teams.length >= MAX_TEAMS) return;
        const id = TEAM_NAMES.findIndex((_, i) => !this.teams.some(t => t.id === i));
        this.teams.push({ id, name: TEAM_NAMES[id] });
        this.teams.sort((a, b) => a.id - b.id);
    }

    /** İçindeki Oyuncular İzleyici olur. */
    removeTeam(teamId: number) {
        const index = this.teams.findIndex(t => t.id === teamId);
        if (!this.inLobby || index < 0) return;
        this.teams.splice(index, 1);
        this.players.forEach(p => {
            if (p.teamId === teamId) p.teamId = null;
        });
    }

    /** teamId null ise Oyuncuyu İzleyici yapar. */
    assign(playerId: string, teamId: number | null) {
        const player = this.players.find(p => p.id === playerId);
        if (!this.inLobby || !player) return;
        if (teamId !== null && !this.teams.some(t => t.id === teamId)) return;
        player.teamId = teamId;
    }

    /** Maçın başlamasına engel olan ilk sorun; sorun yoksa null. */
    get startProblem(): string | null {
        return teamsProblem(this.teams.map(team => this.membersOf(team.id).length));
    }

    private membersOf(teamId: number) {
        return this.players.filter(p => p.teamId === teamId).map(p => p.id);
    }

    snapshot(): RoomSnapshot {
        // Kopyasını veriyoruz; ekran bu veriyi yanlışlıkla değiştirse bile gerçek durum bozulmaz.
        return {
            id: this.id,
            players: this.players.map(p => ({ ...p })),
            teams: this.teams.map(t => ({ ...t })),
            startProblem: this.startProblem,
            targetScore: this.targetScore,
            match: this.match?.snapshot() ?? null
        };
    }
}

function playerName(name: string, fallback: string) {
    return name.trim().slice(0, MAX_NAME_LENGTH) || fallback;
}
