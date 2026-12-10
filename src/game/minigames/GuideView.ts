// Kılavuzun çizimi (GLOSSARY: Kılavuz): kontrol simgeleri ve amaç. Veri guides.ts'te.

import { GameObjects, Scene } from 'phaser';
import { ALERT, hex, INK, PANEL } from '../ui/palette.ts';
import { drawBox, label, ORIGIN } from '../ui/widgets.ts';
import type { Control, Guide } from './guides.ts';

/** keyH: tuş simgesinin yüksekliği; bütün simge ölçüleri buna oranla. */
export type GuideStyle = { keyH: number; goalSize: number; goalColor: string };
/** Kartlarda (krem zemin). */
export const GUIDE_ON_CARD: GuideStyle = { keyH: 46, goalSize: 34, goalColor: hex(INK) };
/** Oyun sırasında köşede (koyu zemin). */
export const GUIDE_ON_GAME: GuideStyle = { keyH: 34, goalSize: 28, goalColor: hex(PANEL) };
/** Tur Açılışının açık bandında. */
export const GUIDE_ON_BAND: GuideStyle = { ...GUIDE_ON_GAME, goalColor: hex(INK) };

// Tuş yüksekliğine oranla.
const ARROW_KEY_W = 1;
const SPACE_KEY_W = 3.2;
const MOUSE_W = 0.7;
const GAP = 0.3;
const KEY_TEXT = 0.55;
const KEY_LINE = 0.08;
const KEY_SHADOW = 0.1;
const MOUSE_BUTTONS_H = 0.42;

const MIN_LINE_PX = 2;

/** Tek satırlık Kılavuz: solda amaç, sağında simgeler. Kabın (0, 0) noktası satırın sol ortası. */
export function guideLine(scene: Scene, guide: Guide, style: GuideStyle): GameObjects.Container {
    const goal = label(scene, 0, 0, guide.goal, style.goalSize, {
        head: true,
        color: style.goalColor,
        origin: ORIGIN.leftMiddle
    });
    const icons = new ControlIcons(scene, style.keyH);
    const iconsLeft = goal.width + style.keyH * GAP;
    return scene.add
        .container(0, 0, [goal, ...icons.draw(guide.controls, iconsLeft)])
        .setSize(iconsLeft + icons.width(guide.controls), style.keyH);
}

type ControlShape = { width: number; draw: (x: number) => GameObjects.GameObject[] };

// Simgeler, dikey ortaları y = 0 olacak biçimde soldan sağa dizilir.
class ControlIcons {
    private readonly gap: number;
    private readonly line: number;
    private readonly shapes: Record<Control, ControlShape>;

    constructor(
        private readonly scene: Scene,
        private readonly keyH: number
    ) {
        this.gap = keyH * GAP;
        this.line = Math.max(MIN_LINE_PX, Math.round(keyH * KEY_LINE));
        const arrowW = keyH * ARROW_KEY_W;
        const spaceW = keyH * SPACE_KEY_W;
        this.shapes = {
            leftRight: {
                width: 2 * arrowW + this.gap,
                draw: x => [...this.keyCap(x, arrowW, '←'), ...this.keyCap(x + arrowW + this.gap, arrowW, '→')]
            },
            space: { width: spaceW, draw: x => this.keyCap(x, spaceW, 'BOŞLUK') },
            click: { width: keyH * MOUSE_W, draw: x => [this.mouse(x)] }
        };
    }

    width(controls: readonly Control[]): number {
        const gaps = (controls.length - 1) * this.gap;
        return controls.reduce((sum, control) => sum + this.shapes[control].width, gaps);
    }

    draw(controls: readonly Control[], left: number): GameObjects.GameObject[] {
        let x = left;
        return controls.flatMap(control => {
            const shape = this.shapes[control];
            const objects = shape.draw(x);
            x += shape.width + this.gap;
            return objects;
        });
    }

    private keyCap(x: number, w: number, text: string): GameObjects.GameObject[] {
        const { scene, keyH } = this;
        const cap = drawBox(scene.add.graphics(), x, -keyH / 2, w, keyH, {
            line: this.line,
            shadow: Math.round(keyH * KEY_SHADOW)
        });
        const isWord = text.length > 1; // ok işaretleri başlık fontunda yok
        return [cap, label(scene, x + w / 2, 0, text, Math.round(keyH * KEY_TEXT), { head: isWord })];
    }

    // Sol düğmesi boyalı fare: "tıkla".
    private mouse(x: number): GameObjects.Graphics {
        const { keyH, line } = this;
        const w = keyH * MOUSE_W;
        const top = -keyH / 2;
        const radius = w / 2;
        const buttonsH = keyH * MOUSE_BUTTONS_H;
        const leftButton = { tl: radius - line, tr: 0, bl: 0, br: 0 };
        return this.scene.add
            .graphics()
            .fillStyle(INK)
            .fillRoundedRect(x, top, w, keyH, radius)
            .fillStyle(PANEL)
            .fillRoundedRect(x + line, top + line, w - 2 * line, keyH - 2 * line, radius - line)
            .fillStyle(ALERT)
            .fillRoundedRect(x + line, top + line, w / 2 - line, buttonsH - line, leftButton)
            .fillStyle(INK)
            .fillRect(x + w / 2 - line / 2, top, line, buttonsH)
            .fillRect(x, top + buttonsH - line / 2, w, line);
    }
}
