/**
 * Kısa, rastgele bir kimlik: Oda ve Maç kayıtları ve anonim cihaz kimliği için. '-' içermez.
 * crypto.randomUUID her yerde yok (yalnızca https).
 */
export function randomId(): string {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
