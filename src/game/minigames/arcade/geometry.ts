// Arcade Mini Oyunlarının (Tuğla Kırma, Uzay Nişancısı, Kanat Çırp, Engelli Koşu, Yukarı Zıpla,
// Karşıya Geç) ortak geometrisi. Saf: Phaser'sız, sahne koordinatlarıyla (piksel) çalışır.

import { WIDTH } from '../../screen.ts';

const FIELD_INSET = 62;
/** Oyun alanının kenarları; üstünde süre, ilerleme ve başlık durur. */
export const FIELD = { left: FIELD_INSET, right: WIDTH - FIELD_INSET, top: 150 } as const;

/** Merkezi ve yarı boyutlarıyla eksene hizalı bir kutu. Daire, yarıçapı iki yarı boyut olan kutu sayılır. */
export type Box = { x: number; y: number; halfW: number; halfH: number };

/** İki kutu üst üste biniyor mu? Kenarların yalnızca değmesi çarpma sayılmaz. */
export function overlaps(a: Box, b: Box): boolean {
    return Math.abs(a.x - b.x) < a.halfW + b.halfW && Math.abs(a.y - b.y) < a.halfH + b.halfH;
}

/** value'yu [min, max] aralığına sıkıştırır; min <= max olmalı. */
export function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

/**
 * Kayan parkurda engel oyuncunun tamamen gerisinde (solunda) kaldı mı? Kenarlar değerken henüz geçilmemiştir.
 * İkisi de ekran konumuyla verilir.
 */
export function passedObstacle(obstacle: Box, player: Box): boolean {
    return obstacle.x + obstacle.halfW < player.x - player.halfW;
}

/**
 * Engele çarpınca parkurun geri sarıldığı kaydırma: engelin merkezi oyuncunun retryDistance kadar önüne (sağına)
 * gelir.
 * @param obstacleX engelin parkurdaki konumu (kaydırma çıkarılmamış)
 * @param playerX oyuncunun ekrandaki sabit konumu
 */
export function retryScroll(obstacleX: number, playerX: number, retryDistance: number): number {
    return obstacleX - playerX - retryDistance;
}
