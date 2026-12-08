# Worker, D1 Şeması ve Yazma Ucu

Status: resolved

Ölçüm ve Geri Bildirim kayıtlarını alan Cloudflare Worker'ı ve D1 veritabanı (ADR 0002). Kararlar `../spec.md` içinde.

## İnsan adımları (bir kere, kod yazılmadan önce ya da yazılırken)

- dash.cloudflare.com'da ücretsiz hesap açmak.
- Aşağıdaki komutu çalıştırıp tarayıcıda izin vermek:
  ```bash
  npx wrangler login
  ```
- Veritabanını oluşturmak ve dönen `database_id`'yi `worker/wrangler.jsonc`'ye yazdırmak:
  ```bash
  npx wrangler d1 create challenge-race-olcum
  ```

## Yapılacaklar

- Repoda `worker/` klasörü: `wrangler.jsonc` (D1 bağlantısı `DB`), `schema.sql` ve `src/index.ts`.
- **Şema taslağı** (adlar uygulamada netleşir):
  - `rooms`: Oda kodu, kuruluş ve kapanış zamanı, Oda Sahibinin anonim id'si, en yüksek Oyuncu sayısı.
  - `room_players`: Oda, anonim id, katılma ve ayrılma zamanı.
  - `matches`: Maç id, Oda, başlangıç ve bitiş zamanı, Takım sayısı, Takım başına Oyuncu sayısı, Hedef Sayı, bitiş nedeni, kazanan Takım, bot içeriyor mu, sürüm.
  - `match_players`: Maç, anonim id, Takım (İzleyiciler hariç).
  - `rounds`: Maç, Tur sırası, başlangıç zamanı, Tur Süresi, kazanan Takım, verilen Sayı.
  - `legs`: Maç, Tur sırası, Etap sırası, Takım, Oyuncunun anonim id'si, Mini Oyun, başlangıç zamanı, Etap Süresi, sonuç (`completed` / `round_over` / `disconnected`), ilerleme (0–1).
  - `feedback`: Tür (`match_end` / `free`), anonim id, Oda, Maç (varsa), puan (1–5, varsa), yazı, tarayıcı bilgisi, sürüm, zaman.
  - `minigame_votes`: Maç, anonim id, Mini Oyun, oy (+1 / −1).
- **Tek `POST` ucu:**
  - Kayıt türüne göre doğrular ve D1'e yazar.
  - Yalnızca yayındaki sitenin Origin'inden gelen istekleri kabul eder; CORS preflight'ı da karşılar.
  - Tanımsız alanları ya da bozuk biçimi `400` ile reddeder.
  - Yazıyı 1.000 karakterde keser.
- Tabloları uzak veritabanında oluşturmak:
  ```bash
  npx wrangler d1 execute challenge-race-olcum --remote --file=worker/schema.sql
  ```
- Yayınlamak (elle):
  ```bash
  npx wrangler deploy
  ```
  Çıkan `*.workers.dev` adresi, oyunun yayın derlemesine yapılandırma olarak verilir (ör. `VITE_OLCUM_URL`).
- Worker README'si: veriye nasıl bakılır, örnek sorgular (Mini Oyun başına ortanca Etap Süresi, kesilme oranı, yarım kalan Maç oranı).

## Kabul

- `curl` ile gönderilen geçerli bir kayıt D1'de görünüyor.
- Başka bir Origin'den gelen ya da bozuk kayıt reddediliyor.

## Comments

- 2026-12-08 — Kod yazıldı (`worker/`), yayınlanmadı.
  - Cloudflare girişi yapıldı. D1 `challenge-race-olcum` Batı Avrupa (WEUR) bölgesinde oluşturuldu ve `database_id` `worker/wrangler.jsonc`'ye yazıldı.
  - Yerelde (`wrangler dev --local`) denendi:
    - Bir Odanın baştan sona bütün kayıt türleri doğru tablolara düştü.
    - Kesilen Etap `round_over` ve `progress` 0,6 ile kaydedildi.
    - Aynı Maç için ikinci Maç sonu Geri Bildirimi yok sayıldı.
    - 5.000 karakterlik yazı 1.000 karakterde kesildi.
    - Yanlış ya da eksik Origin `403` aldı.
    - Tanımsız alan, eksik alan, bozuk değer, bilinmeyen tür ve JSON olmayan gövde `400` aldı.
    - `toString` / `__proto__` gibi türlerin 500 verdiği bir hata bulundu ve düzeltildi.
  - Kalan iki adım:
    - Tabloları uzakta oluşturmak (`npx wrangler d1 execute challenge-race-olcum --remote --file=schema.sql`)
    - Yayınlamak (`npx wrangler deploy`)

- 2026-12-08 — Yayınlandı.
  - Tablolar uzaktaki D1'de oluşturuldu.
  - Hesaba `challangerace.workers.dev` alt alan adı alındı.
  - Worker adresi: `https://challenge-race-olcum.challangerace.workers.dev`.
  - Yayındaki adreste denendi:
    - Preflight `204` döndü.
    - Yanlış Origin `403` aldı.
    - Bozuk kayıt `400` aldı.
    - Geçerli bir deneme Geri Bildirimi `204` döndü ve D1'de görüldü; ardından silindi.
