// Maç ekranının bu cihazdaki belleği. Maç ekranı sahnesi her Mini Oyundan dönüşte yeniden açılır; bir kez çalınan
// sesler, bitirilen Etap, sonraki Etaba taşınan Etap Sonucu kartı ve Maç sonu Geri Bildirimi sahneden uzun yaşar.
// Hangi aşamanın çizileceği, hangi sesin çalınacağı ve Mini Oyunun geri sayımı burada karar verilir; ekran yalnızca
// çizer. Ağ ya da ekran kodu yok (ADR 0001).

import { COUNTDOWN_MS, ROUND_END_MS, ROUND_INTRO_MS, type MatchPhase, type MatchSnapshot } from './MatchState.ts';
import type { Ms } from './domain.ts';
import type { Card } from '../minigames/LegHost.ts';
import { currentLeg, legToPlayNow, type LegToPlay } from './legs.ts';
import type { LegResultCard } from './matchCards.ts';

/**
 * Ekranda çizilen aşama. finalRound: Maç Hedef Sayıyla bittiyse Maç sonundan önce son Turun Tur Sonu, ki son Etabı
 * kimin bitirdiği görülsün.
 */
export type Stage = MatchPhase | 'finalRound';

/** Hangi görünüm çizili: aynı aşama, Maç ve Tur ise görünüm yeniden kurulmaz. */
export type ViewKey = { stage: Stage; matchId: string; round: number };

/** Bu cihazın Oyuncusu; teamId: İzleyiciyse null. */
export type Me = { id: string; teamId: number | null };

/** tabAlert: sekme arka plandaysa başlık yanıp söner (sound.ts alertTurn). Diğerleri sound.ts'teki ses adları. */
export type Cue = 'go' | 'turn' | 'roundWin' | 'roundLose' | 'victory' | 'defeat' | 'tabAlert';

/** Mini Oyunun açılışı: geri sayım (ms; 0 ise yok) ve geri sayım sırasında gösterilecek kart. */
export type LegStart = { countdownMs: number; notice?: Card };

export const viewKeyOf = (match: MatchSnapshot, stage: Stage): ViewKey => ({
    stage,
    matchId: match.id,
    round: match.round
});

export const sameView = (a: ViewKey | null, b: ViewKey) =>
    a !== null && a.stage === b.stage && a.matchId === b.matchId && a.round === b.round;

const sameRound = (a: ViewKey, b: ViewKey) => a.matchId === b.matchId && a.round === b.round;

/**
 * Tur Açılışı, aynı Maçın bir önceki Turunun Tur Sonundan hemen sonra mı açıldı? Öyleyse Tur arası çubuğu Tur
 * Sonuyla başladığı yerden kesintisiz akar.
 */
export function followsRoundEnd(previous: ViewKey | null, intro: ViewKey): boolean {
    return previous?.stage === 'roundOver' && previous.matchId === intro.matchId && previous.round === intro.round - 1;
}

const roundOf = (match: MatchSnapshot) => `${match.id}:${match.round}`;

export class MatchScreenMemory {
    // Bu cihazda bir kez yapılanlar (sesler, sekme uyarısı, Sayı animasyonu, Geri Bildirim): sahne yeniden açılınca
    // tekrarlanmasın.
    private readonly done = new Set<string>();
    private seenPhase: ViewKey | null = null;
    // Yarış başladığı anda bu Oyuncunun oynadığı Etap: geri sayımı Tur Açılışınınkiydi.
    private introCountdownLeg = '';
    private lastFinishedLeg = '';
    private notice: { token: string; card: Card } | null = null;
    private readonly finalRoundSince = new Map<string, number>();
    private played: { match: string; games: string[] } = { match: '', games: [] };

    /**
     * Ekranda çizilecek aşama. Maç Hedef Sayıyla bittiyse önce ROUND_END_MS boyunca finalRound, sonra matchOver;
     * süre bu Maç için stage'in ilk sorulduğu andan sayılır.
     * @param now epoch milisaniye
     */
    stage(match: MatchSnapshot, now: number): Stage {
        if (match.endReason !== 'target_reached') return match.phase;
        if (!this.finalRoundSince.has(match.id)) this.finalRoundSince.set(match.id, now);
        return this.finalRoundEnded(match, now) ? 'matchOver' : 'finalRound';
    }

    /**
     * Tur arası çubuğunun bittiği an (epoch ms): Tur Sonu ve Tur Açılışında yarışın başlaması, Final Turunda Maç
     * sonucu. Tur arası değilse ya da bitiş bilinmiyorsa null.
     * @param phaseEndsAt Oda Sahibinin saydığı Tur Açılışının ya da Tur Sonunun bu cihazın saatiyle bitişi
     *   (RoomSession.phaseEndsAt). Final Turunu Oda Sahibi saymaz: o, bu cihazda ilk gösterildiği andan sayılır.
     */
    breakEndsAt(match: MatchSnapshot, stage: Stage, phaseEndsAt: Ms | null): Ms | null {
        if (stage === 'finalRound') {
            const since = this.finalRoundSince.get(match.id);
            return since === undefined ? null : since + ROUND_END_MS;
        }
        if (phaseEndsAt === null) return null;
        if (stage === 'roundOver') return phaseEndsAt + ROUND_INTRO_MS;
        if (stage === 'roundIntro') return phaseEndsAt;
        return null;
    }

    private finalRoundEnded(match: MatchSnapshot, now: number) {
        const since = this.finalRoundSince.get(match.id);
        return since !== undefined && now - since >= ROUND_END_MS;
    }

    /**
     * Şimdi çalınacak sesler ve uyarılar; her biri bu cihazda bir kez döner. Ekran açık olmasa da (sekme arka planda,
     * ağdan gelen her değişiklikte) sorulabilir. BAŞLA yalnızca Tur Açılışından yarışa geçiş görülünce; Tur ve Maç
     * sesi yalnızca Takımdaki Oyuncuya; Hedef Sayıyla biten Maçın sesi Final Turu gösterildikten sonra.
     * @param now epoch milisaniye
     */
    cues(match: MatchSnapshot, me: Me, now: number): Cue[] {
        const cues: Cue[] = [];
        if (this.raceJustStarted(match, me)) cues.push('go');
        const leg = this.legToPlay(match, me.id);
        if (leg && this.once(`turn:${leg.token}`)) {
            cues.push('tabAlert');
            const isFirstLeg = leg.race.leg === 0;
            if (!isFirstLeg) cues.push('turn');
        }
        if (me.teamId === null) return cues;

        const roundEnded = match.phase === 'roundOver' || match.endReason === 'target_reached';
        if (roundEnded && this.once(`round:${roundOf(match)}`))
            cues.push(me.teamId === match.roundWinner ? 'roundWin' : 'roundLose');
        const resultShown = match.endReason !== 'target_reached' || this.finalRoundEnded(match, now);
        const matchWon = match.phase === 'matchOver' && match.winner !== null;
        if (matchWon && resultShown && this.once(`match:${match.id}`))
            cues.push(me.teamId === match.winner ? 'victory' : 'defeat');
        return cues;
    }

    // Tur Açılışından yarışa geçiş bu cihazda görüldü mü. Görüldüyse o an Etap oynayan Oyuncunun Etabı hatırlanır.
    private raceJustStarted(match: MatchSnapshot, me: Me): boolean {
        const phase = viewKeyOf(match, match.phase);
        const seen = this.seenPhase;
        if (sameView(seen, phase)) return false;
        this.seenPhase = phase;
        const started = seen?.stage === 'roundIntro' && phase.stage === 'racing' && sameRound(seen, phase);
        if (started) this.introCountdownLeg = currentLeg(match, me.id)?.token ?? '';
        return started;
    }

    /** Bu Oyuncunun şimdi açması gereken Etap; bu cihazda bitirilmiş ve Oda Sahibinin onayı bekleyen Etap değil. */
    legToPlay(match: MatchSnapshot | null, myId: string): LegToPlay | null {
        return legToPlayNow(match, myId, this.lastFinishedLeg);
    }

    /**
     * Etabın Mini Oyunu açılıyor. Yarış başlarken Etabı oynamaya başlayan Tur Açılışının 3-2-1'ini gördü: ikinci bir
     * geri sayım yok. Devir olmadan bu Etaba geçildiyse önceki Etabın kartı geri sayımda (bir kez) gösterilir. Mini
     * Oyun Maç sonu Geri Bildirimi için hatırlanır.
     */
    startLeg(match: MatchSnapshot, leg: LegToPlay): LegStart {
        if (this.played.match !== match.id) this.played = { match: match.id, games: [] };
        if (!this.played.games.includes(leg.gameKey)) this.played.games.push(leg.gameKey);
        const notice = this.notice?.token === leg.token ? this.notice.card : undefined;
        this.notice = null;
        const countdownMs = leg.token === this.introCountdownLeg ? 0 : COUNTDOWN_MS;
        return { countdownMs, notice };
    }

    /**
     * Etap bu cihazda bitti. Hemen gösterilecek Etap Sonucu kartını döner; Devir olmadıysa kart sonraki Etabın geri
     * sayımına saklanır (Takım beklemez) ve undefined döner.
     */
    finishLeg(token: string, result: LegResultCard): Card | undefined {
        this.lastFinishedLeg = token;
        if (result.continues === null) return result.card;
        this.notice = { token: result.continues, card: result.card };
        return undefined;
    }

    /** Tur Sonunda kazanılan Sayı Skor Tablosuna animasyonla eklenecek mi: her Tur için bir kez true. */
    takeRoundPointsAnimation(match: MatchSnapshot): boolean {
        return this.once(`roundPoints:${roundOf(match)}`);
    }

    /**
     * Maç sonu Geri Bildirimi: Maç başına ilk soruluşta o Maçta bu cihazda açılan Mini Oyunlar (beğeni için),
     * sonrakilerde null.
     */
    takeFeedbackGames(matchId: string): string[] | null {
        if (!this.once(`feedback:${matchId}`)) return null;
        return this.played.match === matchId ? [...this.played.games] : [];
    }

    private once(key: string): boolean {
        if (this.done.has(key)) return false;
        this.done.add(key);
        return true;
    }
}
