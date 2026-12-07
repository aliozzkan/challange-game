// PROTOTİP: Hafıza oyunları (7–9).

import { GameObjects } from 'phaser';
import { BOX, GREEN, MiniGame, rnd, shuffle } from './MiniGame';

const ICONS = ['🍎', '🍌', '🍇', '🍉', '🍓', '🥕', '🌽', '🍄', '🥑', '🍋', '🍔', '🍕', '🥨', '🧀'];

// 7. Kart Eşleştirme: 12 kart, 6 çift.
type Card = { icon: string; back: GameObjects.Rectangle; face: GameObjects.Text; done: boolean };

export class Pairs extends MiniGame {
    private open: Card[] = [];
    private matched = 0;

    constructor () {
        super('Pairs', 'KART EŞLEŞTİRME', '12 kapalı kart, 6 çift.\nİki kart aç; aynıysa açık kalır.');
    }

    protected begin () {
        this.open = [];
        this.matched = 0;
        this.progress(0, 6);
        const icons = ICONS.slice(0, 6);
        shuffle([...icons, ...icons]).forEach((icon, i) => {
            const x = 287 + (i % 4) * 150;
            const y = 230 + Math.floor(i / 4) * 160;
            const back = this.rect(x, y, 130, 140, BOX);
            const face = this.text(x, y, icon, 64).setVisible(false);
            const card: Card = { icon, back, face, done: false };
            this.click(back, () => this.flip(card));
        });
    }

    private flip (card: Card) {
        if (card.done || this.open.includes(card) || this.open.length >= 2) return;
        card.face.setVisible(true);
        this.open.push(card);
        if (this.open.length < 2) return;

        const [a, b] = this.open;
        if (a.icon === b.icon) {
            a.done = b.done = true;
            a.back.setFillStyle(GREEN);
            b.back.setFillStyle(GREEN);
            this.open = [];
            this.progress(++this.matched, 6);
            if (this.matched >= 6) this.win();
            return;
        }
        this.mistakes++;
        this.time.delayedCall(600, () => {
            if (a.face.active) a.face.setVisible(false);
            if (b.face.active) b.face.setVisible(false);
            this.open = [];
        });
    }
}

// 8. Sayıyı Aklında Tut: 6 haneli sayı 2 saniye görünür, sonra yaz.
export class NumberMemory extends MiniGame {
    private round = 0;
    private answer = '';
    private hidden = false;
    private typed!: GameObjects.Text;

    constructor () {
        super('NumberMemory', 'SAYIYI AKLINDA TUT', '6 haneli sayı 2 saniye görünür.\nKaybolunca yaz. Yanlışsa yeni sayı gelir.\n3 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.round, 3);
        this.buffer = '';
        this.hidden = false;
        this.answer = String(100000 + rnd(900000));
        const shown = this.text(512, 320, this.answer, 96, '#ffd166');
        this.typed = this.text(512, 520, '', 72);
        this.time.delayedCall(2000, () => {
            if (!shown.active) return;
            shown.setText('? ? ? ? ? ?');
            this.typed.setText('_');
            this.hidden = true;
        });
    }

    protected onKey (key: string) {
        if (!this.hidden) return;
        this.typeDigits(key, this.answer, this.typed,
            () => { if (++this.round >= 3) this.win(); else this.next(); },
            () => this.next());
    }
}

// 9. Ne Değişti?: 12 resim görünür, kaybolur, biri değişmiş olarak geri gelir.
export class WhatChanged extends MiniGame {
    private round = 0;
    private canAnswer = false;

    constructor () {
        super('WhatChanged', 'NE DEĞİŞTİ?', '12 resme bak. Kaybolup geri gelince\nbiri değişmiş olacak; onu tıkla.\n4 kez.');
    }

    protected begin () { this.round = 0; this.next(); }

    private next () {
        this.clear();
        this.progress(this.round, 4);
        this.hint('Ezberle…');
        this.canAnswer = false;
        const icons = shuffle(ICONS);
        const changed = rnd(12);

        const faces = icons.slice(0, 12).map((icon, i) => {
            const x = 287 + (i % 4) * 150;
            const y = 230 + Math.floor(i / 4) * 150;
            const box = this.rect(x, y, 130, 130, BOX);
            this.click(box, () => {
                if (!this.canAnswer) return;
                if (i !== changed) return this.miss();
                if (++this.round >= 4) this.win(); else this.next();
            });
            return this.text(x, y, icon, 64);
        });

        this.time.delayedCall(2000, () => faces.forEach(face => { if (face.active) face.setVisible(false); }));
        this.time.delayedCall(2600, () => {
            if (!faces[0].active) return;
            faces.forEach(face => face.setVisible(true));
            faces[changed].setText(icons[12]);   // 13. resim ızgarada yoktu
            this.hint('Hangisi değişti?');
            this.canAnswer = true;
        });
    }
}
