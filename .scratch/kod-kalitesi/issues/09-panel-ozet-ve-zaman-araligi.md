# Panel: hesaplama sorgudan ayrılsın, zaman aralığı tek yerde

Status: resolved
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

## Comments

### Çözüm

- Hesap `worker/src/summary.ts`'e taşındı (D1'e ve isteğe dokunmaz, `node --test` yükler): `parseDays`, `rangeOf`,
  `summarize(rows, { days, withBots, now })`. `panel.ts` yalnızca HTTP ve G/Ç: `QUERIES` adlandırılmış sorgu haritası
  (`{ [Name in keyof QueryRows]: (scope) => [sql, ...binds] }`, eksik sorgu tip hatası) ve `fetchRows(db, scope)`.
  Sütunlar SQL'de `QueryRows` alan adlarıyla (camelCase) adlandırılıyor; satırlar sırayla değil adla eşleniyor.
- **BUG doğrulandı** (yerel worker): Türkiye saatiyle 1 Aralık 23:30'da açılmış bir Oda `gun=7`'de özet sayıya
  giriyordu (4 Oda) ama grafik 2 Aralık'tan başladığı için çizilmiyordu (günlük toplam 2). `gun=-5`, `gun=abc`,
  `gun=99999` 200 ile "bütün zamanlar" dönüyordu. Düzeltme: `rangeOf(days, now) → { since, firstDay }`; `since`
  ilk günün Türkiye saatiyle gece yarısı, sorgular ve `dailySeries` aynı değeri kullanıyor. Geçersiz `gun` → 400.
  Aynı veriyle düzeltmeden sonra özet 3 Oda (kısmi gündeki Oda artık sayılmıyor), cihaz 8 → 7.
- Sunucu `rounds.bucketS`'i gönderiyor, son kova `toS: null` (açık uçlu). Sayfa "5 sn", "115 sn" ve `toS === 120`'yi
  bu alanlardan hesaplıyor. Varsayılan aralık yalnızca `DEFAULT_DAYS`'te: sayfa ilk istekte `gun` göndermiyor,
  seçili düğmeyi cevaptaki `range.days`'ten işaretliyor.
- Bitiş nedeni anahtarları (08'den kalan): `half_done`/`ongoing` artık `summary.ts`'te `HALF_DONE`/`ONGOING`, SQL de
  onları kullanıyor; `END_REASONS = [...MATCH_END_REASONS, HALF_DONE, ONGOING]`. `panel.html` satır içi script
  olduğu için sözleşmeyi import edemiyor; bunun yerine bir test sayfanın `REASONS` nesnesinde her `END_REASONS`
  anahtarının adı olduğunu denetliyor.
- **Bot kararı: ortak `BOT_DEVICE_PREFIX` sabiti (`src/shared/measure.ts`, `isBotDevice`), kayda yeni alan yok.**
  Gerekçe: (1) `player_joined`'e `bot` alanı D1'de yeni sütun (remote'ta `ALTER TABLE`) ister ve geçmiş satırlarda
  bu sütun boş kalır, geçmiş için önek kuralı yine gerekirdi; (2) `parseRecord` tanımsız alanı reddettiği için oyun
  Worker'dan önce yayınlanırsa yeni alanlı kayıtlar kaybolurdu (yayın sırası bağımlılığı); (3) gerçek cihaz kimliği
  (`randomId`, base36) '-' içermez, önek çakışamaz. Bot'un kimliği (`Bot.ts`) ve panelin süzmesi artık aynı sabitten.
  Süzme SQL'den (`NOT LIKE 'bot-%'`) `summarize`'a taşındı ki test edilebilsin: `devices` sorgusu aralıktaki tekil
  cihaz kimliklerini döndürüyor, sayım `summarize`'da. Kimlikler cevaba girmiyor.
- Küçükler: `noLegs()` fabrika fonksiyonu, `bySize` için `push`, `index.ts` `fetch`'te açık yönlendirme
  (`/panel` → `panelPage`, `/panel/data` → `panelData`; `null` dönüşü kalktı), `.hbars`/`.hbar` →
  `.horizontal-bars`/`.horizontal-bar`, `LIMIT 50` → `RECENT_FEEDBACK_LIMIT`, `3660` sınırı kalktı (bütün
  zamanlarda grafik en çok `MAX_DAYS` gün geriye gider; seçili aralıkta zaten ≤ `MAX_DAYS`). `worker/schema.sql`'deki
  `ONGOING_MS` yeri güncellendi.
- README: panel şifresinin uzun ve rastgele olması gerektiği (401 denemelerinin sınırı yok), aralığın takvim günü
  olduğu, geçersiz `gun`'un 400 döndüğü ve bot cihazlarının nasıl ayrıldığı yazıldı.

### Doğrulama

- `tests/panel.test.ts` (sabit `now`, 18 test): `gun` ayrıştırma ve 400 durumları, Türkiye gece yarısına hizalı
  aralık, boş veri, bütün zamanlar (veri var/yok), kısmi ilk gün, gelecekteki kayıt, puan doldurma, taşma kovası,
  Takım büyüklüğüne göre ortanca, bot cihazlarının sayılmaması/sayılması, Mini Oyun istatistikleri, panel.html'in
  bitiş nedeni adları. `npm test` 187/187, `npx tsc -p worker`, `npx tsc -p .` temiz, `npm run lint` çıkışı 0.
  `npx tsc -p tests`'te `legs.test.ts`/`Recorder.test.ts`'te `RandomSources` hataları var; bunlar eşzamanlı çalışan
  başka bir issue'nun yarım değişikliği, bu issue'nun dosyalarında değil.
- Yerel worker (`wrangler@4.171.1 dev --local`): değişiklikten önce ve sonra `gun` 7/30/90/0/varsayılan × `bot`
  0/1 cevapları karşılaştırıldı; `rounds.bucketS` ve son kovanın `toS: null` olması dışında birebir aynı (yerel
  veride bütün kayıtlar bugünde olduğu için kısmi gün farkı çıkmadı; fark yukarıdaki eklenen deneme Odasıyla
  gösterildi, o satır sonra silindi). Tarayıcıda panel açıldı: ilk istek `gun`'suz gitti ve "30 gün" seçili geldi,
  "Tümü" `gun=0` istedi, Tur Süresi alt yazısı "5 sn'lik aralıklar (son çubuk: 115 sn ve üstü)", son kovanın ipucu
  "115–… sn", bitiş nedenleri adlarıyla, yatay çubuklar yeni sınıflarla çiziliyor. 405/401/400 cevapları `curl` ile denendi.
- Çözülmeyen, kapsam dışı: saati ileri bir cihazın gelecek tarihli kaydı (yerel veride 2027-01-15 tarihli
  `curlroom`) özet sayılara giriyor ama grafiğe çizilmiyor; sorgularda üst sınır yok. Üst sınır eklemek, saati biraz
  ileri cihazların o anki kayıtlarını düşürebileceği için ayrı bir karar ister.
