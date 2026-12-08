// Mini Oyunları Maç dışında tek başına oynatan menü (Giriş ekranındaki "Mini oyun denemeleri"). Bir satıra
// tıklayınca o oyunun sahnesi açılır.

import { Scene } from 'phaser';
import { WIDTH } from '../display.ts';
import { hex } from '../ui/palette.ts';
import { BOX, HINT, SCREEN_BG, WHITE } from './colors.ts';
import { GAMES } from './games.ts';
import { MIDDLE } from '../ui/widgets.ts';

const ROWS_PER_COLUMN = 15;
const ROW = { w: 320, h: 35, textInset: 12, textSize: 20 } as const;
const COLUMN_W = 336;
// Üç sütun, ekranın ortasında: 45 oyuna kadar sığar.
const FIRST_COLUMN_X = WIDTH / 2 - COLUMN_W;
const FIRST_ROW_Y = 108;
const ROW_PITCH = 41;
const TITLE = { y: 50, size: 34 } as const;
const FOOTER = { y: 745, size: 18 } as const;
const ROW_HOVER = 0x4d566b;

export class Menu extends Scene {
    constructor() {
        super('Menu');
    }

    create() {
        this.cameras.main.setBackgroundColor(hex(SCREEN_BG));
        this.add
            .text(WIDTH / 2, TITLE.y, 'MİNİ OYUN SEÇİMİ', {
                fontFamily: 'Arial Black',
                fontSize: TITLE.size,
                color: hex(WHITE)
            })
            .setOrigin(MIDDLE);

        GAMES.forEach((game, i) => {
            const x = FIRST_COLUMN_X + Math.floor(i / ROWS_PER_COLUMN) * COLUMN_W;
            const y = FIRST_ROW_Y + (i % ROWS_PER_COLUMN) * ROW_PITCH;
            const row = this.add.rectangle(x, y, ROW.w, ROW.h, BOX).setInteractive({ useHandCursor: true });
            this.add
                .text(x - ROW.w / 2 + ROW.textInset, y, `${game.no}.  ${game.name}`, {
                    fontFamily: 'Arial',
                    fontSize: ROW.textSize,
                    color: hex(WHITE)
                })
                .setOrigin(0, MIDDLE);

            row.on('pointerover', () => row.setFillStyle(ROW_HOVER));
            row.on('pointerout', () => row.setFillStyle(BOX));
            // Boş veri şart: Phaser veri verilmeyince sahnenin önceki verisini (Maç Etabıysa MatchRun) saklar.
            row.on('pointerdown', () => this.scene.start(game.key, {}));
        });

        this.add
            .text(WIDTH / 2, FOOTER.y, 'Bir oyuna tıkla. Oyundan menüye dönmek için ESC.', {
                fontFamily: 'Arial',
                fontSize: FOOTER.size,
                color: hex(HINT)
            })
            .setOrigin(MIDDLE);

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') this.scene.start('Home');
        };
        window.addEventListener('keydown', onKeyDown);
        this.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
    }
}
