// PROTOTİP: Lobi ekranı. Odadaki Oyuncuları ve Oda linkini gösterir.
// Bu ekran Oda Sahibinde de diğer Oyuncularda da aynıdır; veriyi RoomSession'dan alır.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room';
import { MAX_PLAYERS } from './RoomState';

const FONT = 'Arial Black';

export class Lobby extends Scene {
    private session!: RoomSession;
    private countText!: GameObjects.Text;
    private rows: GameObjects.Text[] = [];

    constructor () {
        super('Lobby');
    }

    init (data: { session: RoomSession }) {
        this.session = data.session;
    }

    create () {
        const link = `${window.location.origin}${window.location.pathname}?oda=${this.session.code}`;

        this.cameras.main.setBackgroundColor('#1b1f2a');
        this.add.text(512, 60, `ODA  ${this.session.code.toUpperCase()}`, { fontFamily: FONT, fontSize: 40, color: '#ffffff' }).setOrigin(0.5);

        const linkText = this.add.text(512, 120, link, { fontFamily: 'Arial', fontSize: 20, color: '#ffd166' })
            .setOrigin(0.5).setInteractive({ useHandCursor: true });
        const linkHint = this.add.text(512, 150, 'Linki kopyalamak için tıkla ve arkadaşlarına gönder',
            { fontFamily: 'Arial', fontSize: 16, color: '#778899' }).setOrigin(0.5);
        linkText.on('pointerdown', () => {
            navigator.clipboard?.writeText(link).then(() => linkHint.setText('Kopyalandı'), () => linkHint.setText('Kopyalanamadı; linki elle seç'));
        });

        this.countText = this.add.text(512, 210, '', { fontFamily: FONT, fontSize: 26, color: '#ffffff' }).setOrigin(0.5);

        // 12 boş satır; iki sütun. Oyuncu geldikçe doldurulur.
        this.rows = [];
        for (let i = 0; i < MAX_PLAYERS; i++) {
            const x = 282 + Math.floor(i / 6) * 460;
            const y = 280 + (i % 6) * 62;
            this.add.rectangle(x, y, 430, 52, 0x3a4152);
            this.rows.push(this.add.text(x - 195, y, '', { fontFamily: 'Arial', fontSize: 24, color: '#ffffff' }).setOrigin(0, 0.5));
        }

        this.add.text(512, 700, this.session.isOwner ? 'Sen Oda Sahibisin. Ayrılırsan Oda kapanır.' : 'Oda Sahibinin Maçı başlatması bekleniyor.',
            { fontFamily: 'Arial', fontSize: 18, color: '#aabbcc' }).setOrigin(0.5);
        this.add.text(512, 740, 'ESC: Odadan ayrıl', { fontFamily: 'Arial', fontSize: 16, color: '#778899' }).setOrigin(0.5);

        // Ağdan haber geldikçe ekranı yenile.
        this.session.onChange = () => this.renderPlayers();
        this.session.onClosed = reason => this.scene.start('Home', { message: reason });

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            this.session.onClosed = () => {};   // kendimiz ayrılıyoruz; "Oda kapandı" mesajı gösterme
            this.session.leave();
            this.scene.start('Home', {});
        };
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));

        this.renderPlayers();
    }

    private renderPlayers () {
        const players = this.session.players;
        this.countText.setText(`Oyuncular  ${players.length}/${MAX_PLAYERS}`);
        this.rows.forEach((row, i) => {
            const player = players[i];
            if (!player) return row.setText('');
            const tags = [player.isOwner ? 'Oda Sahibi' : '', player.id === this.session.myId ? 'sen' : ''].filter(Boolean).join(', ');
            row.setText(tags ? `${player.name}  (${tags})` : player.name);
            row.setColor(player.id === this.session.myId ? '#ffd166' : '#ffffff');
        });
    }
}
