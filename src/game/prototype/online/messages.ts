// PROTOTİP: Oda Sahibi ile Oyuncular arasında ağdan giden mesajlar ve gelen mesajın doğrulanması.
// Ağ kodu yok (ADR 0001); Room.ts gelen her veriyi önce buradan geçirir.

import type { RoomSnapshot } from './RoomState.ts';

// Cihaz kimliği ölçüm kayıtlarına yazılır; ağdan geldiği için biçimi sınırlı.
const DEVICE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Oyuncudan Oda Sahibine giden mesajlar.
 * join: device Oyuncunun anonim cihaz kimliği, bot geliştirme botu mu (ölçüm için), avatar seçtiği Avatar.
 * legDone: legMs Oyuncunun ölçtüğü Etap Süresi. avatar: Lobide Avatar değiştirme. react: Tepki gönderme.
 */
export type ToOwner = { type: 'join'; name: string; avatar?: number; device?: string; bot?: boolean }
    | { type: 'legDone'; legMs?: number }
    | { type: 'progress'; value: number }
    | { type: 'avatar'; value: number }
    | { type: 'react'; reaction: number }
    | { type: 'ping' };

/** Oda Sahibinden Oyunculara giden mesajlar. reaction: Oda Sahibinin süzüp yaydığı Tepki. */
export type ToPlayer = { type: 'state'; room: RoomSnapshot }
    | { type: 'reaction'; from: string; reaction: number }
    | { type: 'rejected' }
    | { type: 'ping' };

/** Oda Sahibine gelen veriyi doğrular; mesaj değilse ya da türü bilinmiyorsa null döner. */
export function parseToOwner (raw: unknown): ToOwner | null {
    if (!isRecord(raw)) return null;
    switch (raw.type) {
        case 'ping':
            return { type: 'ping' };
        case 'join':
            return {
                type: 'join',
                name: typeof raw.name === 'string' ? raw.name : '',
                avatar: typeof raw.avatar === 'number' ? raw.avatar : undefined,
                device: typeof raw.device === 'string' && DEVICE_ID.test(raw.device) ? raw.device : undefined,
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
export function parseToPlayer (raw: unknown): ToPlayer | null {
    if (!isRecord(raw)) return null;
    switch (raw.type) {
        case 'ping':
        case 'rejected':
            return { type: raw.type };
        case 'state':
            // Odanın durumunu Oda Sahibinin kendi RoomState'i üretir; içi alan alan doğrulanmaz.
            return isRecord(raw.room) ? { type: 'state', room: raw.room as RoomSnapshot } : null;
        case 'reaction':
            if (typeof raw.from !== 'string' || typeof raw.reaction !== 'number') return null;
            return { type: 'reaction', from: raw.from, reaction: raw.reaction };
        default:
            return null;
    }
}

function isRecord (value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}
