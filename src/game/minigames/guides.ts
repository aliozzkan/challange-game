// Mini Oyunların Kılavuzları (GLOSSARY: Kılavuz). Phaser'sız, testler de okur.

/** Kılavuzda simgesi çizilen kontrol. */
export type Control = 'leftRight' | 'space' | 'click';

export type Guide = { controls: readonly Control[]; goal: string };

export const GOAL_MAX_WORDS = 3;

/**
 * Sahne anahtarına göre Kılavuzlar. Kılavuzu henüz yazılmamış Mini Oyunda kural cümlesi (`games.ts` `help`)
 * gösterilir; Kılavuzu yazılınca o Mini Oyunun cümlesi silinir.
 */
export const GUIDES: Readonly<Record<string, Guide>> = {
    ShooterPrototype: { controls: ['leftRight', 'space'], goal: 'Hepsini vur' },
    Lumberjack: { controls: ['leftRight'], goal: 'Ağacı kes' },
    Pipes: { controls: ['click'], goal: 'Boruları bağla' },
    BreakoutPrototype: { controls: ['leftRight'], goal: 'Tuğlaları kır' },
    JumperPrototype: { controls: ['leftRight'], goal: 'Yeşile çık' }
};

export const guideOf = (key: string | undefined): Guide | null => (key === undefined ? null : (GUIDES[key] ?? null));

export const wordCount = (text: string) => text.trim().split(/\s+/).length;
