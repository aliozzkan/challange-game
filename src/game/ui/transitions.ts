// Bütün ekranlar aynı geçişi kullanır: sahne değişirken kısa bir karartma (çıkarken kararır, girerken açılır);
// aynı ekranda aşama değişirken değişen içerik yandan kayarak gelir, sabit parçalar (Skor Tablosu) yerinde kalır.

import { GameObjects, Scene } from 'phaser';

export const FADE_MS = 200;
const leaving = new WeakSet<Scene>();

/** Sahne açılırken create() içinde çağrılır. */
export function enterScene(scene: Scene) {
    leaving.delete(scene);
    scene.cameras.main.fadeIn(FADE_MS, 27, 27, 27);
}

/**
 * Sahneden kararak çıkar. Çıkış başladıysa sonraki çağrılar yok sayılır.
 * @param before yeni sahne açılmadan hemen önce çalışır.
 */
export function leaveScene(scene: Scene, key: string, data: object = {}, before?: () => void) {
    if (leaving.has(scene)) return;
    leaving.add(scene);
    scene.cameras.main.fadeOut(FADE_MS, 27, 27, 27);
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
        x: { from: 40, to: 0 },
        alpha: { from: 0, to: 1 },
        duration: FADE_MS + 100,
        ease: 'Quad.easeOut'
    });
}

/** Nesnelerin (Container'ların içindekiler dahil) süren animasyonlarını durdurur. */
export function killTweens(scene: Scene, objects: GameObjects.GameObject[]) {
    objects.forEach(obj => {
        scene.tweens.killTweensOf(obj);
        if (obj instanceof GameObjects.Container) killTweens(scene, obj.list);
    });
}
