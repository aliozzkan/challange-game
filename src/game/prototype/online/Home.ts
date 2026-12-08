// PROTOTİP: Giriş ekranı. Oyuncu Avatarını seçer ve adını yazar; linkte Oda kodu varsa o Odaya katılır, yoksa yeni Oda kurar.
// Seçilen Avatar cihazda hatırlanır.

import { GameObjects, Scene } from 'phaser';
import { hostRoom, joinRoom } from './Room.ts';
import { MAX_NAME_LENGTH } from './RoomState.ts';
import { feedbackButton } from './Feedback.ts';
import { AVATAR_COUNT } from './avatars.ts';
import { prepareArt } from '../../ui/art.ts';
import { up } from '../../ui/format.ts';
import { ALERT, hex, MUTED } from '../../ui/palette.ts';
import { enterScene, leaveScene } from '../../ui/transitions.ts';
import { avatar, box, button, label, soundButton } from '../../ui/widgets.ts';
import { loadOrCreateAvatar, saveAvatar } from './deviceAvatar.ts';

export class Home extends Scene {
    private playerName = '';
    private avatarIndex = 0;
    private connecting = false;
    private message = ''; // Lobiden dönerken gösterilecek not (ör. "Oda kapandı")
    private nameText!: GameObjects.Text;
    private statusText!: GameObjects.Text;
    private avatarView: GameObjects.Container | null = null;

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
        this.avatarView = null;
        this.avatarIndex = loadOrCreateAvatar();

        label(this, 512, 92, 'CHALLANGE RACE', 64, { title: true });
        label(this, 512, 150, roomCode ? `"${roomCode}" Odasına katılıyorsun` : 'Yeni bir Oda kur', 30, {
            color: hex(MUTED)
        });

        box(this, 232, 190, 560, 420);

        this.drawAvatarPicker();

        label(this, 512, 444, 'Adın', 24, { head: true });
        box(this, 302, 466, 420, 62, { shadow: 0 });
        this.nameText = label(this, 512, 498, '', 38);

        button(
            this,
            512,
            572,
            300,
            50,
            roomCode ? 'Katıl (Enter)' : 'Oda kur (Enter)',
            () => void this.enter(roomCode),
            { size: 22 }
        );
        this.statusText = label(this, 512, 650, this.message, 26, { color: hex(ALERT), wrap: 900 });

        const games = label(this, 512, 704, 'Mini oyun denemeleri', 22, { color: hex(MUTED) }).setInteractive({
            useHandCursor: true
        });
        games.on('pointerdown', () => this.scene.start('Menu'));

        feedbackButton(this, () => ({}));
        soundButton(this, 20, 752);
        // Ölçüm (ADR 0002): yalnızca anonim cihaz kimliği tutulur, isim ya da iletişim bilgisi tutulmaz.
        label(this, 512, 752, 'Oyunu iyileştirmek için anonim kullanım verisi toplanır.', 18, {
            color: hex(MUTED),
            origin: [0.5, 1]
        });

        const onKeyDown = (event: KeyboardEvent) => this.onKey(event, roomCode);
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
        this.renderAvatar();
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

    private drawAvatarPicker() {
        label(this, 512, 222, 'Avatarın', 24, { head: true });
        button(this, 382, 316, 52, 52, '<', () => this.pickAvatar(-1), { size: 24 });
        button(this, 642, 316, 52, 52, '>', () => this.pickAvatar(1), { size: 24 });
    }

    private pickAvatar(step: number) {
        if (this.connecting) return;
        this.avatarIndex = (this.avatarIndex + step + AVATAR_COUNT) % AVATAR_COUNT;
        saveAvatar(this.avatarIndex);
        this.renderAvatar();
    }

    private renderAvatar() {
        this.avatarView?.destroy();
        this.avatarView = avatar(this, 512, 316, this.avatarIndex, 124);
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
