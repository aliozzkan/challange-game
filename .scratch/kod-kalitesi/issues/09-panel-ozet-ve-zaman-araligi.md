# Panel: hesaplama sorgudan ayrılsın, zaman aralığı tek yerde

Status: needs-triage
Blocked by: 08

## Neden

- `worker/src/panel.ts` `stats()` (`:68-128`) SQL ile toplamayı karıştırıyor ve 13 sorgunun sonucunu sırasına göre
  eşliyor. Bir sorgu eklenir ya da yeri değişirse sonraki bütün isimler sessizce kayar; hesaplamanın hiçbiri test
  edilemiyor.
- BUG? (doğrulanmalı): `since = now - days * DAY_MS` kayan bir pencere; grafiğin başlangıcı ise
  `now - (days - 1) * DAY_MS` yerel takvim günü (`:47,69,137-139`). Kısmi ilk gün çekiliyor ama çizilmiyor; günlük
  çubukların toplamı KPI'ya eşit değil. Bozuk ya da negatif `gun` sessizce "bütün zamanlar" oluyor.
- Çıplak sayılar: `daily.length < 3660`, `?? 30`; `stats()` içinde `days > 0` (`ALL_TIME` var).
- `panel.html` sunucunun bilgisini sabit yazıyor: `:291` "5 sn", "115 sn"; `:294` `b.toS === 120`
  (`ROUND_BUCKET_S × ROUND_BUCKETS`) [kesin]; `:152` `days = 30`; `:140-143` `half_done`/`ongoing` anahtarları.
  CSS sınıfı `.hbars`, JS fonksiyonu `horizontalBarList` olarak yeniden adlandırıldıktan sonra uyumsuz kaldı.
- Bot oluşu bir isim kuralıyla taşınıyor: `Bot.ts:37` `bot-${randomId()}`, `panel.ts:87` `NOT LIKE 'bot-%'`;
  Maçlarda ise açık bir `has_bots` bayrağı var.
- Küçükler: `panel.ts:151,159` boş Mini Oyun nesnesi iki kez yazılmış; `:179` her satırda diziyi kopyalıyor
  (O(n²)); `panel()` isteğin kendisine ait olup olmadığına `null` döndürerek karar veriyor.

## Yapılacaklar

- Adlandırılmış sorgu haritası; `fetchRows(db, scope)` (G/Ç) ve dışa açık saf `summarize(rows, { days, now })`.
- `rangeOf(days, now) → { since, firstDay }`, yerel gece yarısına hizalı; hem SQL hem `dailySeries` kullanır.
  Geçersiz `gun` → 400.
- Sunucu `bucketS`'i ve açık son kovayı (`toS: null`) gönderir; varsayılan aralık tek yerde.
- `player_joined` kaydına açık bir `bot` alanı (08'deki sözleşmeye eklenir) ya da en azından ortak bir
  `BOT_DEVICE_PREFIX` sabiti. Karar issue'da yazılır.
- Küçükler: fabrika fonksiyonu, `push`, `index.ts` `fetch`'te açık yönlendirme, `.hbars` → `.horizontal-bars`.
- README: panel anahtarının uzun ve rastgele olması gerektiği yazılır (401 denemelerinin sınırı yok).

## Kural

CODING_STANDARDS: Fonksiyonlar 1–2, Tasarım 3, Anlaşılırlık 3, İsimler 5 [kesin]. Smell: Kırılganlık.

## Doğrulama

- `summarize` testleri (sabit `now`): boş veri, bütün zamanlar, puan doldurma, taşma kovası, kısmi ilk gün,
  bot cihazlarının sayılmaması.
- Yerel worker'da panel açılır; sayılar değişiklik öncesiyle aynı (kısmi gün farkı hariç, o fark yazılır).

Boyut: M
