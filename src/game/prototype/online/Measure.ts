// PROTOTİP: Ölçüm ve Geri Bildirim kayıtlarını Worker'a yollar (ADR 0002, worker/README.md).
//
// Yalnızca yayın derlemesinde ve Worker adresi tanımlıysa (.env.production) gerçekten gönderir.
// Geliştirmede (npm run dev) hiçbir şey gitmez; kayıtlar yalnızca tarayıcı konsoluna yazılır.
// Gönderim Oyunu asla bozmaz: hata olursa kayıt sessizce düşer.

import { randomId } from './MatchState';
import type { MeasureRecord } from './Recorder';

const ENDPOINT = import.meta.env.VITE_OLCUM_URL;
const ENABLED = import.meta.env.PROD && !!ENDPOINT;
const MAX_BATCH = 50;   // Worker'ın bir istekte kabul ettiği en fazla kayıt

export const VERSION = __APP_VERSION__;

const DEVICE_KEY = 'challange-race-cihaz';
let device: string | null = null;
/**
 * Anonim cihaz kimliği: ilk açılışta rastgele üretilir ve tarayıcıda saklanır. İsim ya da iletişim bilgisi değildir.
 * Tarayıcı saklamaya izin vermiyorsa (gizli pencere vb.) bu oturum için yeni bir kimlik kullanılır.
 */
export function deviceId (): string {
    if (device) return device;
    try {
        device = localStorage.getItem(DEVICE_KEY);
        if (!device) localStorage.setItem(DEVICE_KEY, device = randomId());
    } catch {
        device = randomId();
    }
    return device;
}

/** Kayıtları arka planda yollar, sonucunu beklemez. */
export function send (records: MeasureRecord[], { closing = false } = {}) {
    if (records.length === 0) return;
    if (!ENABLED) return void console.debug('[ölçüm]', ...records);
    for (let i = 0; i < records.length; i += MAX_BATCH) {
        const body = JSON.stringify(records.slice(i, i + MAX_BATCH));
        // Sekme kapanırken fetch yarıda kalabilir; sendBeacon tarayıcı kapansa da isteği tamamlar.
        if (closing && navigator.sendBeacon?.(ENDPOINT!, new Blob([body], { type: 'text/plain' }))) continue;
        // text/plain: tarayıcı ön kontrol (CORS preflight) isteği yapmasın.
        fetch(ENDPOINT!, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
    }
}

/** Kayıtları yollar ve Worker'ın kabul edip etmediğini söyler (Geri Bildirim ekranı "gönderildi" diyebilsin diye). */
export async function sendNow (records: MeasureRecord[]): Promise<boolean> {
    if (!ENABLED) {
        console.debug('[ölçüm]', ...records);
        return true;
    }
    try {
        const response = await fetch(ENDPOINT!, { method: 'POST', body: JSON.stringify(records), headers: { 'Content-Type': 'text/plain' } });
        return response.ok;
    } catch {
        return false;
    }
}
