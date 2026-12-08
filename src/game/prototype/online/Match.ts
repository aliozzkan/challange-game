// PROTOTİP: Maç ekranı. Takımların Sayılarını ve her Takımın Turda hangi Etapta olduğunu gösterir.
// Sıra bu Oyuncuya geldiğinde o Etabın Mini Oyununu açar; Mini Oyun bitince buraya geri dönülür.
// Kararların hiçbiri burada verilmez: ekran yalnızca Oda Sahibinden gelen durumu çizer.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room';
import { TEAM_COLORS } from './Lobby';
import { GAMES } from '../picker/games';
import { MatchRun } from '../picker/MiniGame';
import { STRIP_HEIGHT } from './RaceStrip';

const FONT = 'Arial Black';

// Bu cihazda en son bitirilen Etap. Oda Sahibinden onay gelene kadar aynı Etabı ikinci kez açmamak için.
let finishedLeg = '';

export class Match extends Scene {
    private session!: RoomSession;
    private dynamic: GameObjects.GameObject[] = [];
    private dirty = true;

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
        this.cameras.main.setBackgroundColor('#1b1f2a');
        this.add.text(512, 740, this.session.isOwner ? 'ESC: Odadan ayrıl (Oda kapanır)' : 'ESC: Odadan ayrıl',
            { fontFamily: 'Arial', fontSize: 16, color: '#778899' }).setOrigin(0.5);

        this.session.onChange = () => { this.dirty = true; };
        this.session.onClosed = reason => this.scene.start('Home', { message: reason });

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
        let closedReason: string | null = null;
        session.onChange = () => {};
        session.onClosed = reason => { closedReason = reason; };

        const run: MatchRun = {
            topInset: STRIP_HEIGHT,
            progress: fraction => session.reportProgress(fraction),
            done: () => {
                finishedLeg = token;
                session.completeLeg();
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
            status = `Maçı ${teamName(match.winner)} Takımı kazandı!`;
            statusColor = '#6bd36b';
        } else if (match.phase === 'roundOver') {
            status = `Turu ${teamName(match.roundWinner)} Takımı kazandı. Yeni Tur birazdan başlıyor…`;
            statusColor = '#ffd166';
        } else if (myRace) {
            status = `Takımın için ${playerName(myRace.runner)} oynuyor: ${gameName(match.games[myRace.leg])}`;
        }
        this.text(512, 150, status, 24, statusColor);

        // Her Takım için bir satır: Sayı ve Etaplar.
        const legWidth = Math.min(180, 640 / match.games.length);
        match.races.forEach((race, row) => {
            const y = 250 + row * 110;
            const color = TEAM_COLORS[race.teamId];
            this.keep(this.add.rectangle(512, y, 960, 96, 0x242938));
            this.keep(this.add.rectangle(42, y, 12, 96, color));
            this.keep(this.add.text(66, y - 14, teamName(race.teamId), { fontFamily: FONT, fontSize: 24, color: '#ffffff' }).setOrigin(0, 0.5));
            this.keep(this.add.text(66, y + 20, `Sayı: ${match.scores[race.teamId]}`, { fontFamily: 'Arial', fontSize: 20, color: '#ffd166' }).setOrigin(0, 0.5));

            match.games.forEach((gameKey, leg) => {
                const x = 330 + leg * (legWidth + 8) + legWidth / 2;
                const done = leg < race.leg;
                const current = leg === race.leg && match.phase === 'racing';
                this.keep(this.add.rectangle(x, y, legWidth, 76, done ? 0x2e7d4f : current ? color : 0x3a4152));
                this.text(x, y - 16, `${leg + 1}. Etap`, 14, '#ffffff', 'Arial');
                this.text(x, y + 4, gameName(gameKey), 14, '#ffffff', 'Arial');
                if (current) this.text(x, y + 24, playerName(race.runner), 14, '#ffffff');
            });
        });

        if (match.phase === 'matchOver' && this.session.isOwner) {
            const button = this.keep(this.add.rectangle(512, 690, 280, 54, 0x2e7d4f).setInteractive({ useHandCursor: true }));
            this.text(512, 690, 'LOBİYE DÖN', 22);
            button.on('pointerdown', () => this.session.endMatch());
        }
    }
}
