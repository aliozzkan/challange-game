// PROTOTİP: Geri Bildirim kayıtları (Feedback.ts). Ekran ve tarayıcı bilgisi dışarıdan verilir; testler
// kayıtları sözleşmeye (src/shared/measure.ts) karşı denetleyebilsin diye DOM'suz.

import type { FeedbackKind, Rating, RecordOf } from '../../../shared/measure.ts';

/** Geri Bildirimin verildiği Oda ve Maç (varsa) */
export type FeedbackPlace = { room?: string; match?: string };
/** Her Geri Bildirimle otomatik giden bağlam: anonim cihaz kimliği, tarayıcı bilgisi, ekran boyutu ve sürüm. */
export type FeedbackSender = { player: string; userAgent: string; screen: string; version: string };
/** Oyuncunun verdiği Geri Bildirim; puan yalnızca Maç sonunda verilir. */
export type FeedbackAnswer = { kind: FeedbackKind; rating?: Rating; text?: string };

export function feedbackRecord(
    sender: FeedbackSender,
    place: FeedbackPlace,
    answer: FeedbackAnswer
): RecordOf<'feedback'> {
    return { type: 'feedback', ...answer, ...sender, room: place.room || undefined, match: place.match || undefined };
}
