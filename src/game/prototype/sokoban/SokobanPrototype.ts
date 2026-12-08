// PROTOTİP: Kutu İtme Mini Oyunu. Ok tuşlarıyla yürü, kutuları iterek sarı noktalara yerleştir. 2 bölüm.
// Başarısız olmak yok: kutuyu köşeye sıkıştıran R ile bölümü baştan alır; bedeli kaybettiği zaman.
// Bölümler sabit: aynı Etapta bütün Takımlar aynı bulmacayı çözer.
// Kural ve çizim bilerek aynı dosyada; oyun seçilirse Stroop'taki gibi ayrı bir Rules dosyasına ayrılır.

import { BOX, GREEN, MiniGame, YELLOW } from '../picker/MiniGame.ts';

// #: duvar   @: oyuncu   $: kutu   .: hedef   boşluk: zemin
const LEVELS = [
    ['#########', '#   #   #', '# $ # . #', '# @   $ #', '#  .    #', '#########'],
    ['#######', '#  .  #', '# $#$ #', '#  @  #', '#  .  #', '#######']
];

const MOVES: Record<string, [number, number]> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1]
};
const CELL = 64;
const at = (row: number, col: number) => `${row},${col}`;

export class SokobanPrototype extends MiniGame {
    private level = 0;
    private map: string[] = [];
    private boxes = new Set<string>();
    private targets: string[] = [];
    private row = 0;
    private col = 0;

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
        this.map = LEVELS[level];
        this.boxes = new Set();
        this.targets = [];
        this.map.forEach((line, r) =>
            [...line].forEach((ch, c) => {
                if (ch === '$') this.boxes.add(at(r, c));
                if (ch === '.') this.targets.push(at(r, c));
                if (ch === '@') {
                    this.row = r;
                    this.col = c;
                }
            })
        );
        this.progress(level, LEVELS.length);
        this.draw();
    }

    private isWall(row: number, col: number) {
        return this.map[row][col] === '#';
    }

    protected onKey(key: string) {
        if (key === 'r' || key === 'R') {
            this.mistakes++;
            return this.loadLevel(this.level);
        }
        const move = MOVES[key];
        if (!move) return;

        const [dr, dc] = move;
        const r = this.row + dr;
        const c = this.col + dc;
        if (this.isWall(r, c)) return;

        if (this.boxes.has(at(r, c))) {
            // Kutunun arkası boşsa kutu bir kare ilerler; değilse hiçbir şey olmaz.
            const br = r + dr;
            const bc = c + dc;
            if (this.isWall(br, bc) || this.boxes.has(at(br, bc))) return;
            this.boxes.delete(at(r, c));
            this.boxes.add(at(br, bc));
        }
        this.row = r;
        this.col = c;

        if (this.targets.every(target => this.boxes.has(target))) {
            this.progress(this.level + 1, LEVELS.length);
            if (this.level + 1 >= LEVELS.length) return this.win();
            return this.loadLevel(this.level + 1);
        }
        this.draw();
    }

    // Tahta küçük olduğu için her hamlede baştan çiziyoruz; en basit yol bu.
    private draw() {
        this.clear();
        const left = 512 - (this.map[0].length * CELL) / 2 + CELL / 2;
        const top = 430 - (this.map.length * CELL) / 2 + CELL / 2;
        const x = (col: number) => left + col * CELL;
        const y = (row: number) => top + row * CELL;

        this.map.forEach((line, r) =>
            [...line].forEach((ch, c) => {
                this.track(this.add.rectangle(x(c), y(r), CELL - 2, CELL - 2, ch === '#' ? BOX : 0x242936));
            })
        );
        this.targets.forEach(target => {
            const [r, c] = target.split(',').map(Number);
            this.circle(x(c), y(r), 10, YELLOW);
        });
        this.boxes.forEach(box => {
            const [r, c] = box.split(',').map(Number);
            this.rect(x(c), y(r), 50, 50, this.targets.includes(box) ? GREEN : 0xb5793a);
        });
        this.circle(x(this.col), y(this.row), 22, 0x4fc3f7);
    }
}
