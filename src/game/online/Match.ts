// Maç ekranı. Düzen bütün aşamalarda aynıdır; Oyuncu aşama değişince nereye bakacağını bilir:
//  - Sol üstte Tur ve Hedef Sayı, solda Skor Tablosu (MatchBoard). Bunlar yerinde kalır; Skor Tablosu yalnızca Sayılar
//    değişince yenilenir.
//  - Sağ üstte bant: o aşamanın tek cümlelik özeti (sıra kimde, kaçıncı Etaptasın, Turu kim aldı, Maçı kim aldı).
//  - Sağda aşamanın içeriği; aşama değişince yandan kayarak gelir.
//  - Yarışta, oynamayan Oyuncuya bandın altında Canlı Yayın penceresi (FeedWindow); kapatılınca yerinde küçük bir
//    "Canlı Yayını aç" düğmesi kalır.
// Aşamalar (her birinin görünümü bir StageView):
//  - Tur arası: Tur Sonu (Turu alan Takım, son Etabı bitiren, Skor Tablosuna eklenen Sayı) ve hemen ardından
//    Tur Açılışı (Etap sırası, sonunda 3-2-1) aynı ekranda akar. Altta yarışın başlamasına kalan süre çubuğu.
//  - Yarış: yukarı tırmanan Takım sütunları (Avatarlar, Etap Sonucu rozetleri).
//  - Maç sonu: ZAFER / MAĞLUBİYET, podyum ve Etap Kralı.
// Sıra bu Oyuncuya geldiğinde o Etabın Mini Oyununu açar (LegLauncher); Mini Oyun bitince buraya geri dönülür.
// Kararların hiçbiri burada verilmez: ekran yalnızca Oda Sahibinden gelen durumu çizer (ADR 0001).

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room.ts';
import type { MatchSnapshot } from './MatchState.ts';
import { close as closeFeedback } from './Feedback.ts';
import { canReact } from './reactions.ts';
import { roomControls } from './roomControls.ts';
import { alertTurn, play } from './sound.ts';
import { FeedWindow } from './FeedWindow.ts';
import { MatchScreenMemory, sameView, viewKeyOf, type Cue, type Stage, type ViewKey } from './MatchScreenMemory.ts';
import { StageCanvas, type StageView } from './StageView.ts';
import { RoundIntroView } from './RoundIntroView.ts';
import { RacingView } from './RacingView.ts';
import { FinalRoundView, RoundOverView } from './RoundEndView.ts';
import { MatchOverView } from './MatchOverView.ts';
import { BreakBar } from './BreakBar.ts';
import { LegLauncher } from './LegLauncher.ts';
import { MatchBoard } from './MatchBoard.ts';
import { AREA_MID, FEED_TOP } from './matchLayout.ts';
import { teamOf } from './roomLookup.ts';
import { matchTimeText } from './matchTime.ts';
import { prepareArt } from '../ui/art.ts';
import { up } from '../ui/format.ts';
import { hex, MUTED } from '../ui/palette.ts';
import { enterScene, isLeaving, leaveScene, slideIn } from '../ui/transitions.ts';
import { floatReaction, label, ORIGIN } from '../ui/widgets.ts';

const FEED_OPEN_W = 300; // Canlı Yayın kapalıyken yerinde duran "aç" düğmesi
const ROUND_TEXT = { x: 24, y: 34, size: 40 } as const;
const TARGET_TEXT = { x: 26, y: 70, size: 22 } as const;
const TIME_TEXT = { x: 26, y: 96, size: 22 } as const;
const REACTION_ABOVE_AVATAR = 8;
const REACTION_SCALE = { onAvatar: 3, elsewhere: 4 } as const;
// Ekranda Avatarı olmayanın (ör. İzleyici) Tepkisi sağ altta bu aralıkta rastgele bir yerden uçar.
const LOOSE_REACTION = { x: 760, spread: 160, y: 680 } as const;

const playCue = (cue: Cue) => (cue === 'tabAlert' ? alertTurn() : play(cue));

export class Match extends Scene {
    private session!: RoomSession;
    private viewKey: ViewKey | null = null;
    private needsRedraw = true;
    private views!: Record<Stage, StageView>;
    private canvas!: StageCanvas; // o anki aşamanın görünümü (sağ alan)
    private board!: MatchBoard;
    private breakBar!: BreakBar;
    private feedWindow!: FeedWindow; // Canlı Yayın: aşamalar arasında yerinde kalır, video baştan açılmasın
    private legs!: LegLauncher;
    private reactions!: GameObjects.Container;
    private roundText!: GameObjects.Text;
    private targetText!: GameObjects.Text;
    private timeText!: GameObjects.Text;

    private readonly memory: MatchScreenMemory;

    // Phaser sahne nesnesini oyun boyunca bir kez kurar; bellek sahnenin her açılışında (Mini Oyundan dönüşte) aynı
    // kalır.
    constructor(memory = new MatchScreenMemory()) {
        super('Match');
        this.memory = memory;
    }

    init(data: { session: RoomSession }) {
        this.session = data.session;
        this.viewKey = null;
        this.needsRedraw = true;
    }

    create() {
        enterScene(this);
        this.scene.stop('RaceStrip'); // şerit yalnızca Mini Oyun oynanırken görünür
        prepareArt(this);
        // Önceki Maçın sonunda açık bırakılan Geri Bildirim penceresi yeni Maçın önünü kapatmasın.
        if (this.session.room.match?.phase !== 'matchOver') closeFeedback('match_end');
        this.reactions = roomControls(this, this.session, (from, reaction) => this.showReaction(from, reaction));
        this.feedWindow = new FeedWindow(this, this.session, { x: AREA_MID, top: FEED_TOP, w: FEED_OPEN_W });
        this.board = new MatchBoard(this, this.session, this.memory);
        this.legs = new LegLauncher(this, this.session, this.memory);

        this.roundText = label(this, ROUND_TEXT.x, ROUND_TEXT.y, '', ROUND_TEXT.size, {
            title: true,
            origin: ORIGIN.leftMiddle
        });
        this.targetText = label(this, TARGET_TEXT.x, TARGET_TEXT.y, '', TARGET_TEXT.size, {
            color: hex(MUTED),
            origin: ORIGIN.leftMiddle
        });
        this.timeText = label(this, TIME_TEXT.x, TIME_TEXT.y, '', TIME_TEXT.size, {
            color: hex(MUTED),
            origin: ORIGIN.leftMiddle
        });
        this.canvas = new StageCanvas(this, this.session);
        this.views = this.createViews();
        this.breakBar = new BreakBar(this);

        this.session.onChange = () => {
            this.needsRedraw = true;
            this.cue();
        };
        // Canlı Yayın başlayınca ya da kapanınca yarış panosu pencereye yer açar ya da kapatır.
        const stopFeedUpdates = this.session.feedViewer.subscribe(() => {
            this.needsRedraw = true;
        });

        this.events.once('shutdown', () => {
            stopFeedUpdates();
            this.feedWindow.destroy();
        });
        this.cue();
    }

    private createViews(): Record<Stage, StageView> {
        const canvas = this.canvas;
        return {
            roundIntro: new RoundIntroView(canvas),
            racing: new RacingView(canvas, this.feedWindow),
            roundOver: new RoundOverView(canvas),
            finalRound: new FinalRoundView(canvas),
            matchOver: new MatchOverView(canvas, this.memory)
        };
    }

    update() {
        if (isLeaving(this)) return;
        const match = this.session.room.match;
        if (!match) return void leaveScene(this, 'Lobby', { session: this.session }); // Maç bitti, Lobiye dönüldü

        const { stage, breakEndsAt } = this.memory.showFrame(match, Date.now(), this.session.phaseEndsAt);
        const key = viewKeyOf(match, stage);
        const view = this.views[stage];
        if (!sameView(this.viewKey, key)) this.open(match, view, key);
        else if (this.needsRedraw) this.refresh(match, view);
        this.breakBar.draw(breakEndsAt);
        this.timeText.setText(up(matchTimeText(this.session.matchEndsAt, Date.now())));
        this.feedWindow.update();
        this.reactions.setVisible(canReact(match, this.session.myId));

        const leg = this.memory.legToPlay(match, this.session.myId);
        if (leg) this.legs.play(match, leg);
    }

    private open(match: MatchSnapshot, view: StageView, key: ViewKey) {
        const previous = this.viewKey;
        this.viewKey = key;
        this.needsRedraw = false;
        this.drawBoard(match, view);
        const breakBar = view.breakBar?.(match, previous);
        if (breakBar) this.breakBar.start(breakBar);
        this.draw(match, view);
        view.opened?.(previous);
        if (previous) slideIn(this, this.canvas.container); // sahnenin ilk görünümü sahneyle birlikte açılır
        this.cue(); // Final Turundan sonra Maç sonu açılınca Maç sesi
    }

    private refresh(match: MatchSnapshot, view: StageView) {
        this.needsRedraw = false;
        this.drawBoard(match, view);
        if (view.redrawsOnChange) this.draw(match, view);
    }

    private draw(match: MatchSnapshot, view: StageView) {
        this.canvas.clear();
        this.roundText.setText(up(view.title(match)));
        this.targetText.setText(up(`Hedef ${match.targetScore} Sayı`));
        view.draw(match);
    }

    private drawBoard(match: MatchSnapshot, view: StageView) {
        if (view.addsRoundPoints) this.board.drawRoundEnd(match);
        else this.board.draw(match);
    }

    // Arka plandaki sekmede de çalışması gereken uyarılar: Phaser'ın döngüsü sekme gizliyken durur, ağ olayları durmaz.
    // Mini Oyunun ortasındaki Oyuncu Tur Sonu ve Maç sonu sesini Maç ekranına dönünce (create → cue) duyar.
    private cue() {
        const { room, myId } = this.session;
        if (!room.match) return;
        const me = { id: myId, teamId: teamOf(room, myId) };
        this.memory.takeCues(room.match, me, Date.now()).forEach(playCue);
    }

    private showReaction(from: string, reaction: number) {
        const spot = this.canvas.spots.get(from) ?? this.board.spotOf(from);
        if (spot) {
            floatReaction(this, spot.x, spot.y - REACTION_ABOVE_AVATAR, reaction, REACTION_SCALE.onAvatar);
        } else {
            const x = LOOSE_REACTION.x + Math.random() * LOOSE_REACTION.spread;
            floatReaction(this, x, LOOSE_REACTION.y, reaction, REACTION_SCALE.elsewhere);
        }
        const feed = this.feedWindow.reactionSpot();
        if (feed) floatReaction(this, feed.x, feed.y, reaction, REACTION_SCALE.elsewhere);
    }
}
