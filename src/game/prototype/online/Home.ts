// PROTOTİP: Giriş ekranı. Oyuncu Avatarını seçer ve adını yazar; linkte Oda kodu varsa o Odaya katılır, yoksa yeni
// Oda kurar.
// Seçilen Avatar cihazda hatırlanır.

import { GameObjects, Scene } from 'phaser';
import { hostRoom, joinRoom } from './Room.ts';
import { MAX_NAME_LENGTH } from './RoomState.ts';
import { feedbackButton } from './Feedback.ts';
import { nextAvatar } from './avatars.ts';
import { AvatarPicker } from './AvatarPicker.ts';
import { prepareArt } from '../../ui/art.ts';
import { up } from '../../ui/format.ts';
import { ALERT, hex, MUTED } from '../../ui/palette.ts';
import { enterScene, leaveScene } from '../../ui/transitions.ts';
import { box, button, label, ORIGIN, soundButton } from '../../ui/widgets.ts';
import { loadOrCreateAvatar, saveAvatar } from './deviceAvatar.ts';
import { HEIGHT, MARGIN, MARGIN_BOTTOM, WIDTH } from '../../display.ts';

const MID_X = WIDTH / 2;
const BOTTOM = HEIGHT - MARGIN_BOTTOM;
const TITLE = { y: 92, size: 64 };
const SUBTITLE = { y: 150, size: 30 };
const CARD = { y: 190, w: 560, h: 420 };
const HEADING_SIZE = 24;
const AVATAR_HEADING_Y = 222;
const AVATAR_PICKER = { x: MID_X, y: 316, size: 124, reach: 130, button: 52, text: 24 };
const NAME_HEADING_Y = 444;
const NAME_BOX = { y: 466, w: 420, h: 62 };
const NAME = { y: 498, size: 38 };
const ENTER_BUTTON = { y: 572, w: 300, h: 50, textSize: 22 };
const STATUS = { y: 650, size: 26, wrap: 900 };
const GAMES_LINK = { y: 704, size: 22 };
const PRIVACY_NOTE_SIZE = 18;

export class Home extends Scene {
    private playerName = '';
    private avatarIndex = 0;
    private connecting = false;
    private message = ''; // Lobiden dönerken gösterilecek not (ör. "Oda kapandı")
    private nameText!: GameObjects.Text;
    private statusText!: GameObjects.Text;
    private avatarPicker!: AvatarPicker;

    constructor() {
        super('Home');
    }

    init(data: { message?: string }) {
        this.connecting = false;
        this.message = data.message ?? '';
    }

    create() {
        const roomCode = new URLSearchParams(window.location.search).get('oda');

        enterScene(this);
        this.scene.stop('RaceStrip'); // Maçtan buraya düşüldüyse yarış şeridi kapansın
        prepareArt(this);
        this.avatarIndex = loadOrCreateAvatar();

        label(this, MID_X, TITLE.y, 'CHALLANGE RACE', TITLE.size, { title: true });
        const subtitle = roomCode ? `"${roomCode}" Odasına katılıyorsun` : 'Yeni bir Oda kur';
        label(this, MID_X, SUBTITLE.y, subtitle, SUBTITLE.size, { color: hex(MUTED) });

        box(this, MID_X - CARD.w / 2, CARD.y, CARD.w, CARD.h);

        label(this, MID_X, AVATAR_HEADING_Y, 'Avatarın', HEADING_SIZE, { head: true });
        this.avatarPicker = new AvatarPicker(this, AVATAR_PICKER, step => this.pickAvatar(step));

        label(this, MID_X, NAME_HEADING_Y, 'Adın', HEADING_SIZE, { head: true });
        box(this, MID_X - NAME_BOX.w / 2, NAME_BOX.y, NAME_BOX.w, NAME_BOX.h, { shadow: 0 });
        this.nameText = label(this, MID_X, NAME.y, '', NAME.size);

        const { y, w, h, textSize } = ENTER_BUTTON;
        const enterText = roomCode ? 'Katıl (Enter)' : 'Oda kur (Enter)';
        button(this, MID_X, y, w, h, enterText, () => void this.enter(roomCode), { size: textSize });
        this.statusText = label(this, MID_X, STATUS.y, this.message, STATUS.size, {
            color: hex(ALERT),
            wrap: STATUS.wrap
        });

        const games = label(this, MID_X, GAMES_LINK.y, 'Mini oyun denemeleri', GAMES_LINK.size, {
            color: hex(MUTED)
        }).setInteractive({ useHandCursor: true });
        games.on('pointerdown', () => this.scene.start('Menu'));

        feedbackButton(this, () => ({}));
        soundButton(this, MARGIN, BOTTOM);
        // Ölçüm (ADR 0002): yalnızca anonim cihaz kimliği tutulur, isim ya da iletişim bilgisi tutulmaz.
        label(this, MID_X, BOTTOM, 'Oyunu iyileştirmek için anonim kullanım verisi toplanır.', PRIVACY_NOTE_SIZE, {
            color: hex(MUTED),
            origin: ORIGIN.bottomCenter
        });

        const onKeyDown = (event: KeyboardEvent) => this.onKey(event, roomCode);
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
        this.avatarPicker.show(this.avatarIndex);
        this.renderName();
    }

    private onKey(event: KeyboardEvent, roomCode: string | null) {
        if (this.connecting) return;
        if (event.key === 'Enter') return void this.enter(roomCode);
        if (event.key === 'ArrowLeft') return this.pickAvatar(-1);
        if (event.key === 'ArrowRight') return this.pickAvatar(1);
        if (event.key === 'Backspace') this.playerName = this.playerName.slice(0, -1);
        else if (event.key.length === 1 && this.playerName.length < MAX_NAME_LENGTH) this.playerName += event.key;
        this.renderName();
    }

    private pickAvatar(step: number) {
        if (this.connecting) return;
        this.avatarIndex = nextAvatar(this.avatarIndex, step);
        saveAvatar(this.avatarIndex);
        this.avatarPicker.show(this.avatarIndex);
    }

    private renderName() {
        this.nameText.setText(`${up(this.playerName)}_`);
    }

    private async enter(roomCode: string | null) {
        if (this.connecting) return;
        if (!this.playerName.trim()) return void this.statusText.setText('ÖNCE ADINI YAZ.');
        this.connecting = true;
        this.statusText.setColor(hex(MUTED)).setText('BAĞLANIYOR…');
        try {
            const session = roomCode
                ? await joinRoom(roomCode, this.playerName, this.avatarIndex)
                : await hostRoom(this.playerName, this.avatarIndex);
            leaveScene(this, 'Lobby', { session });
        } catch (error) {
            this.connecting = false;
            this.statusText.setColor(hex(ALERT)).setText(up((error as Error).message));
        }
    }
}
