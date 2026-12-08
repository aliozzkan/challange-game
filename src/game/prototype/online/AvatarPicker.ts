// PROTOTİP: Giriş ekranı ve Lobideki Avatar seçici: ortada Avatar, iki yanında oklar.

import { GameObjects, Scene } from 'phaser';
import type { AvatarIndex } from './domain.ts';
import { avatar, button } from '../../ui/widgets.ts';

/**
 * Seçicinin yeri ve ölçüleri. x, y: Avatarın ortası; size: Avatarın kenarı; reach: okların ortasının Avatarın
 * ortasına uzaklığı; button: okların kenarı; text: ok yazısının boyu.
 */
export type AvatarPickerLayout = { x: number; y: number; size: number; reach: number; button: number; text: number };

/**
 * Oklar onStep'i -1 (önceki) ya da 1 (sonraki) ile çağırır; seçici Avatarı kendisi değiştirmez, çağıran show ile
 * verir (Lobide Oda Sahibinin yaydığı Avatar). Oklar kalıcıdır: tıklanan düğme kendi tıklama olayında silinmez.
 */
export class AvatarPicker {
    private face: GameObjects.Container | null = null;

    constructor(
        private readonly scene: Scene,
        private readonly layout: AvatarPickerLayout,
        onStep: (step: number) => void
    ) {
        const { x, y, reach, button: side, text } = layout;
        button(scene, x - reach, y, side, side, '<', () => onStep(-1), { size: text });
        button(scene, x + reach, y, side, side, '>', () => onStep(1), { size: text });
    }

    /** @param frame Avatarın çerçeve rengi (Takımın rengi); verilmezse nötr. */
    show(index: AvatarIndex, frame?: number) {
        const { x, y, size } = this.layout;
        this.face?.destroy();
        this.face = avatar(this.scene, x, y, index, size, frame);
    }
}
