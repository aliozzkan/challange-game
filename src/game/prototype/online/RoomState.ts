// PROTOTİP: Odanın "beyni". İçinde ağ ya da ekran kodu yok; Odada kimlerin olduğunu ve Takımları bilir.
// Bu sınıf sadece Oda Sahibinin cihazında çalışır (ADR 0001: Maçı Oda Sahibinin cihazı yönetir).

import { MatchState, randomId, type MatchSnapshot } from './MatchState.ts';
import { isAvatar } from './avatars.ts';

// teamId null ise Oyuncu hiçbir Takımda değildir, yani İzleyicidir. avatar: Avatar havuzundaki sırası.
// bot: geliştirme botu (src/bots); ekranı ve Mini Oyunu yok, bu yüzden Canlı Yayını da olmaz.
export type Player = { id: string; name: string; isOwner: boolean; teamId: number | null; avatar: number; bot?: boolean };
export type Team = { id: number; name: string };

// Odanın o anki hâlinin tamamı. Oda Sahibi bunu her değişiklikte bütün Oyunculara yollar.
export type RoomSnapshot = {
    id: string;                    // Odanın kimliği (ölçüm kayıtları için); linkteki kısa koddan farklıdır
    players: Player[];
    teams: Team[];
    startProblem: string | null;   // Maç neden başlayamıyor; null ise başlayabilir
    targetScore: number;           // Lobide seçilen Hedef Sayı
    match: MatchSnapshot | null;   // null ise Oda Lobi durumundadır
};

export const MAX_PLAYERS = 12;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;
export const TEAM_NAMES = ['Kırmızı', 'Mavi', 'Yeşil', 'Sarı'];   // Takımın id'si bu listedeki sırasıdır

export class RoomState {
    readonly id = randomId();
    readonly players: Player[] = [];
    readonly teams: Team[] = [];
    targetScore = 5;
    match: MatchState | null = null;

    constructor (ownerId: string, ownerName: string, ownerAvatar: unknown = 0) {
        this.players.push({ id: ownerId, name: ownerName, isOwner: true, teamId: null, avatar: isAvatar(ownerAvatar) ? ownerAvatar : 0 });
        // Bir Maç en az 2 Takımla oynanır; Oda iki Takımla açılır.
        this.addTeam();
        this.addTeam();
    }

    get isFull () {
        return this.players.length >= MAX_PLAYERS;
    }

    // Oyuncuyu Odaya ekler. Oda doluysa eklemez ve false döner. Yeni gelen Oyuncu İzleyici olarak başlar.
    // Avatar ağdan geldiği için doğrulanır; geçersizse ilk Avatar verilir.
    add (id: string, name: string, avatar: unknown = 0, bot = false): boolean {
        if (this.isFull) return false;
        if (this.players.some(p => p.id === id)) return true;   // aynı Oyuncu iki kez eklenmez
        this.players.push({ id, name: name.trim().slice(0, 12) || 'Oyuncu', isOwner: false, teamId: null, avatar: isAvatar(avatar) ? avatar : 0, ...(bot ? { bot: true } : {}) });
        return true;
    }

    // Oyuncu Avatarını değiştirir. Yalnızca Lobide; geçersiz Avatar yok sayılır.
    setAvatar (playerId: string, avatar: unknown) {
        const player = this.players.find(p => p.id === playerId);
        if (this.match || !player || !isAvatar(avatar)) return;
        player.avatar = avatar;
    }

    remove (id: string) {
        const index = this.players.findIndex(p => p.id === id);
        if (index >= 0) this.players.splice(index, 1);
        this.match?.playerLeft(id);
    }

    setTargetScore (value: number) {
        if (this.match) return;
        this.targetScore = Math.max(1, Math.min(20, value));
    }

    // Maçı başlatır. Takımlar hazır değilse başlatmaz ve false döner.
    startMatch (gamePool: string[]): boolean {
        if (this.match || this.startProblem) return false;
        const teams = this.teams.map(team => ({
            id: team.id,
            members: this.players.filter(p => p.teamId === team.id).map(p => p.id)
        }));
        this.match = new MatchState(teams, gamePool, this.targetScore, id => this.players.some(p => p.id === id));
        return true;
    }

    // Maçı bitirip Odayı Lobi durumuna döndürür.
    endMatch () {
        this.match = null;
    }

    // Maç sürerken Takımlar değiştirilemez.
    // Boştaki ilk renkle yeni bir Takım açar. En fazla 4 Takım olur.
    addTeam () {
        if (this.match || this.teams.length >= MAX_TEAMS) return;
        const id = TEAM_NAMES.findIndex((_, i) => !this.teams.some(t => t.id === i));
        this.teams.push({ id, name: TEAM_NAMES[id] });
        this.teams.sort((a, b) => a.id - b.id);
    }

    // Takımı siler; içindeki Oyuncular İzleyici olur.
    removeTeam (teamId: number) {
        const index = this.teams.findIndex(t => t.id === teamId);
        if (this.match || index < 0) return;
        this.teams.splice(index, 1);
        this.players.forEach(p => { if (p.teamId === teamId) p.teamId = null; });
    }

    // Oyuncuyu bir Takıma atar; teamId null ise İzleyici yapar.
    assign (playerId: string, teamId: number | null) {
        const player = this.players.find(p => p.id === playerId);
        if (this.match || !player) return;
        if (teamId !== null && !this.teams.some(t => t.id === teamId)) return;
        player.teamId = teamId;
    }

    // Maçın başlamasına engel olan ilk sorunu söyler; sorun yoksa null döner.
    get startProblem (): string | null {
        if (this.teams.length < MIN_TEAMS) return `En az ${MIN_TEAMS} Takım gerekli.`;
        const sizes = this.teams.map(team => this.players.filter(p => p.teamId === team.id).length);
        if (sizes.some(size => size === 0)) return 'Her Takımda en az bir Oyuncu olmalı.';
        if (sizes.some(size => size !== sizes[0])) return 'Takımların Oyuncu sayısı eşit olmalı.';
        return null;
    }

    snapshot (): RoomSnapshot {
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
