// PROTOTİP: Rakam yazılan Mini Oyunlarda (Sayıyı Aklında Tut) yazılan sayı; Phaser'sız, test edilir.

/** ignored: rakam ya da Backspace değil. typing: yazılıyor. right / wrong: cevap uzunluğuna gelindi, denetlendi. */
export type DigitPress = 'ignored' | 'typing' | 'right' | 'wrong';

/** Cevap kadar rakam yazılınca kendiliğinden denetler (ENTER gerekmez); denetlenince yazılanlar silinir. */
export class DigitInput {
    private typed = '';

    constructor(private readonly answer: string) {}

    press(key: string): DigitPress {
        if (key === 'Backspace') this.typed = this.typed.slice(0, -1);
        else if (/^[0-9]$/.test(key)) this.typed += key;
        else return 'ignored';

        if (this.typed.length < this.answer.length) return 'typing';
        const right = this.typed === this.answer;
        this.typed = '';
        return right ? 'right' : 'wrong';
    }

    /** Ekranda gösterilecek hâli: yazılan rakamlar, hiç yoksa alt çizgi. */
    get shown() {
        return this.typed || '_';
    }
}
