// PROTOTİP: Kutu İtme Mini Oyunu. Ok tuşlarıyla yürü, kutuları iterek sarı noktalara yerleştir. 2 bölüm.
// Başarısız olmak yok: kutuyu köşeye sıkıştıran R ile bölümü baştan alır; bedeli kaybettiği zaman.
// Kurallar SokobanRules'ta; bu dosya çizer ve girdiyi iletir.

import { WIDTH } from '../../display.ts';
import { BOX, GREEN, YELLOW } from '../picker/colors.ts';
import { MiniGame } from '../picker/MiniGame.ts';
import { SOKOBAN_LEVELS, SokobanBoard, type Cell } from './SokobanRules.ts';

const MOVES: Record<string, Cell> = {
    ArrowUp: { row: -1, col: 0 },
    ArrowDown: { row: 1, col: 0 },
    ArrowLeft: { row: 0, col: -1 },
    ArrowRight: { row: 0, col: 1 }
};
const CELL = 64;
const BOARD_CENTER_Y = 430;
const TARGET_R = 10;
const CRATE_SIZE = 50;
const PLAYER_R = 22;
const COLORS = { floor: 0x242936, crate: 0xb5793a, player: 0x4fc3f7 } as const;

export class SokobanPrototype extends MiniGame {
    private level = 0;
    private board!: SokobanBoard;

    protected begin() {
        this.loadLevel(0);
    }

    private loadLevel(level: number) {
        this.level = level;
        this.board = new SokobanBoard(SOKOBAN_LEVELS[level]);
        this.progress(level, SOKOBAN_LEVELS.length);
        this.draw();
    }

    protected onKey(key: string) {
        if (key === 'r' || key === 'R') {
            this.slip();
            return this.loadLevel(this.level);
        }
        const move = MOVES[key];
        if (!move || !this.board.move(move)) return;

        if (this.board.isSolved) {
            this.progress(this.level + 1, SOKOBAN_LEVELS.length);
            if (this.level + 1 >= SOKOBAN_LEVELS.length) return this.win();
            return this.loadLevel(this.level + 1);
        }
        this.draw();
    }

    // Tahta küçük olduğu için her hamlede baştan çiziyoruz; en basit yol bu.
    private draw() {
        this.clear();
        const board = this.board;
        const left = WIDTH / 2 - (board.colCount * CELL) / 2 + CELL / 2;
        const top = BOARD_CENTER_Y - (board.rowCount * CELL) / 2 + CELL / 2;
        const x = (cell: Cell) => left + cell.col * CELL;
        const y = (cell: Cell) => top + cell.row * CELL;

        for (let row = 0; row < board.rowCount; row++) {
            for (let col = 0; col < board.colCount; col++) {
                const cell = { row, col };
                this.track(
                    this.add.rectangle(x(cell), y(cell), CELL - 2, CELL - 2, board.isWall(cell) ? BOX : COLORS.floor)
                );
            }
        }
        board.targets.forEach(target => this.circle(x(target), y(target), TARGET_R, YELLOW));
        board.boxes.forEach(box =>
            this.rect(x(box), y(box), CRATE_SIZE, CRATE_SIZE, board.isTarget(box) ? GREEN : COLORS.crate)
        );
        this.circle(x(board.player), y(board.player), PLAYER_R, COLORS.player);
    }
}
