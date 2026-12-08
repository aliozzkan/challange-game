// PROTOTİP: Kutu İtme Mini Oyunu. Ok tuşlarıyla yürü, kutuları iterek sarı noktalara yerleştir. 2 bölüm.
// Başarısız olmak yok: kutuyu köşeye sıkıştıran R ile bölümü baştan alır; bedeli kaybettiği zaman.
// Kurallar SokobanRules'ta; bu dosya çizer ve girdiyi iletir.

import { BOX, GREEN, MiniGame, YELLOW } from '../picker/MiniGame.ts';
import { SOKOBAN_LEVELS, SokobanBoard, type Cell } from './SokobanRules.ts';

const MOVES: Record<string, Cell> = {
    ArrowUp: { row: -1, col: 0 },
    ArrowDown: { row: 1, col: 0 },
    ArrowLeft: { row: 0, col: -1 },
    ArrowRight: { row: 0, col: 1 }
};
const CELL = 64;

export class SokobanPrototype extends MiniGame {
    private level = 0;
    private board!: SokobanBoard;

    constructor() {
        super(
            'SokobanPrototype',
            'KUTU İTME',
            'Ok tuşlarıyla yürü, kutuları iterek sarı noktalara koy.\nKutu yalnızca itilir, çekilmez. Sıkışırsan R: bölümü baştan al.'
        );
    }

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
        const left = 512 - (board.colCount * CELL) / 2 + CELL / 2;
        const top = 430 - (board.rowCount * CELL) / 2 + CELL / 2;
        const x = (cell: Cell) => left + cell.col * CELL;
        const y = (cell: Cell) => top + cell.row * CELL;

        for (let row = 0; row < board.rowCount; row++) {
            for (let col = 0; col < board.colCount; col++) {
                const cell = { row, col };
                this.track(
                    this.add.rectangle(x(cell), y(cell), CELL - 2, CELL - 2, board.isWall(cell) ? BOX : 0x242936)
                );
            }
        }
        board.targets.forEach(target => this.circle(x(target), y(target), 10, YELLOW));
        board.boxes.forEach(box => this.rect(x(box), y(box), 50, 50, board.isTarget(box) ? GREEN : 0xb5793a));
        this.circle(x(board.player), y(board.player), 22, 0x4fc3f7);
    }
}
