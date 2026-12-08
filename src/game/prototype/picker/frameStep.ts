export const MS_PER_SECOND = 1000;

/** Bir güncellemede oyunun ilerleyebileceği en uzun süre: sekme arka plandan dönünce dev bir sıçrama olmasın. */
export const MAX_FRAME_MS = 50;

/**
 * İki oyun güncellemesi arasında geçen süre (ms), MAX_FRAME_MS ile sınırlı.
 * Phaser'ın loop.rawDelta'sı kullanılmaz: kare sınırı varken (main.ts, fps.limit) oyun her ekran karesinde değil
 * birkaç karede bir güncellenir, rawDelta ise son ekran karesinin aralığıdır. 120 Hz ekranda gerçek adımın yarısı
 * kalır ve oyun yarı hızda oynar. loop.delta da kullanılmaz: Phaser onu yumuşatır, kare hızı düşünce oyun ağır
 * çekime girer.
 */
export function frameStepMs(now: number, previous: number) {
    return Math.min(Math.max(0, now - previous), MAX_FRAME_MS);
}
