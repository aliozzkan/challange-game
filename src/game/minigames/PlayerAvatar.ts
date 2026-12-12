// Kılığı olmayan Mini Oyunlarda Oyuncunun Avatarı (GLOSSARY: Avatar, Kılık): Kalanın yanında durur, doğruda zıplar,
// yanlışta sarsılır.

import { GameObjects, Scene, type Types } from 'phaser';
import type { AvatarIndex } from '../online/domain.ts';
import { avatar } from '../ui/widgets.ts';

const SIZE = 56;
const JUMP = { height: 14, ms: 140 } as const;
const SHAKE = { dx: 6, ms: 50, repeat: 2 } as const;

export class PlayerAvatar {
    private readonly view: GameObjects.Container;

    constructor(
        private readonly scene: Scene,
        private readonly home: { x: number; y: number },
        index: AvatarIndex
    ) {
        this.view = avatar(scene, home.x, home.y, index, SIZE);
    }

    jump() {
        this.playFromHome({ y: this.home.y - JUMP.height, duration: JUMP.ms, ease: 'Quad.easeOut' });
    }

    shake() {
        this.playFromHome({ x: this.home.x + SHAKE.dx, duration: SHAKE.ms, repeat: SHAKE.repeat });
    }

    private playFromHome(tween: Omit<Types.Tweens.TweenBuilderConfig, 'targets'>) {
        this.scene.tweens.killTweensOf(this.view);
        this.view.setPosition(this.home.x, this.home.y);
        this.scene.tweens.add({ targets: this.view, yoyo: true, ...tween });
    }
}
