// Lobi ekranı. Oda linkini, İzleyicileri ve Takımları sütunlar hâlinde gösterir.
// Bu ekran Oda Sahibinde de diğer Oyuncularda da aynıdır; veriyi RoomSession'dan alır.
// Takım kurma, silme ve Oyuncu atama düğmeleri yalnızca Oda Sahibinde çalışır.
// Herkes kendi Avatarını sol üstteki seçiciden değiştirebilir ve Tepki gönderebilir.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room.ts';
import { MAX_PLAYERS, MAX_TEAMS, Player } from './RoomState.ts';
import { MATCH_DURATIONS_MIN } from '../../shared/limits.ts';
import { MATCH_GAMES } from '../minigames/games.ts';
import { feedbackButton } from './Feedback.ts';
import { nextAvatar } from './avatars.ts';
import { AvatarPicker } from './AvatarPicker.ts';
import { roomControls } from './roomControls.ts';
import { prepareArt } from '../ui/art.ts';
import { up } from '../ui/format.ts';
import { ACCENT, ALERT, GOOD, hex, HOVER, INK, MUTED, PANEL, teamColor } from '../ui/palette.ts';
import { enterScene, isLeaving, leaveScene } from '../ui/transitions.ts';
import { avatar, box, BOX_LINE, button, drawBox, floatReaction, label, ORIGIN, type Spot } from '../ui/widgets.ts';
import { saveAvatar } from './deviceAvatar.ts';
import { playerById } from './roomLookup.ts';
import { MARGIN, WIDTH } from '../screen.ts';

const MID_X = WIDTH / 2;
const TITLE = { y: 40, size: 44 };
const LINK = { y: 92, size: 26 };
const LINK_HINT = { y: 120, size: 20 };
const HOW_TO = { y: 156, size: 22 };
const STATUS = { y: 680, size: 20 };

const PICKER_BOX = { y: 18, w: 210, h: 128 };
const PICKER_X = MARGIN + PICKER_BOX.w / 2;
const PICKER_HEADING = { y: 38, size: 18 };
const AVATAR_PICKER = { x: PICKER_X, y: 96, size: 72, reach: 69, button: 40, text: 20 };

const COLUMN_WIDTH = 180;
const COLUMN_GAP = 18;
const COLUMN_TOP = 186;
const COLUMN_SHADOW = 5;
const HEADER = 40;
const HEADER_TEXT = { x: 12, size: 18 };
const REMOVE_TEAM = { right: 14, size: 22 };
const ADD_TEAM_TEXT_SIZE = 20;
const ROW = 30;
const ROWS_TOP = 10;
const ROWS_BOTTOM = 2;
const COLUMN_HEIGHT = HEADER + ROWS_TOP + MAX_PLAYERS * ROW + ROWS_BOTTOM;
const CHIP = { inset: 8, gap: 2 };
const ROW_AVATAR = { x: 24, size: 24 };
const ROW_NAME = { x: 42, size: 22 };

const SETTINGS = { y: 626, textSize: 24 };
const TARGET_STEP = { minusX: 60, plusX: 320, w: 44, h: 40 };
const DURATION_STEP = { minusX: 400, plusX: 720, w: 44, h: 40 };
const START_BUTTON = { x: 890, w: 220, h: 50 };

const SPOT_ABOVE_AVATAR = 14;
const REACTION_ABOVE_SPOT = 6;
const REACTION_SCALE = { onAvatar: 3, elsewhere: 4 };
// Avatarı ekranda olmayan gönderenin Tepkisi Tepki çubuğunun üstünden çıkar.
const LOOSE_REACTION_Y = 680;

// Seçenekler sırayla: Kapalı (null), 5, 10, 15, 20. Uçlarda durur.
function stepDuration(current: number | null, by: number): number | null {
    const options: (number | null)[] = [null, ...MATCH_DURATIONS_MIN];
    const next = Math.max(0, Math.min(options.length - 1, options.indexOf(current) + by));
    return options[next];
}

export class Lobby extends Scene {
    private session!: RoomSession;
    private selectedId: string | null = null; // Oda Sahibinin taşımak için seçtiği Oyuncu
    private redrawnObjects: GameObjects.GameObject[] = [];
    private spots = new Map<string, Spot>(); // Oyuncunun Avatarının ekrandaki yeri (Tepkiler için)
    private statusText!: GameObjects.Text;
    private reactions!: GameObjects.Container;
    private avatarPicker!: AvatarPicker;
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

        label(this, MID_X, TITLE.y, `Oda ${this.session.code}`, TITLE.size, { title: true });
        const linkText = label(this, MID_X, LINK.y, link, LINK.size, {
            keepCase: true,
            color: hex(ACCENT)
        }).setInteractive({ useHandCursor: true });
        const hint = 'Linki kopyalamak için tıkla ve arkadaşlarına gönder';
        const linkHint = label(this, MID_X, LINK_HINT.y, hint, LINK_HINT.size, { color: hex(MUTED) });
        linkText.on('pointerdown', () => {
            navigator.clipboard?.writeText(link).then(
                () => linkHint.setText('KOPYALANDI'),
                () => linkHint.setText('KOPYALANAMADI; LİNKİ ELLE SEÇ')
            );
        });
        const howTo = this.session.owner
            ? 'Bir Oyuncuya tıkla, sonra gideceği sütuna tıkla.'
            : 'Takımları Oda Sahibi kuruyor.';
        label(this, MID_X, HOW_TO.y, howTo, HOW_TO.size);

        this.createAvatarPicker();
        feedbackButton(this, () => ({ room: this.session.room.id }));
        this.statusText = label(this, MID_X, STATUS.y, '', STATUS.size, { head: true });
        this.reactions = roomControls(this, this.session, (from, reaction) => this.showReaction(from, reaction));

        this.session.onChange = () => {
            this.needsRedraw = true;
        };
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
        if (spot) floatReaction(this, spot.x, spot.y - REACTION_ABOVE_SPOT, reaction, REACTION_SCALE.onAvatar);
        else floatReaction(this, this.reactions.x, LOOSE_REACTION_Y, reaction, REACTION_SCALE.elsewhere);
    }

    private render() {
        this.redrawnObjects.forEach(obj => obj.destroy());
        this.redrawnObjects = [];
        this.spots.clear();

        const { players, teams, startProblem } = this.session.room;
        // Seçili Oyuncu bu arada Odadan çıkmış olabilir.
        if (!players.some(p => p.id === this.selectedId)) this.selectedId = null;

        const me = playerById(this.session.room, this.session.myId);
        if (me) this.avatarPicker.show(me.avatar, teamColor(me.teamId));

        const columns = [
            { teamId: null as number | null, title: 'İzleyiciler' },
            ...teams.map(team => ({ teamId: team.id as number | null, title: team.name }))
        ];
        const canAddTeam = this.session.owner !== undefined && teams.length < MAX_TEAMS;
        const slots = columns.length + (canAddTeam ? 1 : 0);
        const centeredLeft = MID_X - ((slots - 1) * (COLUMN_WIDTH + COLUMN_GAP)) / 2 - COLUMN_WIDTH / 2;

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
                    () => this.session.owner?.addTeam(),
                    { size: ADD_TEAM_TEXT_SIZE }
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
    private createAvatarPicker() {
        box(this, MARGIN, PICKER_BOX.y, PICKER_BOX.w, PICKER_BOX.h);
        label(this, PICKER_X, PICKER_HEADING.y, 'Avatarın', PICKER_HEADING.size, { head: true });
        this.avatarPicker = new AvatarPicker(this, AVATAR_PICKER, step => {
            const me = playerById(this.session.room, this.session.myId);
            if (!me) return;
            const next = nextAvatar(me.avatar, step);
            saveAvatar(next);
            this.session.setAvatar(next);
        });
    }

    private drawMatchSettings() {
        const { targetScore, matchDurationMin, startProblem } = this.session.room;
        const owner = this.session.owner;
        const { y, textSize: size } = SETTINGS;
        const durationText = matchDurationMin === null ? 'Kapalı' : `${matchDurationMin} dk`;

        // Oyuncular ayarları görür; yalnızca Oda Sahibi - ve + düğmeleriyle değiştirir.
        const target = TARGET_STEP;
        const duration = DURATION_STEP;
        const targetX = (target.minusX + target.plusX) / 2;
        const durationX = (duration.minusX + duration.plusX) / 2;
        this.keep(label(this, targetX, y, `Hedef Sayı: ${targetScore}`, size, { head: true }));
        this.keep(label(this, durationX, y, `Maç Süresi: ${durationText}`, size, { head: true }));
        if (!owner) return;
        const stepTarget = (by: number) => () => owner.setTargetScore(targetScore + by);
        const stepTime = (by: number) => () => owner.setMatchDuration(stepDuration(matchDurationMin, by));
        this.keep(button(this, target.minusX, y, target.w, target.h, '-', stepTarget(-1), { size }));
        this.keep(button(this, target.plusX, y, target.w, target.h, '+', stepTarget(1), { size }));
        this.keep(button(this, duration.minusX, y, duration.w, duration.h, '-', stepTime(-1), { size }));
        this.keep(button(this, duration.plusX, y, duration.w, duration.h, '+', stepTime(1), { size }));
        const start = () => owner.startMatch(MATCH_GAMES.map(game => game.key));
        this.keep(
            button(this, START_BUTTON.x, y, START_BUTTON.w, START_BUTTON.h, 'Maçı başlat', start, {
                enabled: !startProblem,
                fill: GOOD,
                color: hex(PANEL),
                size
            })
        );
    }

    private drawColumn(left: number, teamId: number | null, title: string, members: Player[]) {
        const owner = this.session.owner;
        const color = teamColor(teamId);

        this.keep(box(this, left, COLUMN_TOP, COLUMN_WIDTH, COLUMN_HEIGHT, { shadow: COLUMN_SHADOW }));
        this.keep(
            this.add
                .rectangle(
                    left + BOX_LINE,
                    COLUMN_TOP + BOX_LINE,
                    COLUMN_WIDTH - 2 * BOX_LINE,
                    HEADER - BOX_LINE,
                    color
                )
                .setOrigin(0)
        );
        this.keep(this.add.rectangle(left, COLUMN_TOP + HEADER, COLUMN_WIDTH, BOX_LINE, INK).setOrigin(0));
        const headerY = COLUMN_TOP + HEADER / 2 + 1;
        this.keep(
            label(this, left + HEADER_TEXT.x, headerY, `${title} (${members.length})`, HEADER_TEXT.size, {
                head: true,
                color: hex(PANEL),
                origin: ORIGIN.leftMiddle
            })
        );

        if (owner) {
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
                owner.assign(playerId, teamId);
            });
        }

        const isSpectatorColumn = teamId === null;
        if (owner && !isSpectatorColumn) {
            const remove = this.keep(
                label(this, left + COLUMN_WIDTH - REMOVE_TEAM.right, headerY, 'x', REMOVE_TEAM.size, {
                    head: true,
                    color: hex(PANEL)
                }).setInteractive({ useHandCursor: true })
            );
            remove.on('pointerdown', () => owner.removeTeam(teamId));
        }

        members.forEach((player, row) => {
            const y = COLUMN_TOP + HEADER + ROWS_TOP + row * ROW + ROW / 2;
            const isMe = player.id === this.session.myId;
            const selected = player.id === this.selectedId;
            const chipX = left + CHIP.inset;
            const chipY = y - ROW / 2 + CHIP.gap;
            const chipW = COLUMN_WIDTH - 2 * CHIP.inset;
            const chipH = ROW - 2 * CHIP.gap;
            const g = this.keep(this.add.graphics());
            drawBox(g, chipX, chipY, chipW, chipH, {
                fill: selected ? ACCENT : isMe ? HOVER : PANEL,
                shadow: 0,
                line: 2
            });
            const avatarX = left + ROW_AVATAR.x;
            this.keep(avatar(this, avatarX, y, player.avatar, ROW_AVATAR.size, color));
            this.spots.set(player.id, { x: avatarX, y: y - SPOT_ABOVE_AVATAR });
            const name = `${player.name}${player.isOwner ? ' ★' : ''}${isMe ? ' (sen)' : ''}`;
            this.keep(label(this, left + ROW_NAME.x, y + 1, name, ROW_NAME.size, { origin: ORIGIN.leftMiddle }));

            if (!owner) return;
            const chip = this.keep(
                this.add.zone(chipX, chipY, chipW, chipH).setOrigin(0).setInteractive({ useHandCursor: true })
            );
            chip.on('pointerdown', () => {
                this.selectedId = selected ? null : player.id; // tekrar tıklamak seçimi kaldırır
                this.needsRedraw = true;
            });
        });
    }
}
