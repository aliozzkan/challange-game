// PROTOTİP: Maç ekranı. Maçın her aşaması için bir görünüm çizer:
//  - Tur Açılışı: Takımların Etap sırası ve Mini Oyunlar, kişiye özel "Sen 2. Etaptasın", sonunda 3-2-1.
//  - Yarış: solda Skor Tablosu, sağda yukarı tırmanan Takım sütunları (Avatarlar, Etap Sonucu rozetleri).
//  - Tur Sonu: Turu alan Takım, son Etabı bitiren Oyuncu ve Skor Tablosuna eklenen Sayı.
//  - Maç sonu: ZAFER / MAĞLUBİYET, podyum, nihai Skor Tablosu ve Etap Kralı.
// Sıra bu Oyuncuya geldiğinde o Etabın Mini Oyununu açar; Mini Oyun bitince buraya geri dönülür.
// Kararların hiçbiri burada verilmez: ekran yalnızca Oda Sahibinden gelen durumu çizer (ADR 0001).

import { GameObjects, Scene, Time } from 'phaser';
import { RoomSession } from './Room';
import type { RoomSnapshot } from './RoomState';
import { ROUND_INTRO_MS, legResult, type MatchSnapshot, type TeamRace } from './MatchState';
import { GAMES } from '../picker/games';
import type { Card, MatchRun } from '../picker/MiniGame';
import { STRIP_HEIGHT } from './RaceStrip';
import { close as closeFeedback, feedbackButton, openMatchFeedback } from './Feedback';
import { canReact, REACTIONS } from './reactions';
import { alertTurn, play } from './sound';
import { scoreboard, scoreboardHeight } from './Scoreboard';
import {
    ACCENT, ALERT, avatar, box, button, drawBox, floatReaction, GOOD, hex, HOVER, INK, label, medal, MUTED, PANEL, prepareArt,
    reactionBar, seconds, soundButton, type Spot, teamColor
} from './ui';

const LEG_CARD_MS = 2500;        // Etap Sonucu kartı (Devir olduysa; Takım arkadaşı bu sırada oynamaya başlar)
const LAST_LEG_CARD_MS = 1500;   // Turu bitiren Etabın kartı; ardından Tur Sonu
const ROUND_END_CARD_MS = 1200;  // Mini Oyunun ortasındaki Oyuncuya "Tur bitti" kartı
const FEEDBACK_AFTER_MS = 4000;  // Maç sonu Geri Bildirimi kutlamanın üstüne binmesin

// Bu cihazda en son bitirilen Etap. Oda Sahibinden onay gelene kadar aynı Etabı ikinci kez açmamak için.
let finishedLeg = '';
// Devir olmadıysa (sıradaki Takım arkadaşı bağlı değil) Etap Sonucu kartı sonraki Mini Oyunun geri sayımında gösterilir.
let pendingNotice: { token: string; card: Card } | null = null;
// Bu cihazda bir kez yapılan şeyler: sesler, sekme uyarısı. Sahne yeniden açılınca tekrar çalmasın.
const cued = new Set<string>();
let seenPhase = '';

// Bu cihazda o Maçta açılan Mini Oyunlar (Maç sonu Geri Bildiriminde beğeni için) ve
// Maç sonu Geri Bildirimi sorulmuş Maçlar (her Maç için bir kez sorulur).
let played: { match: string; games: string[] } = { match: '', games: [] };
const askedFeedback = new Set<string>();

const gameName = (key: string | undefined) => key === undefined ? '?' : GAMES.find(g => g.key === key)?.name ?? key;
const legToken = (match: MatchSnapshot, race: TeamRace) => `${match.id}:${match.round}:${race.teamId}:${race.leg}`;
const short = (value: string, max: number) => value.length > max ? `${value.slice(0, Math.max(1, max - 1))}…` : value;
const once = (key: string, action: () => void) => {
    if (cued.has(key)) return;
    cued.add(key);
    action();
};

// Şu an bu Oyuncunun oynaması gereken bir Etap var mı?
function myLeg (session: RoomSession) {
    const match = session.room.match;
    if (!match || match.phase !== 'racing') return null;
    const race = match.races.find(r => r.runner === session.myId && !r.out);
    if (!race) return null;
    const token = legToken(match, race);
    if (token === finishedLeg) return null;   // az önce bitirdim, onay bekleniyor
    return { token, race, gameKey: match.games[race.leg] };
}

// Etap Sonucu kartı. Sırayı Oda Sahibinin yaydığı Etaplardan ve bu Oyuncunun ölçtüğü süreden hesaplar
// (haber Oda Sahibine henüz ulaşmadı). continues: Devir olmadı, sonraki Etabı da bu Oyuncu oynayacak.
function legResultCard (room: RoomSnapshot, myId: string, race: TeamRace, legMs: number): { card: Card; continues: string | null } {
    const match = room.match!;
    const title = seconds(legMs);
    const { rank, rivals } = legResult(match.legs, race.leg, race.teamId, legMs);
    const standing = rivals > 0 ? `Şimdilik ${rank}.` : 'Şimdilik 1.';
    if (race.leg + 1 >= match.games.length) {
        return { card: { title, lines: [rivals > 0 ? standing : 'Rakipler bu Etaba yetişemedi'], ms: LAST_LEG_CARD_MS }, continues: null };
    }
    const nextId = race.order[race.leg + 1];
    const next = room.players.find(p => p.id === nextId);
    if (next && nextId !== myId) return { card: { title, lines: [standing, `Devir → ${next.name}`], ms: LEG_CARD_MS }, continues: null };
    return {
        card: { title: `Önceki Etap: ${title}`, lines: [`${standing} Sıradaki Etap da sende`], ms: 0 },
        continues: `${match.id}:${match.round}:${race.teamId}:${race.leg + 1}`
    };
}

export class Match extends Scene {
    private session!: RoomSession;
    private view: GameObjects.GameObject[] = [];       // o anki görünümün nesneleri; görünüm değişince silinir
    private timers: Time.TimerEvent[] = [];            // görünümün zamanlanmış işleri (geri sayım vb.)
    private viewKey = '';                              // hangi görünüm çizili: aşama + Maç + Tur
    private spots = new Map<string, Spot>();           // Oyuncuların Avatarlarının ekrandaki yeri (Tepkiler için)
    private dirty = true;
    private feedback!: GameObjects.Container;
    private reactions!: GameObjects.Container;

    constructor () {
        super('Match');
    }

    init (data: { session: RoomSession }) {
        this.session = data.session;
        this.view = [];
        this.timers = [];
        this.viewKey = '';
        this.spots = new Map();
        this.dirty = true;
    }

    create () {
        this.registry.set('inMatch', false);
        this.scene.stop('RaceStrip');   // şerit yalnızca Mini Oyun oynanırken görünür
        prepareArt(this);
        // Önceki Maçın sonunda açık bırakılan Geri Bildirim penceresi yeni Maçın önünü kapatmasın.
        if (this.session.room.match?.phase !== 'matchOver') closeFeedback('match_end');
        soundButton(this, 20, 752);
        label(this, 512, 752, this.session.isOwner ? 'ESC: Odadan ayrıl (Oda kapanır)' : 'ESC: Odadan ayrıl', 20,
            { color: hex(MUTED), origin: [0.5, 1] });
        // Geri Bildirim düğmesi yalnızca Maç bitince görünür; yarış sırasında dikkat dağıtmasın.
        this.feedback = feedbackButton(this, () => ({ room: this.session.room.id, match: this.session.room.match?.id })).setVisible(false);
        this.reactions = reactionBar(this, 1004 - 163, 718, reaction => this.react(reaction)).setDepth(20);

        this.session.onChange = () => {
            this.dirty = true;
            this.cue();
        };
        this.session.onClosed = reason => this.scene.start('Home', { message: reason });
        this.session.onReaction = (from, reaction) => { if (this.sys.isActive()) this.showReaction(from, reaction); };

        const onKeyDown = (event: KeyboardEvent) => {
            const reaction = Number(event.key) - 1;
            if (reaction >= 0 && reaction < REACTIONS.length && !event.repeat) return this.react(reaction);
            if (event.key !== 'Escape') return;
            this.session.onClosed = () => {};
            this.session.leave();
            this.scene.start('Home', {});
        };
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
        this.cue();
    }

    update () {
        const match = this.session.room.match;
        if (!match) return void this.scene.start('Lobby', { session: this.session });   // Maç bitti, Lobiye dönüldü

        const key = `${match.phase}:${match.id}:${match.round}`;
        if (key !== this.viewKey) {
            const fromRoundIntro = this.viewKey.startsWith('roundIntro:');
            this.viewKey = key;
            this.dirty = false;
            this.build(match, fromRoundIntro);
        } else if (this.dirty) {
            this.dirty = false;
            // Yalnızca yarış panosu her değişiklikte yeniden çizilir; diğer görünümler bir kez çizilip canlandırılır.
            if (match.phase === 'racing') this.build(match, false);
        }

        this.feedback.setVisible(match.phase === 'matchOver');
        this.reactions.setVisible(canReact(match, this.session.myId));

        const leg = myLeg(this.session);
        if (leg) this.playLeg(leg.token, leg.race, leg.gameKey);
    }

    // Arka plandaki sekmede de çalışması gereken uyarılar: Phaser'ın döngüsü sekme gizliyken durur, ağ olayları durmaz.
    private cue () {
        const match = this.session.room.match;
        if (!match) return;
        const phase = `${match.id}:${match.round}:${match.phase}`;
        if (phase !== seenPhase) {
            const wasRoundIntro = seenPhase === `${match.id}:${match.round}:roundIntro`;
            seenPhase = phase;
            if (wasRoundIntro && match.phase === 'racing') once(`go:${phase}`, () => play('go'));   // Tur Açılışı bitti: BAŞLA!
        }
        // Tur Sonu ve Maç sonu: Turu ya da Maçı alan Takımda zafer, diğerlerinde kayıp melodisi; İzleyicide ses yok.
        // Mini Oyunun ortasındaki Oyuncu bunu Maç ekranına dönünce (create → cue) duyar.
        const myTeam = this.myTeam();
        if (myTeam !== null && match.phase === 'roundOver') {
            once(`round:${match.id}:${match.round}`, () => play(myTeam === match.roundWinner ? 'roundWin' : 'roundLose'));
        }
        if (myTeam !== null && match.phase === 'matchOver' && match.winner !== null) {
            once(`match:${match.id}`, () => play(myTeam === match.winner ? 'victory' : 'defeat'));
        }
        const leg = myLeg(this.session);
        // Sıran geldi. Turun ilk Etabında BAŞLA sesi yeterli.
        if (leg) once(`turn:${leg.token}`, () => {
            alertTurn();
            if (leg.race.leg > 0) play('turn');
        });
    }

    private react (reaction: number) {
        if (canReact(this.session.room.match, this.session.myId)) this.session.react(reaction);
    }

    private showReaction (from: string, reaction: number) {
        const spot = this.spots.get(from);
        if (spot) floatReaction(this, spot.x, spot.y - 8, reaction, 3);
        else floatReaction(this, 760 + Math.random() * 160, 680, reaction, 4);   // ekranda Avatarı olmayan (ör. İzleyici)
    }

    // Etabın Mini Oyununu açar ve ona Maçla konuşması için gereken fonksiyonları verir.
    private playLeg (token: string, race: TeamRace, gameKey: string) {
        const session = this.session;
        const round = session.room.match?.round;
        const matchId = session.room.match?.id ?? '';
        if (played.match !== matchId) played = { match: matchId, games: [] };
        if (!played.games.includes(gameKey)) played.games.push(gameKey);
        let closedReason: string | null = null;
        session.onChange = () => {};
        session.onClosed = reason => { closedReason = reason; };
        const notice = pendingNotice?.token === token ? pendingNotice.card : undefined;
        pendingNotice = null;
        const back = () => ({ key: 'Match', data: { session } });

        const run: MatchRun = {
            topInset: STRIP_HEIGHT,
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
                const stillMine = match?.phase === 'racing' && match.races.some(r => r.runner === session.myId && legToken(match, r) === token);
                if (stillMine) return null;
                // Turu başka bir Takım bitirdi: önce kısa bir "Tur bitti" kartı, sonra Tur Sonu.
                if (match && match.round === round && (match.phase === 'roundOver' || match.phase === 'matchOver')) {
                    const winner = session.room.teams.find(t => t.id === match.roundWinner)?.name;
                    const lines = winner ? [`Turu ${winner} aldı`] : ['Diğer Takımlar Odadan ayrıldı'];
                    return { ...back(), card: { title: match.phase === 'matchOver' ? 'Maç bitti!' : 'Tur bitti!', lines, ms: ROUND_END_CARD_MS } };
                }
                return back();
            }
        };
        this.registry.set('inMatch', true);
        this.scene.launch('RaceStrip', { session });   // launch: bu sahneyi kapatmadan yanında bir sahne daha açar
        this.scene.start(gameKey, { match: run });
    }

    // ---- Görünümler ----

    private keep<T extends GameObjects.GameObject> (obj: T): T {
        this.view.push(obj);
        return obj;
    }

    private later (ms: number, action: () => void) {
        this.timers.push(this.time.delayedCall(ms, action));
    }

    private clearView () {
        this.timers.forEach(timer => timer.remove());
        this.timers = [];
        const kill = (obj: GameObjects.GameObject) => {
            this.tweens.killTweensOf(obj);
            if (obj instanceof GameObjects.Container) obj.list.forEach(kill);
        };
        this.view.forEach(obj => { kill(obj); obj.destroy(); });
        this.view = [];
        this.spots.clear();
    }

    private build (match: MatchSnapshot, fromRoundIntro: boolean) {
        this.clearView();
        if (match.phase === 'roundIntro') this.buildRoundIntro(match);
        else if (match.phase === 'racing') this.buildRacing(match, fromRoundIntro);
        else if (match.phase === 'roundOver') this.buildRoundOver(match);
        else this.buildMatchOver(match);
    }

    private teamName (id: number | null) {
        return this.session.room.teams.find(t => t.id === id)?.name ?? '?';
    }

    private player (id: string | undefined) {
        return this.session.room.players.find(p => p.id === id);
    }

    private myTeam () {
        return this.player(this.session.myId)?.teamId ?? null;
    }

    // Tur Açılışı: her Takım bir satır, Avatarlar Etap sırasıyla; altlarında Mini Oyun. Sonunda 3-2-1 (BAŞLA yarışla gelir).
    private buildRoundIntro (match: MatchSnapshot) {
        const me = this.session.myId;
        this.keep(label(this, 512, 58, `Tur ${match.round}`, 72, { head: true, shadow: true, color: hex(PANEL) }));
        this.keep(label(this, 512, 112, 'Etap sırası', 26, { color: hex(MUTED) }));

        const left = 40;
        const nameWidth = 170;
        const legs = match.games.length;
        const cellWidth = (984 - left - nameWidth) / legs;
        const top = 150;
        const rowHeight = Math.min(118, (566 - top - 24) / match.races.length);
        match.games.forEach((_, leg) => {
            this.keep(label(this, left + nameWidth + (leg + 0.5) * cellWidth, top + 8, `${leg + 1}. Etap`, 18, { head: true, color: hex(MUTED) }));
        });

        match.races.forEach((race, row) => {
            const y = top + 24 + row * rowHeight;
            const color = teamColor(race.teamId);
            const mine = race.order.includes(me);
            const rowStart = this.view.length;
            this.keep(drawBox(this.add.graphics(), left, y + 4, 944, rowHeight - 10, { fill: mine ? HOVER : PANEL, shadow: 4, line: 3 }));
            this.keep(this.add.rectangle(left + 3, y + 7, 12, rowHeight - 16, color).setOrigin(0));
            this.keep(label(this, left + 26, y + rowHeight / 2 - 12, `${mine ? '▶ ' : ''}${this.teamName(race.teamId)}${race.out ? ' (elendi)' : ''}`, 22,
                { head: true, origin: [0, 0.5], color: hex(mine ? ACCENT : INK) }));
            this.keep(label(this, left + 26, y + rowHeight / 2 + 14, `${match.scores[race.teamId]} Sayı`, 22, { origin: [0, 0.5], color: hex(MUTED) }));

            const size = Math.min(56, rowHeight - 50);
            race.order.forEach((playerId, leg) => {
                const x = left + nameWidth + (leg + 0.5) * cellWidth;
                const player = this.player(playerId);
                const ay = y + 8 + size / 2;
                const face = this.keep(avatar(this, x, ay, player?.avatar ?? 0, size, color).setAlpha(player ? 1 : 0.4));
                if (playerId === me) this.tweens.add({ targets: face, y: ay - 6, duration: 300, yoyo: true, repeat: -1 });
                if (player) this.spots.set(playerId, { x, y: ay - size / 2 });
                const chars = Math.floor(cellWidth / 10);
                this.keep(label(this, x, ay + size / 2 + 12, short(player?.name ?? '(ayrıldı)', chars), 20));
                this.keep(label(this, x, ay + size / 2 + 30, short(gameName(match.games[leg]), chars + 2), 17, { color: hex(MUTED) }));
            });
            // Elenen Takım bu Turu oynamaz: satırı soluk.
            if (race.out) this.view.slice(rowStart).forEach(obj => (obj as GameObjects.Image).setAlpha(0.4));
        });

        // Kişiye özel vurgu.
        const myRace = match.races.find(r => r.order.includes(me));
        const myIndex = myRace ? myRace.order.indexOf(me) : -1;
        this.keep(box(this, 212, 590, 600, 58, { fill: myRace ? ACCENT : PANEL }));
        this.keep(label(this, 512, 620, myRace
            ? `Sen ${myIndex + 1}. Etaptasın: ${gameName(match.games[myIndex])}`
            : 'İzleyicisin: yarışı izle, Tepki gönder', 30, { head: !!myRace, color: hex(myRace ? PANEL : INK) }));

        // 3-2-1: Tur Açılışının son üç saniyesi. BAŞLA, yarış başlayınca (Oda Sahibinin işaretiyle) gelir.
        [3, 2, 1].forEach(count => this.later(ROUND_INTRO_MS - count * 1000, () => {
            play('countdown');
            const number = this.keep(label(this, 512, 380, String(count), 200, { head: true, shadow: true, color: hex(ALERT) }).setDepth(40));
            this.tweens.add({ targets: number, scale: { from: 1.4, to: 1 }, alpha: { from: 1, to: 0 }, duration: 900, ease: 'Quad.easeIn' });
        }));
    }

    // Yarış: solda Skor Tablosu, sağda Takım sütunları. Sütunlar aşağıdan yukarı tırmanır: 1. Etap altta, bitiş üstte.
    private buildRacing (match: MatchSnapshot, started: boolean) {
        const room = this.session.room;
        const me = this.session.myId;

        this.keep(label(this, 24, 34, `Tur ${match.round}`, 40, { head: true, shadow: true, color: hex(PANEL), origin: [0, 0.5] }));
        this.keep(label(this, 26, 70, `Hedef ${match.targetScore} Sayı`, 22, { color: hex(MUTED), origin: [0, 0.5] }));
        this.drawStatus(match);

        const board = scoreboard(this, 20, 100, 270, room, me, { rowHeight: 78 });
        board.objects.forEach(obj => this.keep(obj));
        board.spots.forEach((spot, id) => this.spots.set(id, spot));

        const areaLeft = 320;
        const areaWidth = 684;
        const bottom = 676;   // altında Tepki çubuğu
        const gap = 14;
        const count = match.races.length;
        const width = (areaWidth - gap * (count - 1)) / count;
        const legs = match.games.length;
        const head = 46;
        const cell = Math.min(104, (bottom - 108 - head - 12) / legs);
        const height = head + 12 + cell * legs;
        const top = bottom - height;

        match.races.forEach((race, column) => {
            const x = areaLeft + column * (width + gap);
            const color = teamColor(race.teamId);
            const mine = race.order.includes(me);
            const parts: GameObjects.GameObject[] = [];
            parts.push(drawBox(this.add.graphics(), x, top, width, height, { fill: mine ? HOVER : PANEL, shadow: 5 }));
            parts.push(this.add.rectangle(x + 4, top + 4, width - 8, head - 4, color).setOrigin(0));
            parts.push(label(this, x + width / 2, top + head / 2 + 1, `${mine ? '▶ ' : ''}${this.teamName(race.teamId)}${race.out ? ' (elendi)' : ''}`,
                Math.min(22, width / 7), { head: true, color: hex(PANEL) }));
            // Bitiş çizgisi: damalı şerit.
            const squares = Math.floor((width - 8) / 8);
            for (let i = 0; i < squares; i++) {
                parts.push(this.add.rectangle(x + 4 + i * 8, top + head, 8, 8, i % 2 ? PANEL : INK).setOrigin(0));
            }

            const size = Math.min(48, cell - 22);
            const chars = Math.max(4, Math.floor((width - size - 30) / 10));
            for (let leg = 0; leg < legs; leg++) {
                const cy = top + head + 12 + (legs - 1 - leg) * cell + cell / 2;
                const done = leg < race.leg;
                const current = leg === race.leg && match.phase === 'racing' && !race.out;
                const record = match.legs.find(l => l.leg === leg && l.teamId === race.teamId);
                const playerId = done ? record?.player ?? race.order[leg] : current ? race.runner : race.order[leg];
                const player = this.player(playerId);

                if (done) parts.push(this.add.rectangle(x + 8, cy - cell / 2 + 3, width - 16, cell - 6, color).setOrigin(0).setAlpha(0.18));
                if (current) {
                    parts.push(drawBox(this.add.graphics(), x + 8, cy - cell / 2 + 3, width - 16, cell - 6, { fill: PANEL, shadow: 0, line: 3 }));
                    parts.push(this.add.rectangle(x + 11, cy + cell / 2 - 9, (width - 22) * race.progress, 6, color).setOrigin(0));
                }
                const ax = x + 14 + size / 2;
                const face = avatar(this, ax, cy - 4, player?.avatar ?? 0, size, color).setAlpha(player || done ? 1 : 0.4);
                parts.push(face);
                if (current) this.tweens.add({ targets: face, y: cy - 9, duration: 280, yoyo: true, repeat: -1 });
                if (player) this.spots.set(playerId, { x: ax, y: cy - 4 - size / 2 });
                const textX = ax + size / 2 + 8;
                parts.push(label(this, textX, cy - 12, short(player?.name ?? '(ayrıldı)', chars), 22,
                    { origin: [0, 0.5], color: hex(current ? INK : done ? INK : MUTED) }));
                parts.push(label(this, textX, cy + 10, short(gameName(match.games[leg]), chars + 2), 18, { origin: [0, 0.5], color: hex(MUTED) }));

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
        const go = label(this, 512, 384, 'BAŞLA!', 130, { head: true, shadow: true, color: hex(GOOD) }).setDepth(50);
        this.tweens.add({ targets: go, scale: { from: 1.4, to: 1 }, duration: 250, ease: 'Back.easeOut' });
        this.tweens.add({ targets: go, alpha: 0, delay: 650, duration: 350, onComplete: () => go.destroy() });
    }

    // Kişiye özel durum bandı.
    private drawStatus (match: MatchSnapshot) {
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
        const fill = race && !race.out ? teamColor(race.teamId) : PANEL;
        this.keep(box(this, 210, 16, 600, 60, { fill }));
        this.keep(label(this, 510, 46, text, 28, { color: hex(fill === PANEL ? INK : PANEL) }));
    }

    // Tur Sonu: Turu alan Takımın renginde bant, son Etabı bitiren Oyuncu, Sayı Skor Tablosuna eklenir.
    private buildRoundOver (match: MatchSnapshot) {
        const room = this.session.room;
        const winner = match.roundWinner;
        const color = teamColor(winner);
        const myTeam = this.myTeam();
        const won = myTeam !== null && myTeam === winner;

        const band = this.keep(this.add.container(0, 0, [
            this.add.rectangle(0, 74, 1024, 128, INK).setOrigin(0),
            this.add.rectangle(0, 80, 1024, 116, color).setOrigin(0),
            label(this, 512, 138, won ? 'Turu aldınız!' : `Turu ${this.teamName(winner)} aldı`, 60, { head: true, shadow: true, color: hex(PANEL) })
        ]));
        this.tweens.add({ targets: band, x: { from: -1024, to: 0 }, duration: 420, ease: 'Back.easeOut' });

        // Son Etabı bitiren Oyuncu öne çıkar.
        const last = [...match.legs].reverse().find(l => l.teamId === winner);
        const finisher = this.player(last?.player);
        this.keep(box(this, 40, 240, 340, 320));
        this.keep(label(this, 210, 274, 'Son Etabı bitiren', 20, { head: true }));
        const face = this.keep(avatar(this, 210, 380, finisher?.avatar ?? 0, 132, color));
        this.tweens.add({ targets: face, y: 370, duration: 360, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        if (finisher) this.spots.set(finisher.id, { x: 210, y: 314 });
        this.keep(label(this, 210, 478, finisher?.name ?? '(ayrıldı)', 32, { head: true }));
        if (last?.ms != null) this.keep(label(this, 210, 516, seconds(last.ms), 26, { color: hex(MUTED) }));

        const before = { ...match.scores };
        if (winner !== null) before[winner] -= 1;
        const board = scoreboard(this, 420, 236, 564, room, this.session.myId, { rowHeight: 70, before, winner, delay: 1100 });
        board.objects.forEach(obj => this.keep(obj));
        board.spots.forEach((spot, id) => { if (!this.spots.has(id)) this.spots.set(id, spot); });

        this.keep(label(this, 512, 650, 'Yeni Tur birazdan başlıyor…', 26, { color: hex(MUTED) }));
    }

    // Maç sonu: kişiye özel büyük yazı, podyum, nihai Skor Tablosu ve Etap Kralı.
    private buildMatchOver (match: MatchSnapshot) {
        const room = this.session.room;
        const winner = match.winner;
        const myTeam = this.myTeam();
        const won = myTeam !== null && myTeam === winner;
        const winnerName = this.teamName(winner);

        let headline = 'Maç bitti';
        let color = MUTED;
        if (winner !== null && myTeam === null) { headline = `Kazanan: ${winnerName}`; color = teamColor(winner); }
        else if (winner !== null) { headline = won ? 'ZAFER!' : 'MAĞLUBİYET'; color = won ? ACCENT : ALERT; }
        let detail = 'Bütün Takımlar Odadan ayrıldı.';
        if (winner !== null) {
            detail = match.scores[winner] < match.targetScore
                ? (won ? 'Diğer Takımlar ayrıldı: Maç sizin!' : `Diğer Takımlar ayrıldı: Maçı ${winnerName} aldı.`)
                : `${winnerName} Takımı ${match.targetScore} Sayıya ilk ulaştı.`;
        }
        const title = this.keep(label(this, 512, 62, headline, 84, { head: true, shadow: true, color: hex(color) }));
        this.tweens.add({ targets: title, scale: { from: 2, to: 1 }, duration: 450, ease: 'Back.easeOut' });
        this.keep(label(this, 512, 122, detail, 28));

        this.drawPodium(match);

        const board = scoreboard(this, 556, 150, 428, room, this.session.myId, { rowHeight: 70 });
        board.objects.forEach(obj => this.keep(obj));
        board.spots.forEach((spot, id) => { if (!this.spots.has(id)) this.spots.set(id, spot); });
        this.drawLegKing(match, 150 + scoreboardHeight(room.teams.length, 70) + 8);

        if (this.session.isOwner) {
            this.keep(button(this, 512, 690, 280, 52, 'Lobiye dön', () => this.session.endMatch(), { fill: GOOD, color: hex(PANEL), size: 24 }));
        } else {
            this.keep(label(this, 512, 690, 'Oda Sahibi Lobiye dönünce yeni Maç kurulabilir.', 24, { color: hex(MUTED) }));
        }

        // Geri Bildirim penceresi kutlamanın üstüne hemen binmesin. Oda Sahibi bu arada Lobiye dönse de sorulur;
        // Oyuncu bu arada Odadan ayrıldıysa (Giriş ekranı) sorulmaz.
        if (!askedFeedback.has(match.id)) {
            askedFeedback.add(match.id);
            const session = this.session;
            const scenes = this.game.scene;
            const games = played.match === match.id ? played.games : [];
            setTimeout(() => {
                if (session.room.match && session.room.match.id !== match.id) return;   // yeni Maç başladı
                if (scenes.isActive('Home')) return;
                openMatchFeedback({ room: session.room.id, match: match.id }, games.map(key => ({ key, name: gameName(key) })));
            }, FEEDBACK_AFTER_MS);
        }
    }

    // Podyum: ilk üç Takım, üstlerinde üyelerinin Avatarları. Birinci ortada ve en yüksekte.
    private drawPodium (match: MatchSnapshot) {
        const room = this.session.room;
        const ids = room.teams.map(t => t.id).filter(id => id in match.scores)
            .sort((a, b) => (b === match.winner ? 1 : 0) - (a === match.winner ? 1 : 0) || match.scores[b] - match.scores[a] || a - b)
            .slice(0, 3);
        const places = [{ x: 280, h: 170 }, { x: 140, h: 120 }, { x: 420, h: 84 }];
        const base = 560;
        ids.forEach((teamId, place) => {
            const { x, h } = places[place];
            const color = teamColor(teamId);
            this.keep(drawBox(this.add.graphics(), x - 66, base - h, 132, h, { fill: color }));
            this.keep(label(this, x, base - h / 2, String(place + 1), 56, { head: true, shadow: true, color: hex(PANEL) }));
            this.keep(label(this, x, base + 26, `${this.teamName(teamId)}  ${match.scores[teamId]}`, 22, { head: true }));
            const members = room.players.filter(p => p.teamId === teamId);
            members.forEach((player, i) => {
                const ax = x - 44 + (i % 3) * 44;
                const ay = base - h - 26 - Math.floor(i / 3) * 44;
                const face = this.keep(avatar(this, ax, ay, player.avatar, 40, color));
                this.spots.set(player.id, { x: ax, y: ay - 20 });
                if (teamId === match.winner) this.tweens.add({ targets: face, y: ay - 10, duration: 300, delay: i * 90, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });
            });
        });
    }

    // Etap Kralı: Maçta en çok Etap Sonucu birinciliği alan Oyuncu(lar). Birincilik yoksa gösterilmez.
    private drawLegKing (match: MatchSnapshot, y: number) {
        const king = match.legKing;
        if (!king) return;
        this.keep(box(this, 556, y, 428, 112, { fill: HOVER }));
        this.keep(this.add.image(600, y + 56, 'crown').setScale(3));
        this.keep(label(this, 644, y + 26, 'Etap Kralı', 22, { head: true, origin: [0, 0.5] }));
        this.keep(label(this, 970, y + 26, `${king.firsts} birincilik`, 22, { origin: [1, 0.5], color: hex(MUTED) }));
        // Berabere kalanların hepsi Etap Kralıdır. Üçten fazlaysa adlar sığmaz, yalnızca Avatarlar gösterilir.
        const withNames = king.players.length <= 3;
        king.players.forEach((id, i) => {
            const player = this.player(id);
            const x = 644 + i * (withNames ? 112 : 42);
            this.keep(avatar(this, x + 18, y + 74, player?.avatar ?? 0, 36, teamColor(player?.teamId)));
            if (withNames) this.keep(label(this, x + 42, y + 74, short(player?.name ?? '(ayrıldı)', 7), 22, { origin: [0, 0.5] }));
            if (player) this.spots.set(id, { x: x + 18, y: y + 56 });
        });
    }
}
