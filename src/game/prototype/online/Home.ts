// PROTOTİP: Giriş ekranı. Oyuncu adını yazar; linkte Oda kodu varsa o Odaya katılır, yoksa yeni Oda kurar.

import { GameObjects, Scene } from 'phaser';
import { hostRoom, joinRoom } from './Room';
import { feedbackButton } from './Feedback';

const FONT = 'Arial Black';

export class Home extends Scene {
    private playerName = '';
    private busy = false;       // bağlanırken tuşları yok say
    private message = '';       // Lobiden dönerken gösterilecek not (ör. "Oda kapandı")
    private nameText!: GameObjects.Text;
    private statusText!: GameObjects.Text;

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
        this.cameras.main.setBackgroundColor('#1b1f2a');
        this.add.text(512, 140, 'CHALLANGE RACE', { fontFamily: FONT, fontSize: 56, color: '#ffffff' }).setOrigin(0.5);
        this.add.text(512, 250, roomCode ? `"${roomCode}" Odasına katılıyorsun` : 'Yeni bir Oda kur',
            { fontFamily: FONT, fontSize: 28, color: '#ffd166' }).setOrigin(0.5);

        this.add.text(512, 330, 'Adın:', { fontFamily: 'Arial', fontSize: 22, color: '#aabbcc' }).setOrigin(0.5);
        this.add.rectangle(512, 390, 420, 70, 0x3a4152).setStrokeStyle(2, 0xffffff, 0.5);
        this.nameText = this.add.text(512, 390, '', { fontFamily: FONT, fontSize: 36, color: '#ffffff' }).setOrigin(0.5);
        this.add.text(512, 460, roomCode ? 'Katılmak için ENTER' : 'Oda kurmak için ENTER',
            { fontFamily: 'Arial', fontSize: 20, color: '#aabbcc' }).setOrigin(0.5);
        this.statusText = this.add.text(512, 540, this.message,
            { fontFamily: 'Arial', fontSize: 22, color: '#ff6b6b', align: 'center' }).setOrigin(0.5);

        const games = this.add.text(512, 720, 'Mini oyun denemeleri', { fontFamily: 'Arial', fontSize: 18, color: '#778899' })
            .setOrigin(0.5).setInteractive({ useHandCursor: true });
        games.on('pointerdown', () => this.scene.start('Menu'));

        feedbackButton(this, () => ({}));
        // Ölçüm (ADR 0002): yalnızca anonim cihaz kimliği tutulur, isim ya da iletişim bilgisi tutulmaz.
        this.add.text(512, 756, 'Oyunu iyileştirmek için anonim kullanım verisi toplanır.',
            { fontFamily: 'Arial', fontSize: 14, color: '#667085' }).setOrigin(0.5, 1);

        const onKeyDown = (event: KeyboardEvent) => this.onKey(event, roomCode);
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
        this.renderName();
    }

    private onKey (event: KeyboardEvent, roomCode: string | null) {
        if (this.busy) return;
        if (event.key === 'Enter') return void this.enter(roomCode);
        if (event.key === 'Backspace') this.playerName = this.playerName.slice(0, -1);
        else if (event.key.length === 1 && this.playerName.length < 12) this.playerName += event.key;
        this.renderName();
    }

    private renderName () {
        this.nameText.setText(this.playerName + '|');
    }

    // async/await: ağ işi zaman alır; await o iş bitene kadar bu fonksiyonu bekletir ama oyunu dondurmaz.
    private async enter (roomCode: string | null) {
        if (!this.playerName.trim()) return this.statusText.setText('Önce adını yaz.');
        this.busy = true;
        this.statusText.setColor('#aabbcc').setText('Bağlanıyor…');
        try {
            const session = roomCode
                ? await joinRoom(roomCode, this.playerName)
                : await hostRoom(this.playerName);
            this.scene.start('Lobby', { session });
        } catch (error) {
            this.busy = false;
            this.statusText.setColor('#ff6b6b').setText((error as Error).message);
        }
    }
}
