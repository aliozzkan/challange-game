// PROTOTİP: Kutu İtme Mini Oyununun kuralları. Phaser'sız: bölümü okur, yürür, kutu iter, çözüldü mü söyler.

/** Izgarada bir kare; adım olarak kullanıldığında satır ve sütun yönü. */
export type Cell = { row: number; col: number };

// #: duvar   @: oyuncu   $: kutu   .: hedef   boşluk: zemin
// Bölümler sabit: aynı Etapta bütün Takımlar aynı bulmacayı çözer.
export const SOKOBAN_LEVELS: readonly (readonly string[])[] = [
    ['#########', '#   #   #', '# $ # . #', '# @   $ #', '#  .    #', '#########'],
    ['#######', '#  .  #', '# $#$ #', '#  @  #', '#  .  #', '#######']
];

const sameCell = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col;
const add = (cell: Cell, step: Cell): Cell => ({ row: cell.row + step.row, col: cell.col + step.col });

/** Oynanan bir bölüm. Dış kenarı duvarla çevrili olmalı; oyuncu ızgaranın dışına çıkamaz. */
export class SokobanBoard {
    private readonly lines: readonly string[];
    private readonly goals: Cell[] = [];
    private readonly crates: Cell[] = [];
    private position: Cell = { row: 0, col: 0 };

    constructor(lines: readonly string[]) {
        this.lines = lines;
        lines.forEach((line, row) =>
            [...line].forEach((ch, col) => {
                if (ch === '$') this.crates.push({ row, col });
                if (ch === '.') this.goals.push({ row, col });
                if (ch === '@') this.position = { row, col };
            })
        );
    }

    get rowCount(): number {
        return this.lines.length;
    }

    get colCount(): number {
        return this.lines[0].length;
    }

    get player(): Cell {
        return this.position;
    }

    get boxes(): readonly Cell[] {
        return this.crates;
    }

    get targets(): readonly Cell[] {
        return this.goals;
    }

    get isSolved(): boolean {
        return this.goals.every(goal => this.hasBox(goal));
    }

    isWall(cell: Cell): boolean {
        return this.lines[cell.row][cell.col] === '#';
    }

    isTarget(cell: Cell): boolean {
        return this.goals.some(goal => sameCell(goal, cell));
    }

    /**
     * Oyuncuyu `step` yönünde bir kare yürütür. Önünde kutu varsa ve kutunun arkası boşsa kutu da bir kare ilerler.
     * Duvara ya da arkası dolu kutuya yürünemez: hiçbir şey değişmez ve false döner.
     */
    move(step: Cell): boolean {
        const next = add(this.position, step);
        if (this.isWall(next)) return false;

        const box = this.crates.findIndex(crate => sameCell(crate, next));
        if (box !== -1) {
            const behind = add(next, step);
            if (this.isWall(behind) || this.hasBox(behind)) return false;
            this.crates[box] = behind;
        }
        this.position = next;
        return true;
    }

    private hasBox(cell: Cell): boolean {
        return this.crates.some(crate => sameCell(crate, cell));
    }
}
