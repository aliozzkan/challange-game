# Ölçüm ve Geri Bildirim Worker'ı

Oyunun Oda, Maç, Tur, Etap ve Geri Bildirim kayıtlarını alıp Cloudflare D1'e yazar. Neden böyle yapıldığı ADR 0002'de, hangi kararların verildiği `.scratch/olcumleme/spec.md`'de anlatılıyor.

Yayındaki adres: `https://challenge-race-olcum.challangerace.workers.dev`

Bu klasördeki komutlar `worker/` içinden çalıştırılır. Cloudflare girişi bir kere yapılır:

```bash
npx wrangler login
```

## Kayıt türleri

Kayıtlar `POST /` ile gönderilir. Gövde, `type` alanı olan bir JSON nesnesi ya da en fazla `MAX_BATCH` nesnelik bir dizidir. Kayıt türleri, alanları ve sınırları tek yerde, oyunla Worker'ın ortak kullandığı sözleşmededir: [`src/shared/measure.ts`](../src/shared/measure.ts) (`MeasureRecord` tipi ve `parseRecord` denetimi). Oyun kayıtları bu tiplerle üretir; Worker gelen her kaydı `parseRecord`'dan geçirir.

Tanımsız alan içeren, eksik alanla gelen ya da sınır dışı değerli kayıt reddedilir. Reddedilen yalnızca o kayıttır, paketteki geçerli kayıtlar yazılır:

| Cevap | Anlamı |
|---|---|
| `204` | Bütün kayıtlar yazıldı. |
| `200` | Bir kısmı reddedildi; gövde `{ "rejected": [{ "index", "problem" }] }`. |
| `400` | Hiçbir kayıt geçerli değil (gövde aynı biçimde), JSON bozuk ya da paket boş veya çok büyük. |
| `413` | Gövde 64 KB'tan büyük. |
| `500` | D1'e yazılamadı; hata Worker logunda. |

Reddedilen kayıtlar Worker logunda da görünür. Yalnızca `ALLOWED_ORIGINS` (`wrangler.jsonc`) içindeki adreslerden gelen istekler kabul edilir. Diğerleri `403` alır. Serbest yazılar `MAX_TEXT` karakterde kesilir.

Tarayıcı ön kontrolü (CORS preflight) gerekmesin diye gövde `text/plain` olarak gönderilebilir. `navigator.sendBeacon` ile gönderim de böyle çalışır.

## Tür denetimi

`worker-configuration.d.ts` repoda tutulmuyor. `wrangler types` onu yeniden üretir, ardından `tsc` denetimi çalıştırılır:

```bash
npx wrangler types && ../node_modules/.bin/tsc -p .
```

Repo kökündeki `npm run typecheck` oyunu, testleri ve Worker'ı birlikte denetler; CI da bunu çalıştırır. Worker'ın denetimi için `worker-configuration.d.ts` önceden üretilmiş olmalı.

## Yerelde deneme

```bash
npx wrangler d1 execute challenge-race-olcum --local --file=schema.sql
```
```bash
npx wrangler dev --local --var ALLOWED_ORIGINS:http://localhost:8080
```

Oyunun geliştirme sunucusu (`npm run dev`) kayıtları yalnızca konsola yazar. Yerel Worker'a göndermesi için repo kökünde `.env.development.local` dosyasına Worker'ın adresi yazılır (dosya repoya girmez):

```bash
VITE_OLCUM_URL=http://localhost:8787
```

Geliştirmede her kayıt önce sözleşmeden geçirilir; uymayan kayıt ve Worker'ın 204 dışındaki cevabı tarayıcı konsoluna uyarı olarak yazılır. Yazılanlara bakmak için:

```bash
npx wrangler d1 execute challenge-race-olcum --local --command "SELECT * FROM legs"
```

Origin denetimi `curl` ile de sınanabilir: `-H 'Origin: https://aliozzkan.github.io'` eklemek yeter.

## Yayın

Tabloları yalnızca ilk seferde ya da şema değişince oluşturun. `IF NOT EXISTS` kullanıldığı için mevcut tabloları silmez:
```bash
npx wrangler d1 execute challenge-race-olcum --remote --file=schema.sql
```
```bash
npx wrangler deploy
```

## Ölçüm Paneli

Toplu sayılar ve grafikler `https://challenge-race-olcum.challangerace.workers.dev/panel` adresinde görülür. Sayfada şunlar var: Oda ve Maç sayıları, yarım kalan Maç oranı, günlük Oda ve Maç grafiği, Mini Oyun başına Etap Süresi (ortanca ve %25–%75 aralığı) ile kesilme, kopma ve 👍/👎 sayıları, Tur Süresi dağılımı, Takım düzenleri, Maç bitiş nedenleri, Maç sonu puanları ve son yazılı Geri Bildirimler. Panelde anonim cihaz kimlikleri gösterilmez.

Sayfa herkese açıktır ama verisi (`/panel/data`) şifre ister. Şifre repoda değil, Cloudflare'de secret olarak durur. Yanlış şifre denemelerinin sayısı sınırlı değildir; bu yüzden şifre uzun ve rastgele olmalıdır (ör. `openssl rand -base64 32`), akılda tutulacak bir kelime değil. Bir kere ayarlanır, değiştirmek için aynı komut yeniden çalıştırılır:

```bash
npx wrangler secret put PANEL_KEY
```

Şifre tanımlı değilse veri ucu `503`, yanlış şifrede `401` döner. Tarayıcı şifreyi yalnızca o sekme açıkken hatırlar (`sessionStorage`).

Aralık bugün dahil son N takvim günüdür ve ilk günün gece yarısından başlar; günler Türkiye saatine göre sayılır. Böylece günlük grafiğin toplamı özet sayılarla aynıdır. Varsayılan aralık 30 gündür (`worker/src/summary.ts`, `DEFAULT_DAYS`); sayfa ilk açılışta aralığı sunucuya bırakır. `/panel/data?gun=N` parametresi 0 (bütün zamanlar) ile 3650 arası bir tam sayı olmalıdır, değilse `400` döner. Bot içeren Maçlar, "Botlu Maçlar" işaretlenmedikçe sayılmaz; tekil cihaz sayısına da botların cihazları (kimliği `bot-` ile başlayanlar, `BOT_DEVICE_PREFIX`) girmez. Bitiş kaydı olmayan Maç, 3 saatten eskiyse "Yarım kaldı", daha yeniyse "Sürüyor" sayılır.

Yerelde denemek için şifre komut satırından verilir:

```bash
npx wrangler dev --local --var PANEL_KEY:yerel-deneme
```

## Veriye bakma

Veriye Cloudflare panelinde Storage & Databases → D1 → `challenge-race-olcum` → Console bölümünden ya da terminalden bakılabilir:

```bash
npx wrangler d1 execute challenge-race-olcum --remote --command "SELECT ..."
```

Bot içeren Maçları dışarıda bırakmak için örnek sorgularda `has_bots = 0` koşulu kullanılır.

Mini Oyun başına ortalama Etap Süresi ve kesilme oranı (SQLite'ta ortanca işlevi yok; ortanca gerekirse sonuçlar dışarı alınıp hesaplanır):
```sql
SELECT l.mini_game,
       COUNT(*)                                            AS etap,
       ROUND(AVG(CASE WHEN result = 'completed' THEN leg_ms END) / 1000.0, 1) AS ort_sn_tamamlanan,
       ROUND(100.0 * SUM(result <> 'completed') / COUNT(*), 0)                AS kesilme_yuzde
FROM legs l JOIN matches m USING (match_id)
WHERE m.has_bots = 0
GROUP BY l.mini_game ORDER BY ort_sn_tamamlanan DESC;
```

Yarım kalan Maç oranı (bitiş kaydı hiç gelmeyen Maçlar):
```sql
SELECT COUNT(*) AS mac, ROUND(100.0 * SUM(ended_at IS NULL) / COUNT(*), 0) AS yarim_yuzde
FROM matches WHERE has_bots = 0;
```

Mini Oyun beğenisi:
```sql
SELECT mini_game, SUM(vote = 1) AS begeni, SUM(vote = -1) AS begenmeme
FROM minigame_votes GROUP BY mini_game ORDER BY begenmeme - begeni DESC;
```

Hiç Maç başlamadan dağılan Odalar:
```sql
SELECT COUNT(*) FROM rooms r WHERE NOT EXISTS (SELECT 1 FROM matches m WHERE m.room_id = r.room_id);
```
