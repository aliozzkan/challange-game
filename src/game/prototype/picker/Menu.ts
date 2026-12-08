// PROTOTİP: Denenecek Mini Oyunların listelendiği menü. Bir satıra tıklayınca o oyunun sahnesi açılır.

import { Scene } from 'phaser';
import { GAMES } from './games.ts';

const ROWS_PER_COLUMN = 15;

export class Menu extends Scene {
    constructor() {
        super('Menu');
    }

    create() {
        this.cameras.main.setBackgroundColor('#1b1f2a');
        this.add
            .text(512, 50, 'MİNİ OYUN SEÇİMİ', { fontFamily: 'Arial Black', fontSize: 34, color: '#ffffff' })
            .setOrigin(0.5);

        GAMES.forEach((game, i) => {
            const x = 176 + Math.floor(i / ROWS_PER_COLUMN) * 336; // üç sütun: 45 oyuna kadar sığar
            const y = 108 + (i % ROWS_PER_COLUMN) * 41;
            const row = this.add.rectangle(x, y, 320, 35, 0x3a4152).setInteractive({ useHandCursor: true });
            this.add
                .text(x - 148, y, `${game.no}.  ${game.name}`, { fontFamily: 'Arial', fontSize: 20, color: '#ffffff' })
                .setOrigin(0, 0.5);

            row.on('pointerover', () => row.setFillStyle(0x4d566b));
            row.on('pointerout', () => row.setFillStyle(0x3a4152));
            // Boş veri şart: Phaser veri verilmeyince sahnenin önceki verisini (Maç Etabıysa MatchRun) saklar.
            row.on('pointerdown', () => this.scene.start(game.key, {}));
        });

        this.add
            .text(512, 745, 'Bir oyuna tıkla. Oyundan menüye dönmek için ESC.', {
                fontFamily: 'Arial',
                fontSize: 18,
                color: '#aabbcc'
            })
            .setOrigin(0.5);

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') this.scene.start('Home');
        };
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
    }
}
