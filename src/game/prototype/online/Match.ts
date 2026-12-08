// PROTOTİP: Maç ekranı. Düzen bütün aşamalarda aynıdır; Oyuncu aşama değişince nereye bakacağını bilir:
//  - Sol üstte Tur ve Hedef Sayı, solda Skor Tablosu. Bunlar yerinde kalır; Skor Tablosu yalnızca Sayılar değişince yenilenir.
//  - Sağ üstte bant: o aşamanın tek cümlelik özeti (sıra kimde, kaçıncı Etaptasın, Turu kim aldı, Maçı kim aldı).
//  - Sağda aşamanın içeriği; aşama değişince yandan kayarak gelir.
//  - Yarışta, oynamayan Oyuncuya bandın altında Canlı Yayın penceresi (FeedWindow); kapatılınca yerinde küçük bir
//    "Canlı Yayını aç" düğmesi kalır.
// Aşamalar:
//  - Tur arası: Tur Sonu (Turu alan Takım, son Etabı bitiren, Skor Tablosuna eklenen Sayı) ve hemen ardından
//    Tur Açılışı (Etap sırası, sonunda 3-2-1) aynı ekranda akar. Altta yarışın başlamasına kalan süre çubuğu.
//  - Yarış: yukarı tırmanan Takım sütunları (Avatarlar, Etap Sonucu rozetleri).
//  - Maç sonu: ZAFER / MAĞLUBİYET, podyum ve Etap Kralı.
// Sıra bu Oyuncuya geldiğinde o Etabın Mini Oyununu açar; Mini Oyun bitince buraya geri dönülür.
// Kararların hiçbiri burada verilmez: ekran yalnızca Oda Sahibinden gelen durumu çizer (ADR 0001).

import { GameObjects, Scene, Time } from 'phaser';
import { RoomSession } from './Room.ts';
import type { RoomSnapshot } from './RoomState.ts';
import {
    COUNTDOWN_MS,
    firstLegOf,
    legResult,
    ROUND_END_MS,
    ROUND_INTRO_MS,
    type MatchSnapshot,
    type TeamRace
} from './MatchState.ts';
import { gameName } from '../picker/games.ts';
import type { Card, MatchRun, MiniGame } from '../picker/MiniGame.ts';
import { STRIP_HEIGHT } from './RaceStrip.ts';
import { close as closeFeedback, feedbackButton, openMatchFeedback } from './Feedback.ts';
import { canReact, REACTIONS } from './reactions.ts';
import { legToken, legToPlayNow } from './legs.ts';
import { alertTurn, play } from './sound.ts';
import { scoreboard, type ScoreboardOptions } from './Scoreboard.ts';
import { FEED_MIN_H, FEED_OPEN_H, FeedWindow, fitFeed } from './FeedWindow.ts';
import { prepareArt } from '../../ui/art.ts';
import { seconds, up } from '../../ui/format.ts';
import { ACCENT, ALERT, GOOD, hex, HOVER, INK, MUTED, PANEL, teamColor, TRACK } from '../../ui/palette.ts';
import { enterScene, isLeaving, leaveScene, slideIn } from '../../ui/transitions.ts';
import {
    avatar,
    box,
    button,
    drawBox,
    floatReaction,
    label,
    medal,
    reactionBar,
    soundButton,
    type Spot
} from '../../ui/widgets.ts';

const LEG_CARD_MS = 2500; // Etap Sonucu kartı (Devir olduysa; Takım arkadaşı bu sırada oynamaya başlar)
const LAST_LEG_CARD_MS = 1500; // Turu bitiren Etabın kartı; ardından Tur Sonu
const ROUND_END_CARD_MS = 1200; // Mini Oyunun ortasındaki Oyuncuya "Tur bitti" kartı
const FEEDBACK_AFTER_MS = 4000; // Maç sonu Geri Bildirimi kutlamanın üstüne binmesin

// Ekranın sabit düzeni.
const AREA_X = 320; // sağ alan: aşamaya göre değişen içerik
const AREA_W = 684;
const AREA_MID = AREA_X + AREA_W / 2;
const BAND_Y = 16; // sağ üstteki bant
const BAND_H = 64;
const BOARD = { x: 20, y: 100, w: 270, rowHeight: 78 }; // Skor Tablosu, bütün aşamalarda burada
const BAR_Y = 664; // Tur arasında yarışa kalan süre çubuğu
const ABOVE_REACTION_BAR = 676;
const FEED_TOP = BAND_Y + BAND_H + 16; // Canlı Yayın penceresinin üstü (yarış sırasında, bandın altında)
const FEED_GAP = 14; // pencere ile Takım sütunları arası

// Bu cihazda en son bitirilen Etap. Oda Sahibinden onay gelene kadar aynı Etabı ikinci kez açmamak için.
let finishedLeg = '';
// Devir olmadıysa (sıradaki Takım arkadaşı bağlı değil) Etap Sonucu kartı sonraki Mini Oyunun geri sayımında gösterilir.
let pendingNotice: { token: string; card: Card } | null = null;
// Bu cihazda bir kez yapılan şeyler: sesler, sekme uyarısı. Sahne yeniden açılınca tekrar çalmasın.
const cued = new Set<string>();
let seenPhase = '';
// Tur Sonu Sayı animasyonu bu cihazda oynatılan Turlar: sahne yeniden açılınca tekrar oynamasın.
const animatedRounds = new Set<string>();
// Son Turun Tur Sonu gösterilmiş Maçlar. Maç, Turu alan Takım Hedef Sayıya ulaşınca biter; Maç sonundan önce
// o Turun Tur Sonu da gösterilir ki son Etabı kimin bitirdiği görülsün.
const finalRoundShown = new Set<string>();
// Yarış başladığı anda Etap oynayanlar. Onların Mini Oyunu geri sayımsız açılır: geri sayımları Tur Açılışınınkiydi.
let raceStart = { round: '', runners: new Set<string>() };

// Bu cihazda o Maçta açılan Mini Oyunlar (Maç sonu Geri Bildiriminde beğeni için) ve
// Maç sonu Geri Bildirimi sorulmuş Maçlar (her Maç için bir kez sorulur).
let played: { match: string; games: string[] } = { match: '', games: [] };
const askedFeedback = new Set<string>();

type Stage = MatchSnapshot['phase'] | 'finalRound';

const short = (value: string, max: number) => (value.length > max ? `${value.slice(0, Math.max(1, max - 1))}…` : value);
const once = (key: string, action: () => void) => {
    if (cued.has(key)) return;
    cued.add(key);
    action();
};

// Etap Sonucu kartı. Sırayı Oda Sahibinin yaydığı Etaplardan ve bu Oyuncunun ölçtüğü süreden hesaplar
// (haber Oda Sahibine henüz ulaşmadı). continues: Devir olmadı, sonraki Etabı da bu Oyuncu oynayacak.
// Turun son Etabını bitiren Turu (Hedef Sayıya ulaşıyorsa Maçı) aldı: kart bunu takım renginde söyler.
function legResultCard(
    room: RoomSnapshot,
    myId: string,
    race: TeamRace,
    legMs: number
): { card: Card; continues: string | null } {
    const match = room.match!;
    const title = seconds(legMs);
    if (race.leg + 1 >= match.games.length) {
        const winsMatch = match.scores[race.teamId] + 1 >= match.targetScore;
        return {
            card: {
                title: winsMatch ? 'Maçı aldınız!' : 'Turu aldınız!',
                lines: [`Son Etap: ${title}`],
                ms: LAST_LEG_CARD_MS,
                color: teamColor(race.teamId)
            },
            continues: null
        };
    }
    const { rank, rivals } = legResult(match.legs, race.leg, race.teamId, legMs);
    const standing = rivals > 0 ? `Şimdilik ${rank}.` : 'Şimdilik 1.';
    const nextId = race.order[race.leg + 1];
    const next = room.players.find(p => p.id === nextId);
    if (next && nextId !== myId)
        return { card: { title, lines: [standing, `Devir → ${next.name}`], ms: LEG_CARD_MS }, continues: null };
    return {
        card: { title: `Önceki Etap: ${title}`, lines: [`${standing} Sıradaki Etap da sende`], ms: 0 },
        continues: legToken(match, { teamId: race.teamId, leg: race.leg + 1 })
    };
}

// Mini Oyunun ortasındaki Oyuncuya: Turu (ya da Maçı) başka bir Takım bitirdi. Kaybettiğini renkli şeritte söyler.
function roundEndCard(room: RoomSnapshot, myId: string): Card {
    const match = room.match!;
    const over = match.phase === 'matchOver';
    const myTeam = room.players.find(p => p.id === myId)?.teamId ?? null;
    const card = (title: string, lines: string[], color?: number): Card => ({
        title,
        lines,
        ms: ROUND_END_CARD_MS,
        color
    });
    const winner = room.teams.find(t => t.id === match.roundWinner);
    if (!winner) {
        // Diğer Takımlar ayrıldı: Maç kalan Takımındır.
        if (over && myTeam !== null && match.winner === myTeam)
            return card('Maçı aldınız!', ['Diğer Takımlar Odadan ayrıldı'], teamColor(myTeam));
        return card(over ? 'Maç bitti!' : 'Tur bitti!', ['Diğer Takımlar Odadan ayrıldı']);
    }
    if (winner.id === myTeam) return card(over ? 'Maçı aldınız!' : 'Turu aldınız!', [], teamColor(myTeam));
    return card(over ? 'Maçı kaybettiniz' : 'Turu kaybettiniz', [`${over ? 'Maçı' : 'Turu'} ${winner.name} aldı`], INK);
}

export class Match extends Scene {
    private session!: RoomSession;
    private view!: GameObjects.Container; // o anki aşamanın içeriği (sağ alan); aşama değişince silinir
    private timers: Time.TimerEvent[] = []; // görünümün zamanlanmış işleri (geri sayım vb.)
    private viewKey = ''; // hangi görünüm çizili: aşama + Maç + Tur
    private spots = new Map<string, Spot>(); // görünümdeki Avatarların ekrandaki yeri (Tepkiler için)
    private board: GameObjects.GameObject[] = []; // Skor Tablosu; aşamalar arasında yerinde kalır
    private boardKey = ''; // Skor Tablosu hangi Sayılarla çizili
    private boardSpots = new Map<string, Spot>();
    private dirty = true;
    private feedback!: GameObjects.Container;
    private reactions!: GameObjects.Container;
    private feedWindow!: FeedWindow; // Canlı Yayın: aşamalar arasında yerinde kalır, video baştan açılmasın
    private roundText!: GameObjects.Text;
    private targetText!: GameObjects.Text;
    // Tur arası: yarışın başlamasına kalan süre. Tur Sonu ve Tur Açılışı boyunca tek çubuk olarak akar.
    private breakBar!: GameObjects.Container;
    private breakLabel!: GameObjects.Text;
    private breakLeft!: GameObjects.Text;
    private breakFill!: GameObjects.Rectangle;
    private breakEnds = 0;
    private breakTotal = 1;

    constructor() {
        super('Match');
    }

    init(data: { session: RoomSession }) {
        this.session = data.session;
        this.timers = [];
        this.viewKey = '';
        this.spots = new Map();
        this.board = [];
        this.boardKey = '';
        this.boardSpots = new Map();
        this.dirty = true;
    }

    create() {
        enterScene(this);
        this.scene.stop('RaceStrip'); // şerit yalnızca Mini Oyun oynanırken görünür
        prepareArt(this);
        // Önceki Maçın sonunda açık bırakılan Geri Bildirim penceresi yeni Maçın önünü kapatmasın.
        if (this.session.room.match?.phase !== 'matchOver') closeFeedback('match_end');
        soundButton(this, 20, 752);
        label(this, 512, 752, this.session.isOwner ? 'ESC: Odadan ayrıl (Oda kapanır)' : 'ESC: Odadan ayrıl', 20, {
            color: hex(MUTED),
            origin: [0.5, 1]
        });
        // Geri Bildirim düğmesi yalnızca Maç bitince görünür; yarış sırasında dikkat dağıtmasın.
        // Sağ üst bandın üstüne binmesin diye sol altta, ses düğmesinin üstünde.
        this.feedback = feedbackButton(this, () => ({ room: this.session.room.id, match: this.session.room.match?.id }))
            .setPosition(110, 700)
            .setVisible(false);
        this.reactions = reactionBar(this, 1004 - 163, 718, reaction => this.react(reaction)).setDepth(20);
        this.feedWindow = new FeedWindow(this, this.session, {
            x: AREA_X + AREA_W / 2,
            y: FEED_TOP + FEED_OPEN_H / 2,
            w: 300
        });

        this.roundText = label(this, 24, 34, '', 40, { title: true, origin: [0, 0.5] });
        this.targetText = label(this, 26, 70, '', 22, { color: hex(MUTED), origin: [0, 0.5] });
        this.view = this.add.container(0, 0);
        this.breakLabel = label(this, AREA_X, BAR_Y - 16, '', 20, { head: true, origin: [0, 0.5] });
        this.breakLeft = label(this, AREA_X + AREA_W, BAR_Y - 16, '', 24, { origin: [1, 0.5], color: hex(MUTED) });
        this.breakFill = this.add.rectangle(AREA_X, BAR_Y, AREA_W, 10, INK).setOrigin(0);
        this.breakBar = this.add
            .container(0, 0, [
                this.breakLabel,
                this.breakLeft,
                this.add.rectangle(AREA_X, BAR_Y, AREA_W, 10, TRACK).setOrigin(0),
                this.breakFill
            ])
            .setVisible(false);

        this.session.onChange = () => {
            this.dirty = true;
            this.cue();
        };
        this.session.onClosed = reason => leaveScene(this, 'Home', { message: reason });
        this.session.onReaction = (from, reaction) => {
            if (this.sys.isActive()) this.showReaction(from, reaction);
        };
        // Canlı Yayın başlayınca ya da kapanınca yarış panosu pencereye yer açar ya da kapatır.
        this.session.feed.onChange = () => {
            this.dirty = true;
        };

        const onKeyDown = (event: KeyboardEvent) => {
            const reaction = Number(event.key) - 1;
            if (reaction >= 0 && reaction < REACTIONS.length && !event.repeat) return this.react(reaction);
            if (event.key !== 'Escape') return;
            this.session.leave();
            leaveScene(this, 'Home', {});
        };
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => {
            window.removeEventListener('keydown', onKeyDown);
            this.session.feed.onChange = () => {};
            this.feedWindow.destroy();
        });
        this.cue();
    }

    update() {
        if (isLeaving(this)) return;
        const match = this.session.room.match;
        if (!match) return void leaveScene(this, 'Lobby', { session: this.session }); // Maç bitti, Lobiye dönüldü

        const stage = this.stage(match);
        const key = `${stage}:${match.id}:${match.round}`;
        if (key !== this.viewKey) {
            const previous = this.viewKey;
            this.viewKey = key;
            this.dirty = false;
            this.drawBoard(match, stage);
            this.startBreak(match, stage, previous);
            this.build(match, stage, previous.startsWith('roundIntro:'));
            if (previous) slideIn(this, this.view); // sahnenin ilk görünümü sahneyle birlikte açılır
        } else if (this.dirty) {
            this.dirty = false;
            this.drawBoard(match, stage);
            // Yalnızca yarış panosu her değişiklikte yeniden çizilir; diğer görünümler bir kez çizilip canlandırılır.
            if (stage === 'racing') this.build(match, stage, false);
        }
        this.drawBreak(stage);
        this.feedWindow.update();

        this.feedback.setVisible(stage === 'matchOver');
        this.reactions.setVisible(canReact(match, this.session.myId));

        const leg = legToPlayNow(this.session.room.match, this.session.myId, finishedLeg);
        if (leg) this.playLeg(leg.token, leg.race, leg.gameKey);
    }

    // Ekranda hangi aşama çizilir. Maç bir Turun sonunda bittiyse önce o Turun Tur Sonu (finalRound), sonra Maç sonu.
    private stage(match: MatchSnapshot): Stage {
        if (match.phase === 'matchOver' && match.roundWinner !== null && !finalRoundShown.has(match.id))
            return 'finalRound';
        return match.phase;
    }

    // Arka plandaki sekmede de çalışması gereken uyarılar: Phaser'ın döngüsü sekme gizliyken durur, ağ olayları durmaz.
    private cue() {
        const match = this.session.room.match;
        if (!match) return;
        const phase = `${match.id}:${match.round}:${match.phase}`;
        if (phase !== seenPhase) {
            const wasRoundIntro = seenPhase === `${match.id}:${match.round}:roundIntro`;
            seenPhase = phase;
            if (wasRoundIntro && match.phase === 'racing') {
                raceStart = {
                    round: `${match.id}:${match.round}`,
                    runners: new Set(match.races.filter(r => !r.out).map(r => r.runner))
                };
                once(`go:${phase}`, () => play('go')); // Tur Açılışı bitti: BAŞLA!
            }
        }
        // Tur Sonu ve Maç sonu: Turu ya da Maçı alan Takımda zafer, diğerlerinde kayıp melodisi; İzleyicide ses yok.
        // Mini Oyunun ortasındaki Oyuncu bunu Maç ekranına dönünce (create → cue) duyar.
        const myTeam = this.myTeam();
        // Maç bir Turun sonunda bittiyse önce Tur sesi; Maç sesi Maç sonu ekranı açılınca (buildMatchOver).
        if (
            myTeam !== null &&
            (match.phase === 'roundOver' || (match.phase === 'matchOver' && match.roundWinner !== null))
        ) {
            once(`round:${match.id}:${match.round}`, () =>
                play(myTeam === match.roundWinner ? 'roundWin' : 'roundLose')
            );
        }
        if (myTeam !== null && match.phase === 'matchOver' && match.roundWinner === null && match.winner !== null) {
            once(`match:${match.id}`, () => play(myTeam === match.winner ? 'victory' : 'defeat'));
        }
        const leg = legToPlayNow(this.session.room.match, this.session.myId, finishedLeg);
        // Turun ilk Etabında BAŞLA sesi yeterli.
        if (leg)
            once(`turn:${leg.token}`, () => {
                alertTurn();
                if (leg.race.leg > 0) play('turn');
            });
    }

    private react(reaction: number) {
        if (canReact(this.session.room.match, this.session.myId)) this.session.react(reaction);
    }

    private showReaction(from: string, reaction: number) {
        const spot = this.spots.get(from) ?? this.boardSpots.get(from);
        if (spot) floatReaction(this, spot.x, spot.y - 8, reaction, 3);
        else floatReaction(this, 760 + Math.random() * 160, 680, reaction, 4); // ekranda Avatarı olmayan (ör. İzleyici)
        const feed = this.feedWindow.reactionSpot();
        if (feed) floatReaction(this, feed.x, feed.y, reaction, 4);
    }

    // Etabın Mini Oyununu açar ve ona Maçla konuşması için gereken fonksiyonları verir.
    private playLeg(token: string, race: TeamRace, gameKey: string) {
        const session = this.session;
        const round = session.room.match?.round;
        const matchId = session.room.match?.id ?? '';
        if (played.match !== matchId) played = { match: matchId, games: [] };
        if (!played.games.includes(gameKey)) played.games.push(gameKey);
        let closedReason: string | null = null;
        session.onChange = () => {};
        session.onClosed = reason => {
            closedReason = reason;
        };
        const notice = pendingNotice?.token === token ? pendingNotice.card : undefined;
        pendingNotice = null;
        const back = () => ({ key: 'Match', data: { session } });
        // Yarış başlarken Etabı oynamaya başlayan, Tur Açılışının 3-2-1'ini gördü: ikinci bir geri sayım yok.
        const sawIntroCountdown =
            race.leg === 0 && raceStart.round === `${matchId}:${round}` && raceStart.runners.has(session.myId);

        const run: MatchRun = {
            topInset: STRIP_HEIGHT,
            countdownMs: sawIntroCountdown ? 0 : COUNTDOWN_MS,
            notice,
            progress: fraction => session.reportProgress(fraction),
            done: legMs => {
                finishedLeg = token;
                const result = legResultCard(session.room, session.myId, race, legMs);
                session.completeLeg(legMs);
                // Devir olmadı: kart sonraki Mini Oyunun geri sayımında görünür, Takım beklemez.
                if (result.continues) {
                    pendingNotice = { token: result.continues, card: result.card };
                    return back();
                }
                return { ...back(), card: result.card };
            },
            exit: () => {
                if (closedReason !== null) return { key: 'Home', data: { message: closedReason } };
                const match = session.room.match;
                const stillMine =
                    match?.phase === 'racing' &&
                    match.races.some(r => r.runner === session.myId && legToken(match, r) === token);
                if (stillMine) return null;
                // Turu başka bir Takım bitirdi: önce kısa bir "Turu kaybettiniz" kartı, sonra Tur Sonu.
                if (match && match.round === round && (match.phase === 'roundOver' || match.phase === 'matchOver')) {
                    return { ...back(), card: roundEndCard(session.room, session.myId) };
                }
                return back();
            }
        };
        // Canlı Yayın Mini Oyun açılırken başlar; Etap bitip sıra başkasına geçince LiveFeed onu (Etap Sonucu kartından sonra) kendisi kapatır.
        leaveScene(this, gameKey, { match: run }, () => {
            this.scene.launch('RaceStrip', { session });
            session.feed.startFeed(this.game, STRIP_HEIGHT);
        });
    }

    // ---- Görünümler ----

    private keep<T extends GameObjects.GameObject>(obj: T): T {
        this.view.add(obj);
        return obj;
    }

    private later(ms: number, action: () => void) {
        this.timers.push(this.time.delayedCall(ms, action));
    }

    private kill(objects: GameObjects.GameObject[]) {
        objects.forEach(obj => {
            this.tweens.killTweensOf(obj);
            if (obj instanceof GameObjects.Container) this.kill(obj.list);
        });
    }

    private clearView() {
        this.timers.forEach(timer => timer.remove());
        this.timers = [];
        this.kill([this.view]);
        this.view.removeAll(true);
        this.view.setPosition(0, 0).setAlpha(1);
        this.spots.clear();
        this.feedWindow.place(null);
    }

    private build(match: MatchSnapshot, stage: Stage, fromRoundIntro: boolean) {
        this.clearView();
        this.roundText.setText(up(stage === 'matchOver' ? 'Maç sonu' : `Tur ${match.round}`));
        this.targetText.setText(up(`Hedef ${match.targetScore} Sayı`));
        if (stage === 'roundIntro') this.buildRoundIntro(match);
        else if (stage === 'racing') this.buildRacing(match, fromRoundIntro);
        else if (stage === 'roundOver' || stage === 'finalRound') this.buildRoundOver(match, stage === 'finalRound');
        else this.buildMatchOver(match);
    }

    // Skor Tablosu yalnızca Sayılar, Takımlar ya da üyeler değişince yeniden çizilir; aşama değişince yerinde kalır.
    // Tur Sonunda önce eski Sayılarla çizilir, sonra kazanılan Sayı animasyonla eklenir.
    private drawBoard(match: MatchSnapshot, stage: Stage) {
        const room = this.session.room;
        const myId = this.session.myId;
        const key = JSON.stringify([
            match.id,
            match.scores,
            match.races.map(r => r.out),
            room.teams.map(t => [t.id, t.name]),
            room.players.map(p => [p.id, p.teamId, p.avatar]),
            myId
        ]);
        if (key === this.boardKey) return;
        this.boardKey = key;
        this.kill(this.board);
        this.board.forEach(obj => obj.destroy());

        const options: ScoreboardOptions = { rowHeight: BOARD.rowHeight };
        const round = `${match.id}:${match.round}`;
        const winner = match.roundWinner;
        if ((stage === 'roundOver' || stage === 'finalRound') && winner !== null && !animatedRounds.has(round)) {
            animatedRounds.add(round);
            options.before = { ...match.scores, [winner]: match.scores[winner] - 1 };
            options.winner = winner;
            options.delay = 600;
        }
        const { objects, spots } = scoreboard(this, BOARD.x, BOARD.y, BOARD.w, room, myId, options);
        this.board = objects;
        this.boardSpots = spots;
    }

    // Tur arası süresi: Tur Sonu ile başlar ve Tur Açılışının sonuna (yarışın başlamasına) kadar tek çubuk olarak akar.
    // Maçın son Turunda çubuk Maç sonuna kadar akar.
    private startBreak(match: MatchSnapshot, stage: Stage, previous: string) {
        const now = Date.now();
        if (stage === 'finalRound') {
            this.breakTotal = ROUND_END_MS;
            this.breakEnds = now + ROUND_END_MS;
            this.breakLabel.setText(up('Maç sonucu'));
        } else if (stage === 'roundOver') {
            this.breakTotal = ROUND_END_MS + ROUND_INTRO_MS;
            this.breakEnds = now + this.breakTotal;
            this.breakLabel.setText(up(`Sıradaki Tur: ${match.round + 1}`));
        } else if (stage === 'roundIntro') {
            if (previous !== `roundOver:${match.id}:${match.round - 1}`) this.breakTotal = ROUND_INTRO_MS;
            this.breakEnds = now + ROUND_INTRO_MS;
            this.breakLabel.setText(up('Yarış başlıyor'));
        }
    }

    private drawBreak(stage: Stage) {
        const inBreak = stage === 'roundOver' || stage === 'roundIntro' || stage === 'finalRound';
        this.breakBar.setVisible(inBreak);
        if (!inBreak) return;
        const left = Math.max(0, this.breakEnds - Date.now());
        this.breakFill.setSize(AREA_W * Math.min(1, left / this.breakTotal), 10);
        this.breakLeft.setText(up(`${Math.ceil(left / 1000)} sn`));
    }

    private band(text: string, fill: number, options: { head?: boolean; size?: number } = {}) {
        this.keep(box(this, AREA_X, BAND_Y, AREA_W, BAND_H, { fill }));
        return this.keep(
            label(this, AREA_MID, BAND_Y + BAND_H / 2, text, options.size ?? 28, {
                head: options.head,
                shadow: options.head && fill !== PANEL,
                color: hex(fill === PANEL || fill === HOVER ? INK : PANEL)
            })
        );
    }

    private teamName(id: number | null) {
        return this.session.room.teams.find(t => t.id === id)?.name ?? '?';
    }

    private player(id: string | undefined) {
        return this.session.room.players.find(p => p.id === id);
    }

    private myTeam() {
        return this.player(this.session.myId)?.teamId ?? null;
    }

    private rules(gameKey: string | undefined) {
        if (!gameKey) return '';
        return (this.scene.get(gameKey) as MiniGame | null)?.gameHelp.replace(/\n/g, ' ') ?? '';
    }

    // Tur Açılışı: her Takım bir satır, Avatarlar Etap sırasıyla; altlarında Mini Oyun. Sonunda 3-2-1 (BAŞLA yarışla gelir).
    // İlk Etabı oynayan kuralları burada okur; onun Mini Oyunu ayrı bir geri sayım olmadan açılır.
    private buildRoundIntro(match: MatchSnapshot) {
        const me = this.session.myId;
        const myLeg = firstLegOf(match.races, me);
        if (myLeg === null) this.band('İzleyicisin: yarışı izle, Tepki gönder', PANEL);
        else {
            const myGame = gameName(match.games[myLeg]);
            this.band(myLeg === 0 ? `İlk Etap sende: ${myGame}` : `Sen ${myLeg + 1}. Etaptasın: ${myGame}`, ACCENT, {
                head: true
            });
        }
        const rules = myLeg === 0 ? this.rules(match.games[0]) : '';

        const left = AREA_X;
        const nameWidth = 150;
        const legs = match.games.length;
        const cellWidth = (AREA_W - nameWidth) / legs;
        const top = 96;
        const bottom = rules ? 540 : 628;
        const rowHeight = Math.min(118, (bottom - top - 24) / match.races.length);
        match.games.forEach((_, leg) => {
            this.keep(
                label(this, left + nameWidth + (leg + 0.5) * cellWidth, top + 8, `${leg + 1}. Etap`, 18, {
                    head: true,
                    color: hex(MUTED)
                })
            );
        });

        match.races.forEach((race, row) => {
            const y = top + 24 + row * rowHeight;
            const color = teamColor(race.teamId);
            const mine = race.order.includes(me);
            const rowStart = this.view.list.length;
            this.keep(
                drawBox(this.add.graphics(), left, y + 4, AREA_W, rowHeight - 10, {
                    fill: mine ? HOVER : PANEL,
                    shadow: 4,
                    line: 3
                })
            );
            this.keep(this.add.rectangle(left + 3, y + 7, 12, rowHeight - 16, color).setOrigin(0));
            this.keep(
                label(
                    this,
                    left + 24,
                    y + rowHeight / 2 - 12,
                    short(`${mine ? '▶ ' : ''}${this.teamName(race.teamId)}`, 11),
                    22,
                    { head: true, origin: [0, 0.5], color: hex(mine ? ACCENT : INK) }
                )
            );
            this.keep(
                label(
                    this,
                    left + 24,
                    y + rowHeight / 2 + 14,
                    race.out ? 'elendi' : `${match.scores[race.teamId]} Sayı`,
                    22,
                    { origin: [0, 0.5], color: hex(MUTED) }
                )
            );

            const size = Math.min(56, rowHeight - 50);
            race.order.forEach((playerId, leg) => {
                const x = left + nameWidth + (leg + 0.5) * cellWidth;
                const player = this.player(playerId);
                const ay = y + 8 + size / 2;
                const face = this.keep(
                    avatar(this, x, ay, player?.avatar ?? 0, size, color).setAlpha(player ? 1 : 0.4)
                );
                if (playerId === me)
                    this.tweens.add({ targets: face, y: ay - 6, duration: 300, yoyo: true, repeat: -1 });
                if (player) this.spots.set(playerId, { x, y: ay - size / 2 });
                const chars = Math.floor(cellWidth / 10);
                this.keep(label(this, x, ay + size / 2 + 12, short(player?.name ?? '(ayrıldı)', chars), 20));
                this.keep(
                    label(this, x, ay + size / 2 + 30, short(gameName(match.games[leg]), chars + 2), 17, {
                        color: hex(MUTED)
                    })
                );
            });
            // Elenen Takım bu Turu oynamaz: satırı soluk.
            if (race.out) this.view.list.slice(rowStart).forEach(obj => (obj as GameObjects.Image).setAlpha(0.4));
        });

        if (rules) {
            this.keep(box(this, AREA_X, 556, AREA_W, 76, { fill: HOVER, shadow: 4 }));
            this.keep(label(this, AREA_MID, 594, rules, 22, { wrap: AREA_W - 40 }));
        }

        // 3-2-1: Tur Açılışının son üç saniyesi. BAŞLA, yarış başlayınca (Oda Sahibinin işaretiyle) gelir.
        [3, 2, 1].forEach(count =>
            this.later(ROUND_INTRO_MS - count * 1000, () => {
                play('countdown');
                const number = this.keep(
                    label(this, AREA_MID, 340, String(count), 200, { head: true, shadow: true, color: hex(ALERT) })
                );
                this.tweens.add({
                    targets: number,
                    scale: { from: 1.4, to: 1 },
                    alpha: { from: 1, to: 0 },
                    duration: 900,
                    ease: 'Quad.easeIn'
                });
            })
        );
    }

    // Yarış: sağda Takım sütunları. Sütunlar aşağıdan yukarı tırmanır: 1. Etap altta, bitiş üstte.
    private buildRacing(match: MatchSnapshot, started: boolean) {
        const me = this.session.myId;
        this.drawMyStatusBand(match);

        const bottom = ABOVE_REACTION_BAR;
        const gap = 14;
        const count = match.races.length;
        const width = (AREA_W - gap * (count - 1)) / count;
        const legs = match.games.length;
        const head = 46;
        // Canlı Yayın varsa sütunlar yalnızca pencere (en az FEED_MIN_H) sığmıyorsa kısalır; kapalıysa "aç" düğmesine
        // yer kalır.
        const feedOn = match.phase === 'racing' && this.session.feed.target !== null;
        const feedSpace = feedOn ? FEED_MIN_H : this.feedWindow.offersOpen() ? FEED_OPEN_H : 0;
        let cell = Math.min(104, (bottom - 108 - head - 12) / legs);
        if (feedSpace > 0) cell = Math.min(cell, (bottom - FEED_TOP - feedSpace - FEED_GAP - head - 12) / legs);
        const height = head + 12 + cell * legs;
        const top = bottom - height;
        this.feedWindow.place(
            feedOn ? fitFeed({ x: AREA_X, y: FEED_TOP, w: AREA_W, h: top - FEED_GAP - FEED_TOP }) : null
        );

        match.races.forEach((race, column) => {
            const x = AREA_X + column * (width + gap);
            const color = teamColor(race.teamId);
            const mine = race.order.includes(me);
            const parts: GameObjects.GameObject[] = [];
            parts.push(drawBox(this.add.graphics(), x, top, width, height, { fill: mine ? HOVER : PANEL, shadow: 5 }));
            parts.push(this.add.rectangle(x + 4, top + 4, width - 8, head - 4, color).setOrigin(0));
            parts.push(
                label(
                    this,
                    x + width / 2,
                    top + head / 2 + 1,
                    `${mine ? '▶ ' : ''}${this.teamName(race.teamId)}${race.out ? ' (elendi)' : ''}`,
                    Math.min(22, width / 7),
                    { head: true, color: hex(PANEL) }
                )
            );
            this.drawFinishLine(parts, x, top + head, width);

            const size = Math.min(48, cell - 22);
            const chars = Math.max(4, Math.floor((width - size - 30) / 10));
            for (let leg = 0; leg < legs; leg++) {
                const cy = top + head + 12 + (legs - 1 - leg) * cell + cell / 2;
                const done = leg < race.leg;
                const current = leg === race.leg && match.phase === 'racing' && !race.out;
                const record = match.legs.find(l => l.leg === leg && l.teamId === race.teamId);
                const playerId = done ? (record?.player ?? race.order[leg]) : current ? race.runner : race.order[leg];
                const player = this.player(playerId);

                if (done)
                    parts.push(
                        this.add
                            .rectangle(x + 8, cy - cell / 2 + 3, width - 16, cell - 6, color)
                            .setOrigin(0)
                            .setAlpha(0.18)
                    );
                if (current) {
                    parts.push(
                        drawBox(this.add.graphics(), x + 8, cy - cell / 2 + 3, width - 16, cell - 6, {
                            fill: PANEL,
                            shadow: 0,
                            line: 3
                        })
                    );
                    parts.push(
                        this.add
                            .rectangle(x + 11, cy + cell / 2 - 9, (width - 22) * race.progress, 6, color)
                            .setOrigin(0)
                    );
                }
                const ax = x + 14 + size / 2;
                const face = avatar(this, ax, cy - 4, player?.avatar ?? 0, size, color).setAlpha(
                    player || done ? 1 : 0.4
                );
                parts.push(face);
                if (current) this.tweens.add({ targets: face, y: cy - 9, duration: 280, yoyo: true, repeat: -1 });
                if (player) this.spots.set(playerId, { x: ax, y: cy - 4 - size / 2 });
                const textX = ax + size / 2 + 8;
                parts.push(
                    label(this, textX, cy - 12, short(player?.name ?? '(ayrıldı)', chars), 22, {
                        origin: [0, 0.5],
                        color: hex(current ? INK : done ? INK : MUTED)
                    })
                );
                parts.push(
                    label(this, textX, cy + 10, short(gameName(match.games[leg]), chars + 2), 18, {
                        origin: [0, 0.5],
                        color: hex(MUTED)
                    })
                );

                // Etap Sonucu rozeti: rakipler bitirdikçe güncellenir; rakipsiz Etapta rozet yok.
                if (done) {
                    const { rank, rivals } = legResult(match.legs, leg, race.teamId);
                    const badge = rank !== null && rivals > 0 ? medal(this, x + width - 22, cy - 14, rank) : null;
                    if (badge) parts.push(badge);
                }
            }
            this.keep(this.add.container(0, 0, parts).setAlpha(race.out ? 0.4 : 1));
        });

        if (!started) return;
        // Tur Açılışından yarışa geçiş: BAŞLA! (görünümden bağımsız; pano yenilense de yarıda kalmaz)
        const go = label(this, AREA_MID, 384, 'BAŞLA!', 130, { head: true, shadow: true, color: hex(GOOD) }).setDepth(
            50
        );
        this.tweens.add({ targets: go, scale: { from: 1.4, to: 1 }, duration: 250, ease: 'Back.easeOut' });
        this.tweens.add({ targets: go, alpha: 0, delay: 650, duration: 350, onComplete: () => go.destroy() });
    }

    private drawFinishLine(parts: GameObjects.GameObject[], x: number, y: number, width: number) {
        const squares = Math.floor((width - 8) / 8);
        for (let i = 0; i < squares; i++) {
            parts.push(this.add.rectangle(x + 4 + i * 8, y, 8, 8, i % 2 ? PANEL : INK).setOrigin(0));
        }
    }

    private drawMyStatusBand(match: MatchSnapshot) {
        const me = this.session.myId;
        const race = match.races.find(r => r.order.includes(me));
        let text = 'İzleyicisin: yarışı izle, Tepki gönder';
        if (race?.out) text = 'Takımın elendi';
        else if (race) {
            const runner = this.player(race.runner)?.name ?? '?';
            const game = gameName(match.games[race.leg]);
            const myLegIndex = race.order.indexOf(me);
            const until = myLegIndex - race.leg;
            text = race.runner === me ? `Sıra sende: ${game}` : `${runner} oynuyor: ${game}`;
            if (race.runner !== me) text += until > 0 ? `  ·  Sıran ${until} Etap sonra` : '  ·  Etabını bitirdin';
        }
        this.band(text, race && !race.out ? teamColor(race.teamId) : PANEL);
    }

    // Tur Sonu: Turu alan Takım bantta, altında son Etabı bitiren Oyuncu. Sayı soldaki Skor Tablosuna eklenir (drawBoard).
    // final: Maçın son Turu; süre dolunca Maç sonu açılır.
    private buildRoundOver(match: MatchSnapshot, final: boolean) {
        const winner = match.roundWinner;
        const color = teamColor(winner);
        const myTeam = this.myTeam();
        const won = myTeam !== null && myTeam === winner;

        const title = this.band(won ? 'Turu aldınız!' : `Turu ${this.teamName(winner)} aldı`, color, {
            head: true,
            size: 40
        });
        this.tweens.add({ targets: title, scale: { from: 1.5, to: 1 }, duration: 350, ease: 'Back.easeOut' });

        this.drawFinisher(match, winner, color);

        // Sırada ne var: Etap sırası ya da Maç sonu aynı ekranda, birazdan burada.
        if (final) {
            this.keep(
                label(
                    this,
                    AREA_MID,
                    420,
                    `${this.teamName(winner)} ${match.targetScore} Sayıya ulaştı: Maç bitti`,
                    26,
                    { color: hex(MUTED) }
                )
            );
            this.later(ROUND_END_MS, () => finalRoundShown.add(match.id)); // update() Maç sonunu açar
        } else {
            this.keep(
                label(this, AREA_MID, 420, `Sırada Tur ${match.round + 1}: Etap sırası birazdan burada`, 26, {
                    color: hex(MUTED)
                })
            );
        }
    }

    private drawFinisher(match: MatchSnapshot, winner: number | null, color: number) {
        const last = [...match.legs].reverse().find(l => l.teamId === winner);
        const finisher = this.player(last?.player);
        this.keep(box(this, AREA_X, 110, AREA_W, 240));
        this.keep(
            label(this, AREA_X + 24, 140, 'Son Etabı bitiren', 20, { head: true, origin: [0, 0.5], color: hex(MUTED) })
        );
        const face = this.keep(avatar(this, AREA_X + 110, 246, finisher?.avatar ?? 0, 132, color));
        this.tweens.add({ targets: face, y: 236, duration: 360, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        if (finisher) this.spots.set(finisher.id, { x: AREA_X + 110, y: 180 });
        this.keep(label(this, AREA_X + 210, 226, finisher?.name ?? '(ayrıldı)', 44, { head: true, origin: [0, 0.5] }));
        if (last?.ms != null)
            this.keep(label(this, AREA_X + 210, 276, seconds(last.ms), 30, { origin: [0, 0.5], color: hex(MUTED) }));
    }

    // Maç sonu: kişiye özel sonuç bantta, podyum ve Etap Kralı. Nihai Sayılar soldaki Skor Tablosunda.
    private buildMatchOver(match: MatchSnapshot) {
        const winner = match.winner;
        const myTeam = this.myTeam();
        const won = myTeam !== null && myTeam === winner;
        const winnerName = this.teamName(winner);

        let headline = 'Maç bitti';
        let color = MUTED;
        if (winner !== null && myTeam === null) {
            headline = `Kazanan: ${winnerName}`;
            color = teamColor(winner);
        } else if (winner !== null) {
            headline = won ? 'ZAFER!' : 'MAĞLUBİYET';
            color = won ? ACCENT : ALERT;
        }
        let detail = 'Bütün Takımlar Odadan ayrıldı.';
        if (winner !== null) {
            detail =
                match.scores[winner] < match.targetScore
                    ? won
                        ? 'Diğer Takımlar ayrıldı: Maç sizin!'
                        : `Diğer Takımlar ayrıldı: Maçı ${winnerName} aldı.`
                    : `${winnerName} Takımı ${match.targetScore} Sayıya ilk ulaştı.`;
        }
        if (myTeam !== null && winner !== null) once(`match:${match.id}`, () => play(won ? 'victory' : 'defeat'));
        const title = this.band(headline, color, { head: true, size: 48 });
        this.tweens.add({ targets: title, scale: { from: 2, to: 1 }, duration: 450, ease: 'Back.easeOut' });
        this.keep(label(this, AREA_MID, 108, detail, 26));

        this.drawPodium(match);
        this.drawLegKing(match, AREA_MID - 214, 512);

        if (this.session.isOwner) {
            this.keep(
                button(this, AREA_MID, 672, 280, 48, 'Lobiye dön', () => this.session.endMatch(), {
                    fill: GOOD,
                    color: hex(PANEL),
                    size: 24
                })
            );
        } else {
            this.keep(
                label(this, AREA_MID, 672, 'Oda Sahibi Lobiye dönünce yeni Maç kurulabilir.', 24, { color: hex(MUTED) })
            );
        }

        // Geri Bildirim penceresi kutlamanın üstüne hemen binmesin. Oda Sahibi bu arada Lobiye dönse de sorulur;
        // Oyuncu bu arada Odadan ayrıldıysa (Giriş ekranı) sorulmaz.
        if (!askedFeedback.has(match.id)) {
            askedFeedback.add(match.id);
            const session = this.session;
            const scenes = this.game.scene;
            const games = played.match === match.id ? played.games : [];
            setTimeout(() => {
                const newMatchStarted = session.room.match && session.room.match.id !== match.id;
                if (newMatchStarted) return;
                if (scenes.isActive('Home')) return;
                openMatchFeedback(
                    { room: session.room.id, match: match.id },
                    games.map(key => ({ key, name: gameName(key) }))
                );
            }, FEEDBACK_AFTER_MS);
        }
    }

    // Podyum: ilk üç Takım, üstlerinde üyelerinin Avatarları. Birinci ortada ve en yüksekte.
    private drawPodium(match: MatchSnapshot) {
        const room = this.session.room;
        const ids = room.teams
            .map(t => t.id)
            .filter(id => id in match.scores)
            .sort(
                (a, b) =>
                    (b === match.winner ? 1 : 0) - (a === match.winner ? 1 : 0) ||
                    match.scores[b] - match.scores[a] ||
                    a - b
            )
            .slice(0, 3);
        const places = [
            { x: AREA_MID, h: 150 },
            { x: AREA_MID - 170, h: 105 },
            { x: AREA_MID + 170, h: 72 }
        ];
        const base = 448;
        ids.forEach((teamId, place) => {
            const { x, h } = places[place];
            const color = teamColor(teamId);
            this.keep(drawBox(this.add.graphics(), x - 66, base - h, 132, h, { fill: color }));
            this.keep(
                label(this, x, base - h / 2, String(place + 1), 56, { head: true, shadow: true, color: hex(PANEL) })
            );
            this.keep(
                label(this, x, base + 26, `${this.teamName(teamId)}  ${match.scores[teamId]}`, 22, { head: true })
            );
            const members = room.players.filter(p => p.teamId === teamId);
            members.forEach((player, i) => {
                const ax = x - 44 + (i % 3) * 44;
                const ay = base - h - 26 - Math.floor(i / 3) * 44;
                const face = this.keep(avatar(this, ax, ay, player.avatar, 40, color));
                this.spots.set(player.id, { x: ax, y: ay - 20 });
                if (teamId === match.winner)
                    this.tweens.add({
                        targets: face,
                        y: ay - 10,
                        duration: 300,
                        delay: i * 90,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Quad.easeOut'
                    });
            });
        });
    }

    // Etap Kralı: Maçta en çok Etap Sonucu birinciliği alan Oyuncu(lar). Birincilik yoksa gösterilmez. x, y sol üst köşe.
    private drawLegKing(match: MatchSnapshot, x: number, y: number) {
        const king = match.legKing;
        if (!king) return;
        this.keep(box(this, x, y, 428, 112, { fill: HOVER }));
        this.keep(this.add.image(x + 44, y + 56, 'crown').setScale(3));
        this.keep(label(this, x + 88, y + 26, 'Etap Kralı', 22, { head: true, origin: [0, 0.5] }));
        this.keep(
            label(this, x + 414, y + 26, `${king.firsts} birincilik`, 22, { origin: [1, 0.5], color: hex(MUTED) })
        );
        // Berabere kalanların hepsi Etap Kralıdır. Üçten fazlaysa adlar sığmaz, yalnızca Avatarlar gösterilir.
        const withNames = king.players.length <= 3;
        king.players.forEach((id, i) => {
            const player = this.player(id);
            const px = x + 88 + i * (withNames ? 112 : 42);
            this.keep(avatar(this, px + 18, y + 74, player?.avatar ?? 0, 36, teamColor(player?.teamId)));
            if (withNames)
                this.keep(
                    label(this, px + 42, y + 74, short(player?.name ?? '(ayrıldı)', 7), 22, { origin: [0, 0.5] })
                );
            if (player) this.spots.set(id, { x: px + 18, y: y + 56 });
        });
    }
}
