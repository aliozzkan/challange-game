// PROTOTİP: Lobi ekranı. Oda linkini, İzleyicileri ve Takımları sütunlar hâlinde gösterir.
// Bu ekran Oda Sahibinde de diğer Oyuncularda da aynıdır; veriyi RoomSession'dan alır.
// Takım kurma, silme ve Oyuncu atama düğmeleri yalnızca Oda Sahibinde çalışır.
// Herkes kendi Avatarını sol üstteki seçiciden değiştirebilir ve Tepki gönderebilir.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room.ts';
import { MAX_PLAYERS, MAX_TEAMS, Player } from './RoomState.ts';
import { MATCH_GAMES } from '../picker/games.ts';
import { feedbackButton } from './Feedback.ts';
import { AVATAR_COUNT } from './avatars.ts';
import { REACTIONS } from './reactions.ts';
import { prepareArt } from '../../ui/art.ts';
import { up } from '../../ui/format.ts';
import { ACCENT, ALERT, GOOD, hex, HOVER, INK, MUTED, PANEL, teamColor } from '../../ui/palette.ts';
import { enterScene, isLeaving, leaveScene } from '../../ui/transitions.ts';
import {
    avatar,
    box,
    button,
    drawBox,
    floatReaction,
    label,
    reactionBar,
    soundButton,
    type Spot
} from '../../ui/widgets.ts';
import { saveAvatar } from './deviceAvatar.ts';

const COLUMN_WIDTH = 180;
const COLUMN_GAP = 18;
const COLUMN_TOP = 186;
const HEADER = 40;
const ROW = 30;
const COLUMN_HEIGHT = HEADER + 12 + MAX_PLAYERS * ROW;

export class Lobby extends Scene {
    private session!: RoomSession;
    private selectedId: string | null = null; // Oda Sahibinin taşımak için seçtiği Oyuncu
    private redrawnObjects: GameObjects.GameObject[] = [];
    private spots = new Map<string, Spot>(); // Oyuncunun Avatarının ekrandaki yeri (Tepkiler için)
    private statusText!: GameObjects.Text;
    private needsRedraw = true;

    constructor() {
        super('Lobby');
    }

    init(data: { session: RoomSession }) {
        this.session = data.session;
        this.selectedId = null;
        this.redrawnObjects = [];
        this.needsRedraw = true;
    }

    create() {
        enterScene(this);
        const link = `${window.location.origin}${window.location.pathname}?oda=${this.session.code}`;
        prepareArt(this);

        label(this, 512, 40, `Oda ${this.session.code}`, 44, { title: true });
        const linkText = label(this, 512, 92, link, 26, { keepCase: true, color: hex(ACCENT) }).setInteractive({
            useHandCursor: true
        });
        const linkHint = label(this, 512, 120, 'Linki kopyalamak için tıkla ve arkadaşlarına gönder', 20, {
            color: hex(MUTED)
        });
        linkText.on('pointerdown', () => {
            navigator.clipboard?.writeText(link).then(
                () => linkHint.setText('KOPYALANDI'),
                () => linkHint.setText('KOPYALANAMADI; LİNKİ ELLE SEÇ')
            );
        });
        label(
            this,
            512,
            156,
            this.session.isOwner ? 'Bir Oyuncuya tıkla, sonra gideceği sütuna tıkla.' : 'Takımları Oda Sahibi kuruyor.',
            22
        );

        feedbackButton(this, () => ({ room: this.session.room.id }));
        soundButton(this, 20, 752);
        this.statusText = label(this, 512, 680, '', 20, { head: true });
        label(this, 512, 752, this.session.isOwner ? 'ESC: Odadan ayrıl (Oda kapanır)' : 'ESC: Odadan ayrıl', 20, {
            color: hex(MUTED),
            origin: [0.5, 1]
        });
        reactionBar(this, 1004 - 163, 718, reaction => this.session.react(reaction));

        this.session.onChange = () => {
            this.needsRedraw = true;
        };
        this.session.onClosed = reason => leaveScene(this, 'Home', { message: reason });
        // Ekranlar sırayla bu üç dinleyiciyi kendine bağlar; kapanmış bir sahne çizmeye çalışmasın.
        this.session.onReaction = (from, reaction) => {
            if (this.sys.isActive()) this.showReaction(from, reaction);
        };

        const onKeyDown = (event: KeyboardEvent) => {
            const reaction = Number(event.key) - 1;
            if (reaction >= 0 && reaction < REACTIONS.length && !event.repeat) return this.session.react(reaction);
            if (event.key !== 'Escape') return;
            this.session.leave();
            leaveScene(this, 'Home', {});
        };
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
    }

    // Ekranı olayın içinde değil, bir sonraki karede yeniliyoruz. Tıklanan nesneyi kendi tıklama
    // olayı sürerken silmek Phaser'ın bir sonraki tıklamayı kaçırmasına yol açıyordu.
    update() {
        if (isLeaving(this)) return;
        if (this.session.room.match) return void leaveScene(this, 'Match', { session: this.session });
        if (!this.needsRedraw) return;
        this.needsRedraw = false;
        this.render();
    }

    private keep<T extends GameObjects.GameObject>(obj: T): T {
        this.redrawnObjects.push(obj);
        return obj;
    }

    private showReaction(from: string, reaction: number) {
        const spot = this.spots.get(from);
        floatReaction(this, spot?.x ?? 841, spot ? spot.y - 6 : 680, reaction, spot ? 3 : 4);
    }

    private render() {
        this.redrawnObjects.forEach(obj => obj.destroy());
        this.redrawnObjects = [];
        this.spots.clear();

        const { players, teams, startProblem } = this.session.room;
        // Seçili Oyuncu bu arada Odadan çıkmış olabilir.
        if (!players.some(p => p.id === this.selectedId)) this.selectedId = null;

        this.drawAvatarPicker();

        const columns = [
            { teamId: null as number | null, title: 'İzleyiciler' },
            ...teams.map(team => ({ teamId: team.id as number | null, title: team.name }))
        ];
        const canAddTeam = this.session.isOwner && teams.length < MAX_TEAMS;
        const slots = columns.length + (canAddTeam ? 1 : 0);
        const centeredLeft = 512 - ((slots - 1) * (COLUMN_WIDTH + COLUMN_GAP)) / 2 - COLUMN_WIDTH / 2;

        columns.forEach((column, i) => {
            const x = centeredLeft + i * (COLUMN_WIDTH + COLUMN_GAP);
            const members = players.filter(p => p.teamId === column.teamId);
            this.drawColumn(x, column.teamId, column.title, members);
        });

        if (canAddTeam) {
            const x = centeredLeft + columns.length * (COLUMN_WIDTH + COLUMN_GAP) + COLUMN_WIDTH / 2;
            this.keep(
                button(
                    this,
                    x,
                    COLUMN_TOP + HEADER / 2,
                    COLUMN_WIDTH,
                    HEADER,
                    '+ Takım',
                    () => this.session.addTeam(),
                    { size: 20 }
                )
            );
        }

        this.drawMatchSettings();

        const count = `Oyuncular ${players.length}/${MAX_PLAYERS}`;
        this.statusText
            .setColor(hex(startProblem ? ALERT : GOOD))
            .setText(up(`${count}   ·   ${startProblem ?? 'Takımlar hazır, Maç başlayabilir.'}`));
    }

    // Sol üstte: bu Oyuncunun Avatarı. Oklarla değiştirilir; değişiklik herkese yayılır ve cihazda hatırlanır.
    // (Kartına tıklayarak değiştirmek yerine ayrı bir seçici: Oda Sahibinde kart tıklaması Oyuncu taşımak için.)
    private drawAvatarPicker() {
        const me = this.session.room.players.find(p => p.id === this.session.myId);
        if (!me) return;
        this.keep(box(this, 20, 18, 210, 128));
        this.keep(label(this, 125, 38, 'Avatarın', 18, { head: true }));
        this.keep(avatar(this, 125, 96, me.avatar, 72, teamColor(me.teamId)));
        const change = (step: number) => {
            const next = (me.avatar + step + AVATAR_COUNT) % AVATAR_COUNT;
            saveAvatar(next);
            this.session.setAvatar(next);
        };
        this.keep(button(this, 56, 96, 40, 40, '<', () => change(-1), { size: 20 }));
        this.keep(button(this, 194, 96, 40, 40, '>', () => change(1), { size: 20 }));
    }

    private drawMatchSettings() {
        const { targetScore, startProblem } = this.session.room;
        const isOwner = this.session.isOwner;
        const y = 626;

        this.keep(label(this, isOwner ? 330 : 512, y, `Hedef Sayı: ${targetScore}`, 24, { head: true }));
        if (!isOwner) return;
        this.keep(button(this, 180, y, 44, 40, '-', () => this.session.setTargetScore(targetScore - 1), { size: 24 }));
        this.keep(button(this, 480, y, 44, 40, '+', () => this.session.setTargetScore(targetScore + 1), { size: 24 }));
        this.keep(
            button(
                this,
                730,
                y,
                280,
                50,
                'Maçı başlat',
                () => this.session.startMatch(MATCH_GAMES.map(game => game.key)),
                { enabled: !startProblem, fill: GOOD, color: hex(PANEL), size: 24 }
            )
        );
    }

    private drawColumn(left: number, teamId: number | null, title: string, members: Player[]) {
        const isOwner = this.session.isOwner;
        const color = teamColor(teamId);

        this.keep(box(this, left, COLUMN_TOP, COLUMN_WIDTH, COLUMN_HEIGHT, { shadow: 5 }));
        this.keep(this.add.rectangle(left + 4, COLUMN_TOP + 4, COLUMN_WIDTH - 8, HEADER - 4, color).setOrigin(0));
        this.keep(this.add.rectangle(left, COLUMN_TOP + HEADER, COLUMN_WIDTH, 4, INK).setOrigin(0));
        this.keep(
            label(this, left + 12, COLUMN_TOP + HEADER / 2 + 1, `${title} (${members.length})`, 18, {
                head: true,
                color: hex(PANEL),
                origin: [0, 0.5]
            })
        );

        if (isOwner) {
            const moveTarget = this.keep(
                this.add
                    .zone(left, COLUMN_TOP, COLUMN_WIDTH, COLUMN_HEIGHT)
                    .setOrigin(0)
                    .setInteractive({ useHandCursor: true })
            );
            moveTarget.on('pointerdown', () => {
                if (!this.selectedId) return;
                const playerId = this.selectedId;
                this.selectedId = null;
                this.session.assign(playerId, teamId);
            });
        }

        const isSpectatorColumn = teamId === null;
        if (isOwner && !isSpectatorColumn) {
            const remove = this.keep(
                label(this, left + COLUMN_WIDTH - 14, COLUMN_TOP + HEADER / 2 + 1, 'x', 22, {
                    head: true,
                    color: hex(PANEL)
                }).setInteractive({ useHandCursor: true })
            );
            remove.on('pointerdown', () => this.session.removeTeam(teamId));
        }

        members.forEach((player, row) => {
            const y = COLUMN_TOP + HEADER + 10 + row * ROW + ROW / 2;
            const isMe = player.id === this.session.myId;
            const selected = player.id === this.selectedId;
            const g = this.keep(this.add.graphics());
            drawBox(g, left + 8, y - ROW / 2 + 2, COLUMN_WIDTH - 16, ROW - 4, {
                fill: selected ? ACCENT : isMe ? HOVER : PANEL,
                shadow: 0,
                line: 2
            });
            this.keep(avatar(this, left + 24, y, player.avatar, 24, color));
            this.spots.set(player.id, { x: left + 24, y: y - 14 });
            const name = `${player.name}${player.isOwner ? ' ★' : ''}${isMe ? ' (sen)' : ''}`;
            this.keep(label(this, left + 42, y + 1, name, 22, { origin: [0, 0.5] }));

            if (!isOwner) return;
            const chip = this.keep(
                this.add
                    .zone(left + 8, y - ROW / 2 + 2, COLUMN_WIDTH - 16, ROW - 4)
                    .setOrigin(0)
                    .setInteractive({ useHandCursor: true })
            );
            chip.on('pointerdown', () => {
                this.selectedId = selected ? null : player.id; // tekrar tıklamak seçimi kaldırır
                this.needsRedraw = true;
            });
        });
    }
}
