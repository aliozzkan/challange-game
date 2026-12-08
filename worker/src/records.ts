// İstek gövdesini kayıtlara ayırır. Kayıt biçimi ve denetimi sözleşmededir (src/shared/measure.ts).
// D1'e ve isteğe dokunmaz; testler yükleyebilsin diye index.ts'ten ayrı.
//
// Karar (issue 08): geçersiz kayıt paketin tamamını değil yalnızca kendisini reddettirir. Paket bir Odanın birbirinden
// bağımsız olaylarını taşır; biri bozuk diye ötekileri atmak veri kaybıdır ve istemci aynı paketi yeniden yollasa da
// sonuç değişmez. Reddedilenler cevapta ve Worker logunda görünür.

import { MAX_BATCH, parseRecord, type MeasureRecord } from '../../src/shared/measure.ts';

/** index: kaydın paketteki sırası (0'dan). */
export type Rejection = { index: number; problem: string };
export type Batch = { records: MeasureRecord[]; rejected: Rejection[] };

/**
 * Gövdeyi (tek kayıt ya da kayıt dizisi) geçerli kayıtlara ve reddedilenlere ayırır. Paket boşsa ya da MAX_BATCH'ten
 * büyükse paketin tamamı reddedilir.
 */
export function readBatch (body: unknown): Batch | { problem: string } {
    const values = Array.isArray(body) ? body : [body];
    if (values.length === 0 || values.length > MAX_BATCH) return { problem: `1–${MAX_BATCH} kayıt gönderilmeli` };
    const batch: Batch = { records: [], rejected: [] };
    values.forEach((value, index) => {
        const parsed = parseRecord(value);
        if ('record' in parsed) batch.records.push(parsed.record);
        else batch.rejected.push({ index, problem: parsed.problem });
    });
    return batch;
}
