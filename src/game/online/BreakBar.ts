// Maç ekranının Tur arası çubuğu: yarışın başlamasına (Final Turunda Maç sonucuna) kalan süre. Tur Sonu
// ve Tur Açılışı boyunca tek çubuk olarak akar; bitişi Oda Sahibinin saati belirler (MatchScreenMemory.breakEndsAt).

import { GameObjects, Scene } from 'phaser';
import type { Ms } from './domain.ts';
import { AREA_W, AREA_X, BAR_Y } from './matchLayout.ts';
import { up } from '../ui/format.ts';
import { hex, INK, MUTED, TRACK } from '../ui/palette.ts';
import { label, ORIGIN } from '../ui/widgets.ts';
import { MS_PER_SECOND } from '../time.ts';

const BAR_H = 10;
const TEXT_ABOVE = 16;
const FONT = { title: 20, left: 24 } as const;

/** Görünümün çubuğu: etiket ve çubuğun dolu hâline karşılık gelen süre. */
export type BreakSpec = { label: string; total: Ms };

export class BreakBar {
    private readonly bar: GameObjects.Container;
    private readonly title: GameObjects.Text;
    private readonly left: GameObjects.Text;
    private readonly fill: GameObjects.Rectangle;
    private total: Ms = 1;

    constructor(scene: Scene) {
        this.title = label(scene, AREA_X, BAR_Y - TEXT_ABOVE, '', FONT.title, {
            head: true,
            origin: ORIGIN.leftMiddle
        });
        this.left = label(scene, AREA_X + AREA_W, BAR_Y - TEXT_ABOVE, '', FONT.left, {
            origin: ORIGIN.rightMiddle,
            color: hex(MUTED)
        });
        this.fill = scene.add.rectangle(AREA_X, BAR_Y, AREA_W, BAR_H, INK).setOrigin(0);
        this.bar = scene.add
            .container(0, 0, [
                this.title,
                this.left,
                scene.add.rectangle(AREA_X, BAR_Y, AREA_W, BAR_H, TRACK).setOrigin(0),
                this.fill
            ])
            .setVisible(false);
    }

    /** Yeni görünüm çubuğu baştan kurar. */
    start({ label: title, total }: BreakSpec) {
        this.title.setText(up(title));
        this.total = total;
    }

    /** Her karede çağrılır. endsAt: çubuğun bittiği an (epoch ms); null ise çubuk gizlenir. */
    draw(endsAt: Ms | null) {
        this.bar.setVisible(endsAt !== null);
        if (endsAt === null) return;
        const left = Math.max(0, endsAt - Date.now());
        this.fill.setSize(AREA_W * Math.min(1, left / this.total), BAR_H);
        this.left.setText(up(`${Math.ceil(left / MS_PER_SECOND)} sn`));
    }
}
