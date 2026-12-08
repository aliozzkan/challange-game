// PROTOTİP: Giriş ekranı. Oyuncu Avatarını seçer ve adını yazar; linkte Oda kodu varsa o Odaya katılır, yoksa yeni Oda kurar.
// Seçilen Avatar cihazda hatırlanır.

import { GameObjects, Scene } from 'phaser';
import { hostRoom, joinRoom } from './Room';
import { feedbackButton } from './Feedback';
import { AVATAR_COUNT, AVATARS } from './avatars';
import { ALERT, avatar, box, button, hex, label, MUTED, prepareArt, saveAvatar, savedAvatar, soundButton, up } from './ui';

export class Home extends Scene {
    private playerName = '';
    private avatarIndex = 0;
    private busy = false;       // bağlanırken tuşları yok say
    private message = '';       // Lobiden dönerken gösterilecek not (ör. "Oda kapandı")
    private nameText!: GameObjects.Text;
    private statusText!: GameObjects.Text;
    private avatarView: GameObjects.Container | null = null;
    private avatarName!: GameObjects.Text;

    constructor () {
        super('Home');
    }

    // init(): sahne açılırken create()'ten önce çalışır; scene.start ile yollanan veri buraya gelir.
    init (data: { message?: string }) {
        this.busy = false;
        this.message = data.message ?? '';
    }

    create () {
        // Linkteki "?oda=abc123" kısmını okur. Yoksa null döner.
        const roomCode = new URLSearchParams(window.location.search).get('oda');

        this.scene.stop('RaceStrip');   // Maçtan buraya düşüldüyse yarış şeridi kapansın
        prepareArt(this);
        this.avatarView = null;
        this.avatarIndex = savedAvatar();

        label(this, 512, 92, 'CHALLANGE RACE', 64, { head: true, shadow: true, color: '#fffaf0' });
        label(this, 512, 150, roomCode ? `"${roomCode}" Odasına katılıyorsun` : 'Yeni bir Oda kur', 30, { color: hex(MUTED) });

        box(this, 232, 190, 560, 420);

        // Avatar seçimi: ok tuşlarıyla ya da < > düğmeleriyle.
        label(this, 512, 222, 'Avatarın', 24, { head: true });
        button(this, 382, 316, 52, 52, '<', () => this.pickAvatar(-1), { size: 24 });
        button(this, 642, 316, 52, 52, '>', () => this.pickAvatar(1), { size: 24 });
        this.avatarName = label(this, 512, 398, '', 24, { color: hex(MUTED) });

        label(this, 512, 444, 'Adın', 24, { head: true });
        box(this, 302, 466, 420, 62, { shadow: 0 });
        this.nameText = label(this, 512, 498, '', 38);

        button(this, 512, 572, 300, 50, roomCode ? 'Katıl (Enter)' : 'Oda kur (Enter)', () => void this.enter(roomCode), { size: 22 });
        this.statusText = label(this, 512, 650, this.message, 26, { color: hex(ALERT), wrap: 900 });

        const games = label(this, 512, 704, 'Mini oyun denemeleri', 22, { color: hex(MUTED) }).setInteractive({ useHandCursor: true });
        games.on('pointerdown', () => this.scene.start('Menu'));

        feedbackButton(this, () => ({}));
        soundButton(this, 20, 752);
        // Ölçüm (ADR 0002): yalnızca anonim cihaz kimliği tutulur, isim ya da iletişim bilgisi tutulmaz.
        label(this, 512, 752, 'Oyunu iyileştirmek için anonim kullanım verisi toplanır.', 18, { color: hex(MUTED), origin: [0.5, 1] });

        const onKeyDown = (event: KeyboardEvent) => this.onKey(event, roomCode);
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
        this.renderAvatar();
        this.renderName();
    }

    private onKey (event: KeyboardEvent, roomCode: string | null) {
        if (this.busy) return;
        if (event.key === 'Enter') return void this.enter(roomCode);
        if (event.key === 'ArrowLeft') return this.pickAvatar(-1);
        if (event.key === 'ArrowRight') return this.pickAvatar(1);
        if (event.key === 'Backspace') this.playerName = this.playerName.slice(0, -1);
        else if (event.key.length === 1 && this.playerName.length < 12) this.playerName += event.key;
        this.renderName();
    }

    private pickAvatar (step: number) {
        if (this.busy) return;
        this.avatarIndex = (this.avatarIndex + step + AVATAR_COUNT) % AVATAR_COUNT;
        saveAvatar(this.avatarIndex);
        this.renderAvatar();
    }

    private renderAvatar () {
        this.avatarView?.destroy();
        this.avatarView = avatar(this, 512, 316, this.avatarIndex, 124);
        this.avatarName.setText(up(AVATARS[this.avatarIndex].name));
    }

    private renderName () {
        this.nameText.setText(`${up(this.playerName)}_`);
    }

    // async/await: ağ işi zaman alır; await o iş bitene kadar bu fonksiyonu bekletir ama oyunu dondurmaz.
    private async enter (roomCode: string | null) {
        if (this.busy) return;
        if (!this.playerName.trim()) return void this.statusText.setText('ÖNCE ADINI YAZ.');
        this.busy = true;
        this.statusText.setColor(hex(MUTED)).setText('BAĞLANIYOR…');
        try {
            const session = roomCode
                ? await joinRoom(roomCode, this.playerName, this.avatarIndex)
                : await hostRoom(this.playerName, this.avatarIndex);
            this.scene.start('Lobby', { session });
        } catch (error) {
            this.busy = false;
            this.statusText.setColor(hex(ALERT)).setText(up((error as Error).message));
        }
    }
}
