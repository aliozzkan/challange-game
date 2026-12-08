// PROTOTİP: Maç ekranı. Takımların Sayılarını ve her Takımın Turda hangi Etapta olduğunu gösterir.
// Sıra bu Oyuncuya geldiğinde o Etabın Mini Oyununu açar; Mini Oyun bitince buraya geri dönülür.
// Kararların hiçbiri burada verilmez: ekran yalnızca Oda Sahibinden gelen durumu çizer.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room';
import { TEAM_COLORS } from './Lobby';
import { GAMES } from '../picker/games';
import { MatchRun } from '../picker/MiniGame';
import { STRIP_HEIGHT } from './RaceStrip';
import { close as closeFeedback, feedbackButton, openMatchFeedback } from './Feedback';

const FONT = 'Arial Black';
const TRACK_LEFT = 300;    // kulvardaki yolun başladığı ve bittiği yer
const TRACK_RIGHT = 890;

// Bu cihazda en son bitirilen Etap. Oda Sahibinden onay gelene kadar aynı Etabı ikinci kez açmamak için.
let finishedLeg = '';

// Bu cihazda o Maçta açılan Mini Oyunlar (Maç sonu Geri Bildiriminde beğeni için) ve
// Maç sonu Geri Bildirimi sorulmuş Maçlar (her Maç için bir kez sorulur).
let played: { match: string; games: string[] } = { match: '', games: [] };
const askedFeedback = new Set<string>();

export class Match extends Scene {
    private session!: RoomSession;
    private dynamic: GameObjects.GameObject[] = [];
    private dirty = true;
    private feedback!: GameObjects.Text;

    constructor () {
        super('Match');
    }

    init (data: { session: RoomSession }) {
        this.session = data.session;
        this.dynamic = [];
        this.dirty = true;
    }

    create () {
        this.registry.set('inMatch', false);
        this.scene.stop('RaceStrip');   // şerit yalnızca Mini Oyun oynanırken görünür
        // Önceki Maçın sonunda açık bırakılan Geri Bildirim penceresi yeni Maçın önünü kapatmasın.
        if (this.session.room.match?.phase !== 'matchOver') closeFeedback('match_end');
        this.cameras.main.setBackgroundColor('#1b1f2a');
        this.add.text(512, 740, this.session.isOwner ? 'ESC: Odadan ayrıl (Oda kapanır)' : 'ESC: Odadan ayrıl',
            { fontFamily: 'Arial', fontSize: 16, color: '#778899' }).setOrigin(0.5);

        this.session.onChange = () => { this.dirty = true; };
        this.session.onClosed = reason => this.scene.start('Home', { message: reason });
        // Geri Bildirim düğmesi yalnızca Maç bitince görünür; yarış sırasında dikkat dağıtmasın.
        this.feedback = feedbackButton(this, () => ({ room: this.session.room.id, match: this.session.room.match?.id })).setVisible(false);

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            this.session.onClosed = () => {};
            this.session.leave();
            this.scene.start('Home', {});
        };
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
    }

    update () {
        const match = this.session.room.match;
        if (!match) return void this.scene.start('Lobby', { session: this.session });   // Maç bitti, Lobiye dönüldü

        if (this.dirty) {
            this.dirty = false;
            this.render();
        }

        const over = match.phase === 'matchOver';
        this.feedback.setVisible(over);
        if (over && !askedFeedback.has(match.id)) {
            askedFeedback.add(match.id);
            const games = played.match === match.id ? played.games : [];
            openMatchFeedback({ room: this.session.room.id, match: match.id },
                games.map(key => ({ key, name: GAMES.find(g => g.key === key)?.name ?? key })));
        }

        const leg = this.myLeg();
        if (leg) this.playLeg(leg.token, leg.gameKey);
    }

    // Şu an bu Oyuncunun oynaması gereken bir Etap var mı?
    private myLeg () {
        const match = this.session.room.match;
        if (!match || match.phase !== 'racing') return null;
        const race = match.races.find(r => r.runner === this.session.myId);
        if (!race) return null;
        const token = `${match.round}:${race.teamId}:${race.leg}`;
        if (token === finishedLeg) return null;   // az önce bitirdim, onay bekleniyor
        return { token, gameKey: match.games[race.leg] };
    }

    // Etabın Mini Oyununu açar ve ona Maçla konuşması için gereken iki fonksiyonu verir.
    private playLeg (token: string, gameKey: string) {
        const session = this.session;
        const matchId = session.room.match?.id ?? '';
        if (played.match !== matchId) played = { match: matchId, games: [] };
        if (!played.games.includes(gameKey)) played.games.push(gameKey);
        let closedReason: string | null = null;
        session.onChange = () => {};
        session.onClosed = reason => { closedReason = reason; };

        const run: MatchRun = {
            topInset: STRIP_HEIGHT,
            progress: fraction => session.reportProgress(fraction),
            done: legMs => {
                finishedLeg = token;
                session.completeLeg(legMs);
                return { key: 'Match', data: { session } };
            },
            exit: () => {
                if (closedReason !== null) return { key: 'Home', data: { message: closedReason } };
                const match = session.room.match;
                const stillMine = match?.phase === 'racing' && match.races.some(r =>
                    r.runner === session.myId && `${match.round}:${r.teamId}:${r.leg}` === token);
                return stillMine ? null : { key: 'Match', data: { session } };
            }
        };
        this.registry.set('inMatch', true);
        this.scene.launch('RaceStrip', { session });   // launch: bu sahneyi kapatmadan yanında bir sahne daha açar
        this.scene.start(gameKey, { match: run });
    }

    private keep<T extends GameObjects.GameObject> (obj: T): T {
        this.dynamic.push(obj);
        return obj;
    }

    private text (x: number, y: number, value: string, size: number, color = '#ffffff', font = FONT) {
        return this.keep(this.add.text(x, y, value, { fontFamily: font, fontSize: size, color }).setOrigin(0.5));
    }

    private render () {
        this.dynamic.forEach(obj => obj.destroy());
        this.dynamic = [];

        const { match, teams, players } = this.session.room;
        if (!match) return;
        const teamName = (id: number | null) => teams.find(t => t.id === id)?.name ?? '?';
        const playerName = (id: string) => players.find(p => p.id === id)?.name ?? '(ayrıldı)';
        const gameName = (key: string) => GAMES.find(g => g.key === key)?.name ?? key;

        this.text(512, 50, `TUR ${match.round}`, 40);
        this.text(512, 96, `Hedef Sayı: ${match.targetScore}`, 20, '#aabbcc', 'Arial');

        // Üstteki durum satırı.
        const myRace = match.races.find(r => r.order.includes(this.session.myId));
        let status = 'İzleyicisin.';
        let statusColor = '#aabbcc';
        if (match.phase === 'matchOver') {
            if (match.winner === null) {
                status = 'Maç bitti: bütün Takımlar Odadan ayrıldı.';
                statusColor = '#ffb86b';
            } else if (match.scores[match.winner] < match.targetScore) {
                // Hedef Sayıya ulaşılmadan bitti: diğer Takımların hepsi elendi.
                status = `Diğer Takımlar ayrıldığı için Maçı ${teamName(match.winner)} Takımı kazandı!`;
                statusColor = '#6bd36b';
            } else {
                status = `Maçı ${teamName(match.winner)} Takımı kazandı!`;
                statusColor = '#6bd36b';
            }
        } else if (match.phase === 'roundOver') {
            status = `Turu ${teamName(match.roundWinner)} Takımı kazandı. Yeni Tur birazdan başlıyor…`;
            statusColor = '#ffd166';
        } else if (myRace) {
            status = `Takımın için ${playerName(myRace.runner)} oynuyor: ${gameName(match.games[myRace.leg])}`;
        }
        this.text(512, 150, status, 24, statusColor);

        // Her Takım için bir kulvar: yarış şeridinin büyük hâli. Solda Takım ve Sayısı, sağda Etap Etap yol.
        const legs = match.games.length;
        const at = (step: number) => TRACK_LEFT + ((TRACK_RIGHT - TRACK_LEFT) * step) / legs;
        match.races.forEach((race, row) => {
            // Kulvarlar ekranda dikey olarak ortalanır: 2 Takımda ortada, 4 Takımda yukarıdan aşağı dolu.
            const y = 420 - (match.races.length - 1) * 56 + row * 112;
            const trackY = y - 6;
            const color = TEAM_COLORS[race.teamId];
            const mine = race.order.includes(this.session.myId);

            // Elenen Takımın kulvarı soluk çizilir; Sayısı yerinde kalır.
            const alpha = race.out ? 0.35 : 1;
            this.keep(this.add.rectangle(512, y, 960, 100, mine ? 0x2d3346 : 0x242938));
            this.keep(this.add.rectangle(38, y, 12, 100, color).setAlpha(alpha));
            this.keep(this.add.text(62, y - 22, `${mine ? '▶ ' : ''}${teamName(race.teamId)}${race.out ? '  (elendi)' : ''}`,
                { fontFamily: FONT, fontSize: 22, color: race.out ? '#8a93a6' : '#ffffff' }).setOrigin(0, 0.5));
            this.keep(this.add.text(62, y + 16, String(match.scores[race.teamId]), { fontFamily: FONT, fontSize: 36, color: '#ffd166' }).setOrigin(0, 0.5));
            this.keep(this.add.text(104, y + 20, `/ ${match.targetScore} Sayı`, { fontFamily: 'Arial', fontSize: 16, color: '#aabbcc' }).setOrigin(0, 0.5));

            // Yol: gri çizgi bütün Tur, renkli kısım Takımın geldiği yer (biten Etaplar + Etap içi ilerleme).
            const position = at(Math.min(legs, race.leg + race.progress));
            this.keep(this.add.rectangle(TRACK_LEFT, trackY, TRACK_RIGHT - TRACK_LEFT, 6, 0x3a4152).setOrigin(0, 0.5));
            this.keep(this.add.rectangle(TRACK_LEFT, trackY, position - TRACK_LEFT, 6, color).setOrigin(0, 0.5).setAlpha(alpha));

            match.games.forEach((gameKey, leg) => {
                const done = leg < race.leg;
                const current = leg === race.leg && match.phase === 'racing';
                // Her Etabın sonunda bir nokta, altında o Etabın Mini Oyununun adı.
                this.keep(this.add.circle(at(leg + 1), trackY, 9, done ? color : 0x3a4152));
                this.text((at(leg) + at(leg + 1)) / 2, trackY + 30, gameName(gameKey), 13,
                    done ? '#6bd36b' : current ? '#ffffff' : '#778899', 'Arial');
            });
            this.keep(this.add.text(TRACK_RIGHT + 18, trackY, 'BİTİŞ', { fontFamily: 'Arial', fontSize: 12, color: '#aabbcc' }).setOrigin(0, 0.5));

            // Takımın işareti; yarış sürerken üstünde o Etabı oynayan Oyuncunun adı.
            this.keep(this.add.circle(position, trackY, 13, color).setStrokeStyle(3, 0xffffff).setAlpha(alpha));
            if (match.phase === 'racing' && !race.out) this.text(position, trackY - 28, playerName(race.runner), 14);
        });

        if (match.phase === 'matchOver' && this.session.isOwner) {
            const button = this.keep(this.add.rectangle(512, 690, 280, 54, 0x2e7d4f).setInteractive({ useHandCursor: true }));
            this.text(512, 690, 'LOBİYE DÖN', 22);
            button.on('pointerdown', () => this.session.endMatch());
        }
    }
}
