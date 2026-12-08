// Bütün ekranlar aynı geçişi kullanır: sahne değişirken kısa bir karartma (çıkarken kararır, girerken açılır);
// aynı ekranda aşama değişirken değişen içerik yandan kayarak gelir, sabit parçalar (Skor Tablosu) yerinde kalır.
// Yarış başlarken (Maç ekranında ve Mini Oyunda) BAŞLA! yanıp söner.

import { Display, GameObjects, Scene } from 'phaser';
import { GOOD, hex, INK } from './palette.ts';
import { label } from './widgets.ts';

export const FADE_MS = 200;
const FADE = Display.Color.IntegerToRGB(INK);
const SLIDE_MS = 300;
const SLIDE_FROM_X = 40;
const GO_FADE_MS = 350;
const leaving = new WeakSet<Scene>();

/** Sahne açılırken create() içinde çağrılır. */
export function enterScene(scene: Scene) {
    leaving.delete(scene);
    scene.cameras.main.fadeIn(FADE_MS, FADE.r, FADE.g, FADE.b);
}

/**
 * Sahneden kararak çıkar. Çıkış başladıysa sonraki çağrılar yok sayılır.
 * @param before yeni sahne açılmadan hemen önce çalışır.
 */
export function leaveScene(scene: Scene, key: string, data: object = {}, before?: () => void) {
    if (leaving.has(scene)) return;
    leaving.add(scene);
    scene.cameras.main.fadeOut(FADE_MS, FADE.r, FADE.g, FADE.b);
    scene.time.delayedCall(FADE_MS, () => {
        before?.();
        scene.scene.start(key, data);
    });
}

export const isLeaving = (scene: Scene) => leaving.has(scene);

export function slideIn(scene: Scene, target: GameObjects.Container) {
    scene.tweens.killTweensOf(target);
    scene.tweens.add({
        targets: target,
        x: { from: SLIDE_FROM_X, to: 0 },
        alpha: { from: 0, to: 1 },
        duration: SLIDE_MS,
        ease: 'Quad.easeOut'
    });
}

/** BAŞLA! yazısının yeri (ortası), boyu ve derinliği; holdMs: sönmeye başlamadan önce ekranda kaldığı süre. */
export type GoFlash = { x: number; y: number; size: number; depth: number; holdMs: number };

/** BAŞLA! belirir, holdMs sonra söner ve silinir. Yazıyı döner (ayrıca canlandırmak için). */
export function flashGo(scene: Scene, { x, y, size, depth, holdMs }: GoFlash): GameObjects.Text {
    const go = label(scene, x, y, 'BAŞLA!', size, { head: true, shadow: true, color: hex(GOOD) }).setDepth(depth);
    scene.tweens.add({ targets: go, alpha: 0, delay: holdMs, duration: GO_FADE_MS, onComplete: () => go.destroy() });
    return go;
}

/** Nesnelerin (Container'ların içindekiler dahil) süren animasyonlarını durdurur. */
export function killTweens(scene: Scene, objects: GameObjects.GameObject[]) {
    objects.forEach(obj => {
        scene.tweens.killTweensOf(obj);
        if (obj instanceof GameObjects.Container) killTweens(scene, obj.list);
    });
}
