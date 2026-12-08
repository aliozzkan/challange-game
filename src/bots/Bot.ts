// GELİŞTİRME ARACI: Sahte Oyuncu. Ekranı ve Mini Oyunu yok; Odaya gerçek bir Oyuncu gibi (joinRoom ile) katılır,
// sırası gelince Etabını rastgele bir sürede "oynar" ve bitirir. Böylece tek başına çok oyunculu mantığı
// (Takımlar, Devir, Tur geçişi, kopan Oyuncu) deneyebilirsin. Oyuna ya da yayına karışmaz.

import { joinRoom, RoomSession } from '../game/prototype/online/Room';
import { randomId, type MatchSnapshot, type TeamRace } from '../game/prototype/online/MatchState';
import { AVATAR_COUNT } from '../game/prototype/online/avatars';
import { REACTIONS } from '../game/prototype/online/reactions';

export type BotOptions = {
    /** Bir Etabı en az bu kadar saniyede bitirir. */
    minSeconds: number;
    /** Bir Etabı en çok bu kadar saniyede bitirir. */
    maxSeconds: number;
    /** 0 ile 1 arası: bir Etabın ortasında Odadan kopma ihtimali. */
    flakiness: number;
};

const PROGRESS_EVERY_MS = 250;
const REJOIN_AFTER_SECONDS: [number, number] = [3, 6];
const REACT_CHANCE = 0.5;
const REACT_DELAY_MS: [number, number] = [500, 2500];
const DROP_AT_LEG_FRACTION: [number, number] = [0.2, 0.8];

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);
const roundKey = (match: MatchSnapshot) => `${match.id}:${match.round}`;
const legKey = (match: MatchSnapshot, race: TeamRace) => `${match.round}:${race.teamId}:${race.leg}`;

export class Bot {
    status = 'Bağlanmadı';
    /** Örn. "1. Etap · Hızlı Yazma · %40"; Etap oynamıyorsa boş. */
    detail = '';
    private session: RoomSession | null = null;
    private code = '';
    private stopped = false;
    // Ölçümde bot olarak işaretlensin; bütün botlar aynı tarayıcıda olduğu için her birinin kendi kimliği var.
    private readonly device = `bot-${randomId()}`;
    private readonly avatar = Math.floor(Math.random() * AVATAR_COUNT);
    private lastCheeredRoundOver = '';

    // Şu an "oynadığı" Etabın kimliği ve zamanlayıcıları. Etap bitince ya da elinden alınınca temizlenir.
    private currentLegKey: string | null = null;
    private finishedLegKey: string | null = null;
    private timers: ReturnType<typeof setTimeout>[] = [];
    private ticker: ReturnType<typeof setInterval> | null = null;

    /** @param changed Durumu değişince çağrılır; sayfa kendini yeniler. */
    constructor (
        readonly name: string,
        private readonly options: BotOptions,
        private readonly changed: () => void,
        private readonly log: (text: string) => void
    ) {}

    async join (code: string) {
        this.code = code;
        this.stopped = false;
        this.setStatus('Bağlanıyor…');
        try {
            const session = await joinRoom(code, this.name, this.avatar, { device: this.device, bot: true });
            if (this.stopped) return session.leave();
            this.session = session;
            session.onChange = () => this.onRoomChanged();
            session.onClosed = reason => { this.cancelLeg(); this.session = null; this.setStatus('Oda kapandı'); this.log(`${this.name}: ${reason}`); };
            this.setStatus('Odada (İzleyici)');
            this.log(`${this.name} Odaya katıldı.`);
            this.onRoomChanged();
        } catch (error) {
            this.setStatus('Katılamadı');
            this.log(`${this.name}: ${(error as Error).message}`);
        }
    }

    /** Botu tamamen durdurur: bekleyen yeniden katılma da iptal olur. */
    stop () {
        this.stopped = true;
        this.cancelLeg();
        this.leave();
        this.setStatus('Durduruldu');
    }

    // Kendi isteğiyle ayrılır. leave() "Oda kapandı" haberini de tetiklediği için önce onu susturuyoruz
    // (oyundaki ESC ile ayrılma da aynısını yapar).
    private leave () {
        if (this.session) this.session.onClosed = () => {};
        this.session?.leave();
        this.session = null;
    }

    // Sırası gelen bir Etap var mı?
    private onRoomChanged () {
        const session = this.session;
        const match = session?.room.match;
        const me = session?.myId;
        const race = match && match.phase === 'racing' ? match.races.find(r => r.runner === me) : undefined;

        if (session && match) this.maybeReact(match);

        if (!session || !match || !race) {
            this.cancelLeg();
            const player = session?.room.players.find(p => p.id === me);
            this.setStatus(!match ? 'Lobide' : player?.teamId == null ? 'Odada (İzleyici)' : 'Sırasını bekliyor');
            return;
        }

        const key = legKey(match, race);
        if (key === this.currentLegKey || key === this.finishedLegKey) return;
        this.cancelLeg();
        this.playLeg(key, race.leg, match.games[race.leg]);
    }

    // Tur Sonunda ara sıra bir Tepki: Tepkilerin ekranda görünüşünü tek başına denemek için.
    private maybeReact (match: MatchSnapshot) {
        if (match.phase !== 'roundOver' || this.lastCheeredRoundOver === roundKey(match)) return;
        this.lastCheeredRoundOver = roundKey(match);
        if (Math.random() < REACT_CHANCE) {
            const reaction = Math.floor(Math.random() * REACTIONS.length);
            setTimeout(() => this.session?.react(reaction), randomBetween(...REACT_DELAY_MS));
        }
    }

    private playLeg (key: string, leg: number, game: string) {
        const { minSeconds, maxSeconds, flakiness } = this.options;
        const duration = randomBetween(minSeconds, Math.max(minSeconds, maxSeconds)) * 1000;
        const startedAt = Date.now();
        this.currentLegKey = key;
        this.log(`${this.name}: ${leg + 1}. Etap (${game}) başladı, ~${(duration / 1000).toFixed(1)} sn sürecek.`);

        this.ticker = setInterval(() => {
            const fraction = Math.min(0.99, (Date.now() - startedAt) / duration);
            this.session?.reportProgress(fraction);
            this.detail = `${leg + 1}. Etap · ${game} · %${Math.round(fraction * 100)}`;
            this.changed();
        }, PROGRESS_EVERY_MS);
        this.setStatus('Etap oynuyor');

        // Etabın ortasında kopma: gerçek hayattaki sekme kapanması / internet kesilmesi gibi.
        if (Math.random() < flakiness) {
            this.timers.push(setTimeout(() => this.dropAndRejoin(), duration * randomBetween(...DROP_AT_LEG_FRACTION)));
            return;
        }
        this.timers.push(setTimeout(() => {
            this.finishedLegKey = key;
            this.cancelLeg();
            const legMs = Date.now() - startedAt;
            this.session?.completeLeg(legMs);
            this.log(`${this.name}: ${leg + 1}. Etabı bitirdi.`);
            this.setStatus('Etabı bitirdi');
        }, duration));
    }

    // Veda etmeden kopar; birkaç saniye sonra yeni biri olarak (İzleyici) geri döner.
    private dropAndRejoin () {
        this.log(`${this.name}: Etabın ortasında koptu!`);
        this.cancelLeg();
        this.leave();
        const wait = randomBetween(...REJOIN_AFTER_SECONDS);
        this.setStatus(`Koptu (${Math.round(wait)} sn sonra döner)`);
        setTimeout(() => { if (!this.stopped) void this.join(this.code); }, wait * 1000);
    }

    private cancelLeg () {
        this.timers.forEach(clearTimeout);
        this.timers = [];
        if (this.ticker) clearInterval(this.ticker);
        this.ticker = null;
        this.currentLegKey = null;
        this.detail = '';
    }

    private setStatus (status: string) {
        this.status = status;
        this.changed();
    }
}
