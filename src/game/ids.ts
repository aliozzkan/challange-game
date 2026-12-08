/**
 * Kısa, rastgele bir kimlik: Oda ve Maç kayıtları ve anonim cihaz kimliği için. '-' içermez.
 * crypto.randomUUID her yerde yok (yalnızca https).
 */
// 36 tabanı rakam ve küçük harfle yazar; '-' yalnızca eksi sayıda çıkar.
const BASE36 = 36;
const RANDOM_CHARS = 8;

export function randomId(): string {
    return (
        Date.now().toString(BASE36) +
        Math.random()
            .toString(BASE36)
            .slice(2, 2 + RANDOM_CHARS)
    );
}
