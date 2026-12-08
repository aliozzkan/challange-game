// PROTOTİP: Lobi ekranı. Oda linkini, İzleyicileri ve Takımları sütunlar hâlinde gösterir.
// Bu ekran Oda Sahibinde de diğer Oyuncularda da aynıdır; veriyi RoomSession'dan alır.
// Tek fark: Takım kurma, silme ve Oyuncu atama düğmeleri yalnızca Oda Sahibinde çalışır.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room';
import { MAX_PLAYERS, MAX_TEAMS, Player } from './RoomState';
import { MATCH_GAMES } from '../picker/games';
import { feedbackButton } from './Feedback';

const FONT = 'Arial Black';
export const TEAM_COLORS = [0xe53935, 0x1e88e5, 0x43a047, 0xf9a825];   // Takım id'si bu listedeki sırasıdır
const SPECTATOR_COLOR = 0x5c6478;
const COLUMN_WIDTH = 190;
const COLUMN_TOP = 220;

export class Lobby extends Scene {
    private session!: RoomSession;
    private selectedId: string | null = null;     // Oda Sahibinin taşımak için seçtiği Oyuncu
    private dynamic: GameObjects.GameObject[] = [];   // her yenilemede silinip baştan çizilen nesneler
    private statusText!: GameObjects.Text;
    private dirty = true;   // ekranın yeniden çizilmesi gerekiyor mu

    constructor () {
        super('Lobby');
    }

    init (data: { session: RoomSession }) {
        this.session = data.session;
        this.selectedId = null;
        this.dynamic = [];
        this.dirty = true;
    }

    create () {
        const link = `${window.location.origin}${window.location.pathname}?oda=${this.session.code}`;

        this.cameras.main.setBackgroundColor('#1b1f2a');
        this.add.text(512, 50, `ODA  ${this.session.code.toUpperCase()}`, { fontFamily: FONT, fontSize: 36, color: '#ffffff' }).setOrigin(0.5);

        const linkText = this.add.text(512, 100, link, { fontFamily: 'Arial', fontSize: 20, color: '#ffd166' })
            .setOrigin(0.5).setInteractive({ useHandCursor: true });
        const linkHint = this.add.text(512, 128, 'Linki kopyalamak için tıkla ve arkadaşlarına gönder',
            { fontFamily: 'Arial', fontSize: 16, color: '#778899' }).setOrigin(0.5);
        linkText.on('pointerdown', () => {
            navigator.clipboard?.writeText(link).then(() => linkHint.setText('Kopyalandı'), () => linkHint.setText('Kopyalanamadı; linki elle seç'));
        });

        this.add.text(512, 170, this.session.isOwner
            ? 'Bir Oyuncuya tıkla, sonra gideceği sütuna tıkla.'
            : 'Takımları Oda Sahibi kuruyor.',
            { fontFamily: 'Arial', fontSize: 18, color: '#aabbcc' }).setOrigin(0.5);

        this.registry.set('inMatch', false);
        feedbackButton(this, () => ({ room: this.session.room.id }));
        this.statusText = this.add.text(512, 690, '', { fontFamily: FONT, fontSize: 22, color: '#ffffff' }).setOrigin(0.5);
        this.add.text(512, 740, this.session.isOwner ? 'ESC: Odadan ayrıl (Oda kapanır)' : 'ESC: Odadan ayrıl',
            { fontFamily: 'Arial', fontSize: 16, color: '#778899' }).setOrigin(0.5);

        // Ağdan haber geldikçe ekranı yenile.
        this.session.onChange = () => { this.dirty = true; };
        this.session.onClosed = reason => this.scene.start('Home', { message: reason });

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            this.session.onClosed = () => {};   // kendimiz ayrılıyoruz; "Oda kapandı" mesajı gösterme
            this.session.leave();
            this.scene.start('Home', {});
        };
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));

    }

    // Ekranı olayın içinde değil, bir sonraki karede yeniliyoruz. Tıklanan nesneyi kendi tıklama
    // olayı sürerken silmek Phaser'ın bir sonraki tıklamayı kaçırmasına yol açıyordu.
    update () {
        // Oda Sahibi Maçı başlattıysa herkes Maç ekranına geçer.
        if (this.session.room.match) return void this.scene.start('Match', { session: this.session });
        if (!this.dirty) return;
        this.dirty = false;
        this.render();
    }

    private keep<T extends GameObjects.GameObject> (obj: T): T {
        this.dynamic.push(obj);
        return obj;
    }

    // Bütün sütunları silip Odanın güncel hâline göre baştan çizer.
    private render () {
        this.dynamic.forEach(obj => obj.destroy());
        this.dynamic = [];

        const { players, teams, startProblem } = this.session.room;
        // Seçili Oyuncu bu arada Odadan çıkmış olabilir.
        if (!players.some(p => p.id === this.selectedId)) this.selectedId = null;

        // İlk sütun İzleyiciler, ardından Takımlar. Sütunlar ekranda ortalanır.
        const columns = [
            { teamId: null as number | null, title: 'İzleyiciler', color: SPECTATOR_COLOR },
            ...teams.map(team => ({ teamId: team.id as number | null, title: team.name, color: TEAM_COLORS[team.id] }))
        ];
        const canAddTeam = this.session.isOwner && teams.length < MAX_TEAMS;
        const slots = columns.length + (canAddTeam ? 1 : 0);
        const left = 512 - ((slots - 1) * (COLUMN_WIDTH + 10)) / 2;

        columns.forEach((column, i) => {
            const x = left + i * (COLUMN_WIDTH + 10);
            const members = players.filter(p => p.teamId === column.teamId);
            this.drawColumn(x, column.teamId, column.title, column.color, members);
        });

        if (canAddTeam) {
            const x = left + columns.length * (COLUMN_WIDTH + 10);
            const button = this.keep(this.add.rectangle(x, COLUMN_TOP + 22, COLUMN_WIDTH, 44, 0x3a4152)
                .setStrokeStyle(2, 0xffffff, 0.4).setInteractive({ useHandCursor: true }));
            this.keep(this.add.text(x, COLUMN_TOP + 22, '+ Takım', { fontFamily: FONT, fontSize: 20, color: '#ffffff' }).setOrigin(0.5));
            button.on('pointerdown', () => this.session.addTeam());
        }

        this.drawMatchSettings();

        const count = `Oyuncular ${players.length}/${MAX_PLAYERS}`;
        this.statusText
            .setColor(startProblem ? '#ffb86b' : '#6bd36b')
            .setText(`${count}   ·   ${startProblem ?? 'Takımlar hazır, Maç başlayabilir.'}`);
    }

    // Hedef Sayı ve Oda Sahibi için "Maçı Başlat" düğmesi.
    private drawMatchSettings () {
        const { targetScore, startProblem } = this.session.room;
        const isOwner = this.session.isOwner;
        const style = { fontFamily: FONT, fontSize: 22, color: '#ffffff' };

        this.keep(this.add.text(isOwner ? 300 : 512, 640, `Hedef Sayı: ${targetScore}`, style).setOrigin(0.5));
        if (!isOwner) return;

        [['−', -1, 180], ['+', 1, 420]].forEach(([label, delta, x]) => {
            const button = this.keep(this.add.text(x as number, 640, label as string, { ...style, fontSize: 30, backgroundColor: '#3a4152', padding: { x: 12, y: 2 } })
                .setOrigin(0.5).setInteractive({ useHandCursor: true }));
            button.on('pointerdown', () => this.session.setTargetScore(targetScore + (delta as number)));
        });

        const ready = !startProblem;
        const start = this.keep(this.add.rectangle(720, 640, 280, 54, ready ? 0x2e7d4f : 0x3a4152));
        this.keep(this.add.text(720, 640, 'MAÇI BAŞLAT', { ...style, color: ready ? '#ffffff' : '#778899' }).setOrigin(0.5));
        if (!ready) return;
        start.setInteractive({ useHandCursor: true });
        // Oda Sahibi Maça hangi Mini Oyunların gireceğini de yollar.
        start.on('pointerdown', () => this.session.startMatch(MATCH_GAMES.map(game => game.key)));
    }

    private drawColumn (x: number, teamId: number | null, title: string, color: number, members: Player[]) {
        const isOwner = this.session.isOwner;

        // Sütunun gövdesi: Oda Sahibi seçili Oyuncuyu buraya tıklayarak taşır.
        const body = this.keep(this.add.rectangle(x, COLUMN_TOP + 44, COLUMN_WIDTH, 340, 0x242938).setOrigin(0.5, 0));
        const header = this.keep(this.add.rectangle(x, COLUMN_TOP + 22, COLUMN_WIDTH, 44, color));
        this.keep(this.add.text(x - COLUMN_WIDTH / 2 + 10, COLUMN_TOP + 22, `${title} (${members.length})`,
            { fontFamily: FONT, fontSize: 18, color: '#ffffff' }).setOrigin(0, 0.5));

        if (isOwner) {
            [body, header].forEach(area => {
                area.setInteractive({ useHandCursor: true });
                area.on('pointerdown', () => {
                    if (!this.selectedId) return;
                    const playerId = this.selectedId;
                    this.selectedId = null;
                    this.session.assign(playerId, teamId);
                });
            });
        }

        // Takım sütununda silme düğmesi (İzleyiciler silinemez).
        if (isOwner && teamId !== null) {
            const remove = this.keep(this.add.text(x + COLUMN_WIDTH / 2 - 10, COLUMN_TOP + 22, '✕',
                { fontFamily: 'Arial', fontSize: 20, color: '#ffffff' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true }));
            remove.on('pointerdown', () => this.session.removeTeam(teamId));
        }

        members.forEach((player, row) => {
            const y = COLUMN_TOP + 66 + row * 27;
            const isMe = player.id === this.session.myId;
            const selected = player.id === this.selectedId;
            const chip = this.keep(this.add.rectangle(x, y, COLUMN_WIDTH - 12, 24, selected ? 0xffd166 : 0x3a4152));
            const label = `${player.name}${player.isOwner ? ' ★' : ''}${isMe ? ' (sen)' : ''}`;
            this.keep(this.add.text(x - COLUMN_WIDTH / 2 + 14, y, label,
                { fontFamily: 'Arial', fontSize: 17, color: selected ? '#1b1f2a' : isMe ? '#ffd166' : '#ffffff' }).setOrigin(0, 0.5));

            if (!isOwner) return;
            chip.setInteractive({ useHandCursor: true });
            chip.on('pointerdown', () => {
                this.selectedId = selected ? null : player.id;   // tekrar tıklamak seçimi kaldırır
                this.dirty = true;
            });
        });
    }
}
