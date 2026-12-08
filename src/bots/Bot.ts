// GELİŞTİRME ARACI: Sahte Oyuncu. Ekranı ve Mini Oyunu yok; Odaya gerçek bir Oyuncu gibi (joinRoom ile) katılır,
// sırası gelince Etabını rastgele bir sürede "oynar" ve bitirir. Böylece tek başına çok oyunculu mantığı
// (Takımlar, Devir, Tur geçişi, kopan Oyuncu) deneyebilirsin. Oyuna ya da yayına karışmaz.

import { joinRoom, RoomSession } from '../game/prototype/online/Room.ts';
import { randomId } from '../game/ids.ts';
import type { MatchSnapshot } from '../game/prototype/online/MatchState.ts';
import type { RoomSnapshot } from '../game/prototype/online/RoomState.ts';
import { AVATAR_COUNT } from '../game/prototype/online/avatars.ts';
import { legToPlayNow, type LegToPlay } from '../game/prototype/online/legs.ts';
import { REACTIONS } from '../game/prototype/online/reactions.ts';
import { randomBelow } from '../game/random.ts';
import { BOT_DEVICE_PREFIX } from '../shared/measure.ts';
import { MS_PER_SECOND } from '../game/time.ts';

export type BotOptions = {
    /** Bir Etabı en az bu kadar saniyede bitirir. */
    minSeconds: number;
    /** Bir Etabı en çok bu kadar saniyede bitirir. */
    maxSeconds: number;
    /** 0 ile 1 arası: bir Etabın ortasında Odadan kopma ihtimali. */
    flakiness: number;
};

const PROGRESS_EVERY_MS = 250;
const REJOIN_AFTER_SECONDS = { min: 3, max: 6 };
const REACT_CHANCE = 0.5;
const REACT_DELAY_MS = { min: 500, max: 2500 };
const DROP_AT_LEG_FRACTION = { min: 0.2, max: 0.8 };
const MAX_PROGRESS = 0.99;
const PERCENT = 100;

const randomBetween = ({ min, max }: { min: number; max: number }) => min + Math.random() * (max - min);
const roundKey = (match: MatchSnapshot) => `${match.id}:${match.round}`;

export class Bot {
    private statusText = 'Bağlanmadı';
    private legText = '';
    private session: RoomSession | null = null;
    private code = '';
    private stopped = false;
    // Ölçümde bot olarak ayrılsın; bütün botlar aynı tarayıcıda olduğu için her birinin kendi kimliği var.
    private readonly device = `${BOT_DEVICE_PREFIX}${randomId()}`;
    private readonly avatar = randomBelow(AVATAR_COUNT);
    private lastCheeredRoundOver = '';

    // Şu an "oynadığı" Etabın anahtarı ve zamanlayıcıları. Etap bitince ya da elinden alınınca temizlenir.
    private playingLeg: string | null = null;
    private lastFinishedLeg = '';
    private timers: ReturnType<typeof setTimeout>[] = [];
    private ticker: ReturnType<typeof setInterval> | null = null;

    /** @param changed Durumu değişince çağrılır; sayfa kendini yeniler. */
    constructor(
        readonly name: string,
        private readonly options: BotOptions,
        private readonly changed: () => void,
        private readonly log: (text: string) => void
    ) {}

    get status(): string {
        return this.statusText;
    }

    /** Örn. "1. Etap · Hızlı Yazma · %40"; Etap oynamıyorsa boş. */
    get detail(): string {
        return this.legText;
    }

    async join(code: string) {
        this.code = code;
        this.stopped = false;
        this.setStatus('Bağlanıyor…');
        try {
            const session = await joinRoom(code, this.name, this.avatar, { device: this.device, bot: true });
            if (this.stopped) return session.leave();
            this.session = session;
            session.onChange = () => this.onRoomChanged();
            session.onClosed = reason => this.onClosed(reason);
            this.setStatus('Odada (İzleyici)');
            this.log(`${this.name} Odaya katıldı.`);
            this.onRoomChanged();
        } catch (error) {
            this.setStatus('Katılamadı');
            this.log(`${this.name}: ${(error as Error).message}`);
        }
    }

    /** Botu tamamen durdurur: bekleyen yeniden katılma da iptal olur. */
    stop() {
        this.stopped = true;
        this.cancelLeg();
        this.leave();
        this.setStatus('Durduruldu');
    }

    private leave() {
        this.session?.leave();
        this.session = null;
    }

    private onClosed(reason: string) {
        this.cancelLeg();
        this.session = null;
        this.setStatus('Oda kapandı');
        this.log(`${this.name}: ${reason}`);
    }

    private onRoomChanged() {
        const session = this.session;
        if (!session) return;
        const match = session.room.match;
        if (match) this.maybeReact(match);
        this.syncLeg(session);
    }

    // Sırası gelen Etabı başlatır; sıra elinden gittiyse oynadığı Etabı bırakır.
    private syncLeg(session: RoomSession) {
        const leg = legToPlayNow(session.room.match, session.myId, this.lastFinishedLeg);
        if (!leg) {
            this.cancelLeg();
            this.setStatus(waitingStatus(session.room, session.myId));
            return;
        }
        if (leg.token === this.playingLeg) return;
        this.cancelLeg();
        this.playLeg(leg);
    }

    // Tur Sonunda ara sıra bir Tepki: Tepkilerin ekranda görünüşünü tek başına denemek için.
    private maybeReact(match: MatchSnapshot) {
        if (match.phase !== 'roundOver' || this.lastCheeredRoundOver === roundKey(match)) return;
        this.lastCheeredRoundOver = roundKey(match);
        if (Math.random() < REACT_CHANCE) {
            const reaction = randomBelow(REACTIONS.length);
            setTimeout(() => this.session?.react(reaction), randomBetween(REACT_DELAY_MS));
        }
    }

    private playLeg({ token, race: { leg }, gameKey: game }: LegToPlay) {
        const { minSeconds, maxSeconds, flakiness } = this.options;
        const duration = randomBetween({ min: minSeconds, max: Math.max(minSeconds, maxSeconds) }) * MS_PER_SECOND;
        const startedAt = Date.now();
        this.playingLeg = token;
        this.log(
            `${this.name}: ${leg + 1}. Etap (${game}) başladı, ~${(duration / MS_PER_SECOND).toFixed(1)} sn sürecek.`
        );

        this.ticker = setInterval(() => {
            const fraction = Math.min(MAX_PROGRESS, (Date.now() - startedAt) / duration);
            this.session?.reportProgress(fraction);
            this.legText = `${leg + 1}. Etap · ${game} · %${Math.round(fraction * PERCENT)}`;
            this.changed();
        }, PROGRESS_EVERY_MS);
        this.setStatus('Etap oynuyor');

        // Etabın ortasında kopma: gerçek hayattaki sekme kapanması / internet kesilmesi gibi.
        if (Math.random() < flakiness) {
            this.timers.push(setTimeout(() => this.dropAndRejoin(), duration * randomBetween(DROP_AT_LEG_FRACTION)));
            return;
        }
        this.timers.push(
            setTimeout(() => {
                this.lastFinishedLeg = token;
                this.cancelLeg();
                const legMs = Date.now() - startedAt;
                this.session?.completeLeg(legMs);
                this.log(`${this.name}: ${leg + 1}. Etabı bitirdi.`);
                this.setStatus('Etabı bitirdi');
            }, duration)
        );
    }

    // Veda etmeden kopar; birkaç saniye sonra yeni biri olarak (İzleyici) geri döner.
    private dropAndRejoin() {
        this.log(`${this.name}: Etabın ortasında koptu!`);
        this.cancelLeg();
        this.leave();
        const wait = randomBetween(REJOIN_AFTER_SECONDS);
        this.setStatus(`Koptu (${Math.round(wait)} sn sonra döner)`);
        setTimeout(() => {
            if (!this.stopped) void this.join(this.code);
        }, wait * MS_PER_SECOND);
    }

    private cancelLeg() {
        this.timers.forEach(clearTimeout);
        this.timers = [];
        if (this.ticker) clearInterval(this.ticker);
        this.ticker = null;
        this.playingLeg = null;
        this.legText = '';
    }

    private setStatus(status: string) {
        this.statusText = status;
        this.changed();
    }
}

function waitingStatus(room: RoomSnapshot, myId: string): string {
    if (!room.match) return 'Lobide';
    const player = room.players.find(p => p.id === myId);
    return player?.teamId == null ? 'Odada (İzleyici)' : 'Sırasını bekliyor';
}
