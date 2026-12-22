// Maç ekranının bu cihazdaki belleği. Maç ekranı sahnesi her Mini Oyundan dönüşte yeniden açılır; bir kez çalınan
// sesler, bitirilen Etap, sonraki Etaba taşınan Etap Sonucu kartı ve Maç sonu Geri Bildirimi sahneden uzun yaşar.
// Hangi aşamanın çizileceği, hangi sesin çalınacağı ve Mini Oyunun geri sayımı burada karar verilir; ekran yalnızca
// çizer. Ağ ya da ekran kodu yok (ADR 0001).

import { COUNTDOWN_MS, ROUND_END_MS, ROUND_INTRO_MS, type MatchPhase, type MatchSnapshot } from './MatchState.ts';
import type { Ms, PlayerId, TeamId } from './domain.ts';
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
export type Me = { id: PlayerId; teamId: TeamId | null };

/** Bu karede çizilecek aşama ve Tur arası çubuğunun bittiği an; çubuk yoksa ya da bitişi bilinmiyorsa null. */
export type Frame = { stage: Stage; breakEndsAt: Ms | null };

/** tabAlert: sekme arka plandaysa başlık yanıp söner (sound.ts alertTurn). Diğerleri sound.ts'teki ses adları. */
export type Cue = 'go' | 'turn' | 'roundWin' | 'roundLose' | 'victory' | 'defeat' | 'tabAlert';

/** Mini Oyunun açılışı: geri sayım (0 ise yok) ve geri sayım sırasında gösterilecek kart. */
export type LegStart = { countdownMs: Ms; notice?: Card };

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

// Oda Sahibinin saydığı Tur arası tek çubuk olarak akar: Tur Sonundan sonra Tur Açılışı da gelir.
function roundBreakEndsAt(phase: MatchPhase, phaseEndsAt: Ms | null): Ms | null {
    if (phaseEndsAt === null) return null;
    if (phase === 'roundOver') return phaseEndsAt + ROUND_INTRO_MS;
    if (phase === 'roundIntro') return phaseEndsAt;
    return null;
}

export class MatchScreenMemory {
    // Bu cihazda bir kez yapılanlar (sesler, sekme uyarısı, Sayı animasyonu, Geri Bildirim): sahne yeniden açılınca
    // tekrarlanmasın.
    private readonly done = new Set<string>();
    private seenPhase: ViewKey | null = null;
    // Yarış başladığı anda bu Oyuncunun oynadığı Etap: geri sayımı Tur Açılışınınkiydi.
    private introCountdownLeg = '';
    private lastFinishedLeg = '';
    private notice: { token: string; card: Card } | null = null;
    private readonly finalRoundSince = new Map<string, Ms>();
    private played: { match: string; games: string[] } = { match: '', games: [] };

    /**
     * Ekran bu kareyi çiziyor: ne çizileceğini döner. Maç Hedef Sayıyla bittiyse önce ROUND_END_MS boyunca
     * finalRound, sonra matchOver; Final Turunun süresini Oda Sahibi saymaz, bu cihazda ilk gösterildiği an (ilk
     * showFrame) hatırlanır ve süre oradan sayılır. Tur arası çubuğu Tur Sonu ve Tur Açılışında yarışın başlamasına,
     * Final Turunda Maç sonucuna kadar akar.
     * @param phaseEndsAt Oda Sahibinin saydığı Tur Açılışının ya da Tur Sonunun bu cihazın saatiyle bitişi
     *   (RoomSession.phaseEndsAt).
     */
    showFrame(match: MatchSnapshot, now: Ms, phaseEndsAt: Ms | null): Frame {
        if (!endsWithRoundWin(match))
            return { stage: match.phase, breakEndsAt: roundBreakEndsAt(match.phase, phaseEndsAt) };
        const since = this.finalRoundShownSince(match, now);
        if (now - since >= ROUND_END_MS) return { stage: 'matchOver', breakEndsAt: null };
        return { stage: 'finalRound', breakEndsAt: since + ROUND_END_MS };
    }

    private finalRoundShownSince(match: MatchSnapshot, now: Ms): Ms {
        const since = this.finalRoundSince.get(match.id) ?? now;
        this.finalRoundSince.set(match.id, since);
        return since;
    }

    // Final Turu ekranda gösterilmeye başlamadıysa (showFrame) bitmemiştir.
    private finalRoundEnded(match: MatchSnapshot, now: Ms) {
        const since = this.finalRoundSince.get(match.id);
        return since !== undefined && now - since >= ROUND_END_MS;
    }

    /**
     * Şimdi çalınacak sesler ve uyarılar; her biri bu cihazda bir kez döner. Ekran açık olmasa da (sekme arka planda,
     * ağdan gelen her değişiklikte) sorulabilir. BAŞLA yalnızca Tur Açılışından yarışa geçiş görülünce; Tur ve Maç
     * sesi yalnızca Takımdaki Oyuncuya; Hedef Sayıyla biten Maçın sesi Final Turu ekranda (showFrame) ROUND_END_MS
     * gösterildikten sonra.
     */
    takeCues(match: MatchSnapshot, me: Me, now: Ms): Cue[] {
        const cues: Cue[] = [];
        if (this.raceJustStarted(match, me)) cues.push('go');
        const leg = this.legToPlay(match, me.id);
        if (leg && this.once(`turn:${leg.token}`)) {
            cues.push('tabAlert');
            const isFirstLeg = leg.race.leg === 0;
            if (!isFirstLeg) cues.push('turn');
        }
        if (me.teamId === null) return cues;

        // Hedef Sayıya ulaşılan Tur da bir Takımın aldığı Turdur; o Turdan sonra aşama roundOver değil matchOver olur.
        const roundWon = match.phase === 'roundOver' || endsWithRoundWin(match);
        if (roundWon && this.once(`round:${roundOf(match)}`))
            cues.push(me.teamId === match.roundWinner ? 'roundWin' : 'roundLose');
        const resultShown = !endsWithRoundWin(match) || this.finalRoundEnded(match, now);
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
    legToPlay(match: MatchSnapshot | null, myId: PlayerId): LegToPlay | null {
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

// Maçı bitiren, bir Takımın aldığı Tur mu: Hedef Sayıya ulaşılan Tur ya da Final Turu.
const endsWithRoundWin = (match: MatchSnapshot) =>
    match.endReason === 'target_reached' || match.endReason === 'final_round';
