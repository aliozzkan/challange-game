// Tepki (GLOSSARY): Oyuncunun Odadaki herkese gönderdiği, hazır listeden seçilen kısa duygu işareti.
// Bu dosyada yalnızca kurallar ve ikon verisi var (Phaser ve ağ yok); Oda Sahibi gelen Tepkiyi bunlarla süzer (ADR 0001).
// Tepkiler sessizdir ve ölçüm kayıtlarına yazılmaz (.scratch/arayuz/spec.md).

import { isIndexOf, type PixelArt } from './avatars.ts';
import type { Ms, PlayerId, ReactionIndex } from './domain.ts';
import { isRunning } from './legs.ts';
import type { MatchSnapshot } from './MatchState.ts';

export const REACTION_PALETTE: Record<string, string> = {
    r: '#ff4d2e',
    y: '#ffd23f',
    k: '#3a2200',
    w: '#ffffff',
    b: '#4ec3ff'
};

/** 8×8 piksel ikonlar; sırası klavyedeki 1–6 tuşlarıdır. */
export const REACTIONS: PixelArt[] = [
    {
        name: 'Ateş',
        palette: REACTION_PALETTE,
        rows: ['...r....', '..rr..r.', '..rrr.rr', '.rryrrrr', '.ryyyrr.', 'rryyyyrr', 'ryyyyyyr', '.rryyrr.']
    },
    {
        name: 'Sevgi',
        palette: REACTION_PALETTE,
        rows: ['.rr..rr.', 'rrrrrrrr', 'rwrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...', '........']
    },
    {
        name: 'Süper',
        palette: REACTION_PALETTE,
        rows: ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '.yyyyyy.', '.yy..yy.', 'y......y']
    },
    {
        name: 'Haha',
        palette: REACTION_PALETTE,
        rows: ['..yyyy..', '.yyyyyy.', 'ykkyykky', 'yyyyyyyy', 'ykkkkkky', 'ykrrrrky', '.ykkkky.', '..yyyy..']
    },
    {
        name: 'Şok',
        palette: REACTION_PALETTE,
        rows: ['..yyyy..', '.yyyyyy.', 'ykyyyyky', 'ykyyyyky', 'yyyyyyyy', 'yyykkyyy', '.yykkyy.', '..yyyy..']
    },
    {
        name: 'Eyvah',
        palette: REACTION_PALETTE,
        rows: ['...b....', '..bb....', '..bbb...', '.bbwbb..', '.bwbbb..', '.bbbbb..', '..bbb...', '........']
    }
];

export const isReaction = (value: unknown): value is ReactionIndex => isIndexOf(REACTIONS, value);

/** Yarış sırasında o an Mini Oyun oynayan Oyuncu Tepki gönderemez: Tepki, bekleyenlerin ve İzleyicilerin işidir. */
export function canReact(match: MatchSnapshot | null, playerId: PlayerId): boolean {
    return !isRunning(match, playerId);
}

export const REACTION_EVERY_MS: Ms = 1500;

/** Oyuncu başına en fazla 1 Tepki / REACTION_EVERY_MS. Oda Sahibi sınırı aşan Tepkiyi yaymaz. */
export class ReactionGate {
    private last = new Map<PlayerId, Ms>();

    allow(playerId: PlayerId, now: Ms): boolean {
        const previous = this.last.get(playerId);
        if (previous !== undefined && now - previous < REACTION_EVERY_MS) return false;
        this.last.set(playerId, now);
        return true;
    }
}
