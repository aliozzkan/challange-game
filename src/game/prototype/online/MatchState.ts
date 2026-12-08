// PROTOTİP: Maçın "beyni". İçinde ağ ya da ekran kodu yok; Turları, Etapları, Devri ve Sayıları yönetir.
// Yalnızca Oda Sahibinin cihazında çalışır (ADR 0001).
//
// Bu ilk sürümde bilerek basit tutulanlar:
//  - Turu kazanan Takım her zaman 1 Sayı alır (hıza göre artan Sayı henüz yok).
//  - Tur Süresi, Maç Süresi ve Final Turu yok; Maç yalnızca Hedef Sayıyla biter.

// Bir Takımın o Turdaki yarışı.
export type TeamRace = {
    teamId: number;
    order: string[];   // Oyuncuların bu Turdaki Etap sırası (her Tur karıştırılır)
    leg: number;       // Takımın şu an oynadığı Etabın sırası (0'dan başlar)
    runner: string;    // o Etabı şu an oynayan Oyuncu
    progress: number;  // oynanan Etabın ne kadarı bitti: 0 ile 1 arası. Yalnızca gösterim içindir.
    out: boolean;      // Takım Maçtan elendi: bağlı hiçbir Oyuncusu kalmadı. Bir daha Tur oynamaz, Sayısı kalır.
};

export type MatchPhase = 'racing' | 'roundOver' | 'matchOver';

export type MatchSnapshot = {
    id: string;                       // Maçın kimliği; ölçüm kayıtları ve Geri Bildirim bu kimlikle bağlanır
    targetScore: number;
    round: number;
    games: string[];                  // her Etabın Mini Oyunu; bütün Takımlar için aynı
    races: TeamRace[];
    scores: Record<number, number>;   // Takım id'si → Sayı
    phase: MatchPhase;
    roundWinner: number | null;
    winner: number | null;
};

// Maçta her Etabın Mini Oyunu başlamadan önceki geri sayım (kuralı okuma süresi). Etap Süresine dahil değildir.
export const COUNTDOWN_MS = 3000;

// Kısa, rastgele bir kimlik (Oda ve Maç kayıtları için). crypto.randomUUID her yerde yok (yalnızca https).
export function randomId () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export class MatchState {
    readonly id = randomId();
    round = 0;
    games: string[] = [];
    races: TeamRace[] = [];
    scores: Record<number, number> = {};
    phase: MatchPhase = 'racing';
    roundWinner: number | null = null;
    winner: number | null = null;

    private readonly legCount: number;   // bir Turdaki Etap sayısı = bir Takımdaki Oyuncu sayısı
    private readonly eliminated = new Set<number>();   // elenen Takımların id'leri; Maç boyunca geri gelmez

    constructor (
        private readonly teams: { id: number; members: string[] }[],
        private readonly pool: string[],                    // Mini Oyun havuzu
        readonly targetScore: number,
        private readonly isConnected: (playerId: string) => boolean,
        private readonly random: () => number = Math.random
    ) {
        this.legCount = teams[0].members.length;
        teams.forEach(team => { this.scores[team.id] = 0; });
        this.startRound();
    }

    private shuffle<T> (list: readonly T[]): T[] {
        const out = [...list];
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(this.random() * (i + 1));
            [out[i], out[j]] = [out[j], out[i]];
        }
        return out;
    }

    // Yeni Tur: Etapların Mini Oyunları seçilir ve her Takımın Oyuncu sırası karıştırılır.
    startRound () {
        this.round++;
        this.phase = 'racing';
        this.roundWinner = null;
        this.games = this.shuffle(this.pool).slice(0, this.legCount);
        this.races = this.teams.map(team => {
            const order = this.shuffle(team.members);
            // İlk Etabı sıradaki ilk bağlı Oyuncu oynar.
            return {
                teamId: team.id, order, leg: 0, runner: order.find(this.isConnected) ?? order[0], progress: 0,
                out: this.eliminated.has(team.id)
            };
        });
        this.eliminateEmptyTeams();
    }

    // Bağlı hiçbir Oyuncusu kalmayan Takımı Maçtan eler. Sonra Maçın bitip bitmediğine bakar:
    //  - tek Takım kaldıysa Maçı o kazanır (Sayısı Hedef Sayıdan az olsa da),
    //  - hiç Takım kalmadıysa Maç kazananı olmadan biter.
    // Böylece kimsenin bitiremeyeceği bir Tur'da Maç sonsuza kadar beklemez.
    private eliminateEmptyTeams () {
        if (this.phase === 'matchOver') return;
        this.races.forEach(race => {
            if (!race.out && !race.order.some(this.isConnected)) {
                race.out = true;
                this.eliminated.add(race.teamId);
            }
        });
        const alive = this.races.filter(race => !race.out);
        if (alive.length > 1) return;
        this.phase = 'matchOver';
        this.roundWinner = null;
        this.winner = alive[0]?.teamId ?? null;
    }

    // Bir Oyuncu Etabını bitirdi. Geçerli değilse (sırası değilse, Tur bittiyse) false döner.
    completeLeg (playerId: string): boolean {
        if (this.phase !== 'racing') return false;
        const race = this.races.find(r => r.runner === playerId);
        if (!race || race.out) return false;

        race.leg++;
        race.progress = 0;
        if (race.leg < this.legCount) {
            // Devir: sıradaki Oyuncu bağlıysa yarış ona geçer; değilse aynı Oyuncu devam eder.
            const next = race.order[race.leg];
            if (this.isConnected(next)) race.runner = next;
            return true;
        }

        // Son Etap da bitti: Turu bu Takım kazandı.
        this.scores[race.teamId] += 1;
        this.roundWinner = race.teamId;
        if (this.scores[race.teamId] >= this.targetScore) {
            this.phase = 'matchOver';
            this.winner = race.teamId;
        } else {
            this.phase = 'roundOver';
        }
        return true;
    }

    // Etabı oynayan Oyuncu Odadan çıktıysa Etabı bağlı bir Takım arkadaşı devralır.
    // Takımda kimse kalmadıysa Takım elenir.
    playerLeft (playerId: string) {
        this.races.forEach(race => {
            if (race.runner !== playerId) return;
            const substitute = race.order.find(this.isConnected);
            if (substitute) race.runner = substitute;
            race.progress = 0;   // devralan Oyuncu Etaba baştan başlar
        });
        this.eliminateEmptyTeams();
    }

    // Oyuncu Etabının içinde ne kadar ilerlediğini bildirdi. Kazananı etkilemez; yarış şeridi bunu gösterir.
    // Durum değiştiyse true döner.
    setProgress (playerId: string, value: number): boolean {
        if (this.phase !== 'racing') return false;
        const race = this.races.find(r => r.runner === playerId);
        const progress = Math.max(0, Math.min(1, value));
        if (!race || !Number.isFinite(progress) || race.progress === progress) return false;
        race.progress = progress;
        return true;
    }

    snapshot (): MatchSnapshot {
        return {
            id: this.id,
            targetScore: this.targetScore,
            round: this.round,
            games: [...this.games],
            races: this.races.map(race => ({ ...race, order: [...race.order] })),
            scores: { ...this.scores },
            phase: this.phase,
            roundWinner: this.roundWinner,
            winner: this.winner
        };
    }
}
