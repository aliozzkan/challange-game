// Oda Sahibi ile Oyuncular arasında ağdan giden mesajlar ve gelen mesajın doğrulanması.
// Ağ kodu yok (ADR 0001); Room.ts gelen her veriyi önce buradan geçirir.

import { isMeasureId } from '../../shared/measure.ts';
import type { Ms, PlayerId, ReactionIndex } from './domain.ts';
import type { RoomSnapshot } from './RoomState.ts';

/**
 * Oyuncudan Oda Sahibine giden mesajlar.
 * join: device Oyuncunun anonim cihaz kimliği, bot geliştirme botu mu (ölçüm için), avatar seçtiği Avatar.
 * legDone: legMs Oyuncunun ölçtüğü Etap Süresi. avatar: Lobide Avatar değiştirme. react: Tepki gönderme.
 */
export type ToOwner =
    | { type: 'join'; name: string; avatar?: number; device?: string; bot?: boolean }
    | { type: 'legDone'; legMs?: Ms }
    | { type: 'progress'; value: number }
    | { type: 'avatar'; value: number }
    | { type: 'react'; reaction: number }
    | { type: 'ping' };

/**
 * Oda Sahibinden Oyunculara giden mesajlar. reaction: Oda Sahibinin süzüp yaydığı Tepki. state: phaseMsLeft süren
 * Tur Açılışının ya da Tur Sonunun bitmesine Oda Sahibinin saatiyle kalan süre (başka aşamada null); Odanın durumuna
 * değil mesaja ait, çünkü gönderildiği ana görelidir: alan onu geldiği anda kendi saatine çevirir. matchMsLeft Maç
 * Süresine kalan süre için aynı şeydir (Maç Süresi kapalıysa ya da Maç yoksa null).
 */
export type ToPlayer =
    | { type: 'state'; room: RoomSnapshot; phaseMsLeft: Ms | null; matchMsLeft: Ms | null }
    | { type: 'reaction'; from: PlayerId; reaction: ReactionIndex }
    | { type: 'rejected' }
    | { type: 'ping' };

/** Oda Sahibine gelen veriyi doğrular; mesaj değilse ya da türü bilinmiyorsa null döner. */
export function parseToOwner(raw: unknown): ToOwner | null {
    if (!isRecord(raw)) return null;
    switch (raw.type) {
        case 'ping':
            return { type: 'ping' };
        case 'join':
            return {
                type: 'join',
                name: typeof raw.name === 'string' ? raw.name : '',
                avatar: typeof raw.avatar === 'number' ? raw.avatar : undefined,
                device: isMeasureId(raw.device) ? raw.device : undefined,
                bot: raw.bot === true
            };
        case 'legDone':
            return { type: 'legDone', legMs: typeof raw.legMs === 'number' ? raw.legMs : undefined };
        case 'progress':
        case 'avatar':
            return typeof raw.value === 'number' ? { type: raw.type, value: raw.value } : null;
        case 'react':
            return typeof raw.reaction === 'number' ? { type: 'react', reaction: raw.reaction } : null;
        default:
            return null;
    }
}

/** Oyuncuya gelen veriyi doğrular; mesaj değilse ya da türü bilinmiyorsa null döner. */
export function parseToPlayer(raw: unknown): ToPlayer | null {
    if (!isRecord(raw)) return null;
    switch (raw.type) {
        case 'ping':
        case 'rejected':
            return { type: raw.type };
        case 'state':
            // Odanın durumunu Oda Sahibinin kendi RoomState'i üretir; içi alan alan doğrulanmaz.
            if (!isRecord(raw.room)) return null;
            return {
                type: 'state',
                room: raw.room as RoomSnapshot,
                phaseMsLeft: typeof raw.phaseMsLeft === 'number' ? raw.phaseMsLeft : null,
                matchMsLeft: typeof raw.matchMsLeft === 'number' ? raw.matchMsLeft : null
            };
        case 'reaction':
            if (typeof raw.from !== 'string' || typeof raw.reaction !== 'number') return null;
            return { type: 'reaction', from: raw.from, reaction: raw.reaction };
        default:
            return null;
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}
