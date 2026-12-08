// PROTOTİP: Ölçüm ve Geri Bildirim kayıtlarını Worker'a yollar (ADR 0002, worker/README.md).
//
// Yalnızca Worker adresi tanımlıysa gerçekten gönderir: yayında .env.production'dan gelir. Geliştirmede
// (npm run dev) adres yoktur ve kayıtlar yalnızca tarayıcı konsoluna yazılır; yerel Worker'la denemek için
// .env.development.local'a VITE_OLCUM_URL yazılır (worker/README.md).
// Geliştirmede her kayıt sözleşmeden (src/shared/measure.ts) geçirilir ve sorunu konsola uyarı olarak yazılır.
// Gönderim Oyunu asla bozmaz: hata olursa kayıt düşer, yalnızca geliştirmede konsola yazılır.

import { MAX_BATCH, parseRecord, type MeasureRecord } from '../../../shared/measure.ts';
import { randomId } from './MatchState.ts';

const ENDPOINT = import.meta.env.VITE_OLCUM_URL;
const ENABLED = !!ENDPOINT;
// Worker bütün kayıtları yazınca gövdesiz 204 döner; başka her cevap bir sorunu anlatır.
const ALL_SAVED = 204;

export const VERSION = __APP_VERSION__;

const DEVICE_KEY = 'challange-race-cihaz';
let device: string | null = null;
/**
 * Anonim cihaz kimliği: ilk açılışta rastgele üretilir ve tarayıcıda saklanır. İsim ya da iletişim bilgisi değildir.
 * Tarayıcı saklamaya izin vermiyorsa (gizli pencere vb.) bu oturum için yeni bir kimlik kullanılır.
 */
export function deviceId(): string {
    if (device) return device;
    try {
        device = localStorage.getItem(DEVICE_KEY);
        if (!device) localStorage.setItem(DEVICE_KEY, (device = randomId()));
    } catch {
        device = randomId();
    }
    return device;
}

/** Kayıtları arka planda yollar, sonucunu beklemez. */
export function send(records: MeasureRecord[]) {
    packets(records).forEach(body => void post(body).catch(warnUnsent));
}

/**
 * Sekme kapanırken (pagehide) kayıtları yollar: fetch yarıda kalabilir, sendBeacon tarayıcı kapansa da isteği
 * tamamlar. Tarayıcı sendBeacon'ı desteklemiyor ya da isteği kabul etmiyorsa send gibi fetch ile dener.
 */
export function sendOnClose(records: MeasureRecord[]) {
    packets(records).forEach(body => {
        if (!navigator.sendBeacon?.(ENDPOINT!, new Blob([body], { type: 'text/plain' })))
            void post(body).catch(warnUnsent);
    });
}

// Worker'a gidecek paket gövdeleri (en çok MAX_BATCH kayıt). Geliştirmede kayıtları sözleşmeden geçirir; Worker
// adresi yoksa kayıtları konsola yazar ve paket dönmez.
function packets(records: MeasureRecord[]): string[] {
    if (records.length === 0) return [];
    warnInvalid(records);
    if (!ENABLED) {
        console.debug('[ölçüm]', ...records);
        return [];
    }
    const bodies: string[] = [];
    for (let i = 0; i < records.length; i += MAX_BATCH) bodies.push(JSON.stringify(records.slice(i, i + MAX_BATCH)));
    return bodies;
}

/** Kayıtları yollar ve Worker'ın kabul edip etmediğini söyler (Geri Bildirim ekranı "gönderildi" diyebilsin diye). */
export async function sendNow(records: MeasureRecord[]): Promise<boolean> {
    warnInvalid(records);
    if (!ENABLED) {
        console.debug('[ölçüm]', ...records);
        return true;
    }
    try {
        return (await post(JSON.stringify(records))).ok;
    } catch (error) {
        warnUnsent(error);
        return false;
    }
}

// text/plain: tarayıcı ön kontrol (CORS preflight) isteği yapmasın.
async function post(body: string): Promise<Response> {
    const response = await fetch(ENDPOINT!, {
        method: 'POST',
        body,
        keepalive: true,
        headers: { 'Content-Type': 'text/plain' }
    });
    if (import.meta.env.DEV && response.status !== ALL_SAVED) {
        console.warn('[ölçüm] Worker kayıtların hepsini yazmadı:', response.status, await response.clone().text());
    }
    return response;
}

function warnInvalid(records: MeasureRecord[]) {
    if (!import.meta.env.DEV) return;
    records.forEach(record => {
        const parsed = parseRecord(record);
        if ('problem' in parsed) console.warn('[ölçüm] kayıt sözleşmeye uymuyor:', parsed.problem, record);
    });
}

function warnUnsent(error: unknown) {
    if (import.meta.env.DEV) console.warn('[ölçüm] gönderilemedi:', error);
}
