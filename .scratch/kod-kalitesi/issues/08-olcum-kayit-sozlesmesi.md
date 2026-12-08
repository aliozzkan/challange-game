# Ölçüm kayıtlarının biçimi tek kaynaktan gelsin

Status: resolved
Blocked by: 01

## Neden

- Kayıt biçimi 7 yerde elle yazılmış ve hiçbir test bunları birbirine karşı denetlemiyor:
  - `Recorder.ts:7` `MeasureRecord = { type: string } & Record<string, unknown>` (tipsiz)
  - `Feedback.ts:124,172`, `Feedback.ts:18` (`MAX_TEXT`), `Measure.ts:12` (`MAX_BATCH`)
  - `worker/src/index.ts:19-134` (`EVENTS`), `worker/README.md:15-27`, `worker/schema.sql:32,73,83`,
    `worker/src/panel.html:140-144`
- Oyun kuralları worker'da çıplak sayı olarak kopyalanmış: `index.ts:33` (Takım 0–3), `:39-43` (2–4 Takım, 1–6
  Oyuncu), `:64` (1–12), `:110` (Etap 1–12), `:82` (Hedef Sayı 1–100; oyun 20'de sınırlıyor, `RoomState.ts:76`),
  puan 1–5 (`index.ts:120`, `panel.ts:125`), `:29` (`24 * 3600 * 1000`). `Room.ts:254` cihaz kimliği regex'ini
  tekrar ediyor. `MAX_TEAMS` 5 olursa bütün Maç kayıtları reddedilir.
- Hatalar uçtan uca sessiz: tek bir hatalı kayıt 50'lik paketin tamamını 400 ile reddettiriyor
  (`index.ts:193`); `DB.batch` hata fırlatırsa CORS başlıksız 500 dönüyor ve hiçbir şey loglanmıyor (`:198`);
  `Measure.send` cevabı okumuyor ve hatayı yutuyor (`Measure.ts:42`). Geliştirmede kayıtlar yalnızca
  `console.debug`'a gidiyor, yani hiç doğrulanmıyor. Bir alan kayarsa veri kalıcı ve fark edilmeden kaybolur.
- Doğrulamanın kendisi: isteğe bağlılık `'winner?'` gibi bir string sonekiyle kodlanmış; `problem()` yalnızca string
  döndürdüğü için `fetch` `EVENTS`'i yeniden arıyor ve `build` tipsiz `Rec` üzerinde cast ediyor. İsimler
  (`problem`, `Rec`, `opt`, `q`) açıklayıcı değil.
- `worker/src/index.ts` `panel.ts` üzerinden `.html` import ettiği için node testleri dosyayı yükleyemiyor.

## Yapılacaklar

- DOM'suz tek bir sözleşme modülü (örneğin `src/shared/measure.ts`): kayıt türlerinin birleşik tipi (discriminated
  union), sabit listeler (bitiş nedenleri, Etap sonuçları, geri bildirim türleri), `MAX_BATCH`, `MAX_TEXT`,
  oyun sınırları (`MIN_TEAMS`, `MAX_TEAMS`, `MAX_PLAYERS` `RoomState`'ten) ve alan kontrol tablosu
  (`{ check, optional }`). Worker bunu göreli import eder (`worker/tsconfig.json` `include` genişler).
- `parseRecord(value): { record } | { problem }`; worker `EVENTS` + `problem` yerine bunu kullanır.
  Kod `worker/src/records.ts`'e taşınır ki testler yükleyebilsin.
- `Recorder` ve `Feedback` kayıtlarını `satisfies` ile üretir.
- Worker: `DB.batch` `try/catch` ile sarılır, `console.error` ve CORS'lu 500. Gövde boyutu `Content-Length` ile
  okumadan önce denetlenir (`index.ts:183`).
- İstemci: `Measure.send` 2xx olmayan cevabı geliştirmede uyarı olarak loglar; geliştirmede kayıtlar
  `parseRecord`'dan geçirilir ve sorun konsola yazılır.
- README ve `schema.sql` yorumları sözleşme modülüne işaret eder.
- Kayıt başına mı paket başına mı reddedileceği bu issue'da karar olarak yazılır.

## Kural

CODING_STANDARDS: İsimler 5 [kesin], İsimler 1, Genel 4. Smell: Katılık, Gereksiz tekrar.

## Doğrulama

- Sözleşme testi: `Recorder.test.ts` senaryolarının bütün çıktıları ve iki tür geri bildirim kaydı `parseRecord`'dan
  `record` olarak geçer.
- `parseRecord` testleri: her tür için eksik alan, fazla alan, geçersiz değer, isteğe bağlı `null`; `MAX_TEAMS`
  Takımlı Maç.
- Yerel worker'a (`wrangler dev`) bir Maç oynanıp kayıtlar gönderilir; D1'de görünür.

Boyut: M

## Comments

### Çözüm

- **Sözleşme modülü** `src/shared/measure.ts` (DOM'suz, `node --test` ile yüklenir): `MeasureRecord` birleşik tipi
  (`RecordOf<'leg_ended'>` gibi), sabit listeler (`MATCH_END_REASONS`, `LEG_RESULTS`, `FEEDBACK_KINDS`, `RATINGS`,
  `VOTES`), `MAX_BATCH`, `MAX_TEXT`, `isMeasureId` ve `parseRecord(value): { record } | { problem }`. Alan
  kontrol tablosu (`FIELD_RULES`, `{ check, optional }`) dışa açık değil; tipi, her türün bütün alanlarının tabloda
  olmasını ve isteğe bağlılığın `MeasureRecord`'la aynı olmasını derleyicide zorluyor. `parseRecord` isteğe bağlı
  alandaki `null`'ı kayıttan çıkarır.
- **Oyun sınırları** `src/shared/limits.ts`'e taşındı (`MAX_PLAYERS`, `MIN_TEAMS`, `MAX_TEAMS`, `MIN/MAX_TARGET_SCORE`
  ve türetilmiş `MAX_TEAM_SIZE = MAX_PLAYERS / MIN_TEAMS`). `RoomState` buradan okuyor ve ilk üçünü eski
  import'lar (Lobby, bots, testler) bozulmasın diye yeniden dışa açıyor. Sapma: Hedef Sayı sınırı da (`RoomState`'te
  çıplak `1`/`20`) aynı kaynağa taşındı; Worker artık 100 değil oyunun sınırı 20'yi uyguluyor.
- **Worker'daki çıplak sayılar** sözleşmede adlandırıldı: Takım `0..MAX_TEAMS-1`, Takım sayısı
  `MIN_TEAMS..MAX_TEAMS`, Takım başına Oyuncu `1..MAX_TEAM_SIZE`, `maxPlayers` `1..MAX_PLAYERS`, Etap
  `1..MAX_TEAM_SIZE` (önce 12'ydi; bir Turdaki Etap sayısı Takımdaki Oyuncu sayısı olduğundan en çok 6). Oyun kuralı
  olmayan üst sınırlar (`MAX_DURATION_MS`, `MAX_ROUND`, `MAX_ROUND_POINTS`, zaman aralığı, etiket uzunlukları)
  "bozuk veriyi ayıklamak için" yorumuyla adlandırıldı. `MAX_TEAMS` 5 olursa Worker 5 Takımlı Maçı kabul eder.
- **Cihaz kimliği**: `messages.ts`'deki `DEVICE_ID` regex'i silindi, `isMeasureId` kullanılıyor.
- **Recorder**: `MeasureRecord` artık sözleşmeden; `player_joined/left` `satisfies MeasureRecord` ile, `legEnded`
  `LegResult` ve `RecordOf<'leg_ended'>` ile tiplendi. Diğer kayıtlar dönüş tipi `MeasureRecord[]` olan yerlerde
  üretildiği için bağlamsal olarak zaten denetleniyor; her birine ayrıca `satisfies` eklenmedi.
- **Feedback**: kayıt üretimi DOM'suz `feedbackRecords.ts`'e (`feedbackRecord(sender, place, answer)`) çıkarıldı ki
  test edilebilsin; `MAX_TEXT`, tür, puan (`RATINGS`) ve oy (`Vote`) sözleşmeden. Mini Oyun oyu yerinde
  `satisfies MeasureRecord` ile üretiliyor.
- **Worker**: `EVENTS`/`problem`/`Rec`/`opt` silindi. Paket ayrıştırma `worker/src/records.ts` `readBatch`'te (testli);
  SQL `index.ts`'de `MeasureRecord` üzerinde tek, eksiksiz bir `switch`'te (cast yok). `DB.batch` `try/catch` ile
  sarıldı: `console.error` ve CORS'lu 500. Gövde boyutu önce `Content-Length` ile, başlık yoksa okunduktan sonra
  denetleniyor. `worker/tsconfig.json` `../src/shared`'i içeriyor ve `.ts` uzantılı import'a izin veriyor.
  `panel.ts`'teki `[1, 2, 3, 4, 5]` → `RATINGS`. `panel.html`'deki bitiş nedeni anahtarları (satır içi script,
  import edemez) issue 09'a bırakıldı.
- **İstemci** (`Measure.ts`): Worker adresi tanımlıysa gönderir (önce yalnızca `PROD`'da); geliştirmede adres
  olmadığı için davranış aynı, ama `.env.development.local` ile yerel Worker'a gönderilebiliyor. Geliştirmede her
  kayıt `parseRecord`'dan geçer, sorun `console.warn`'a yazılır; Worker'ın 204 dışındaki cevabı (kısmi ret 200 de
  dahil, issue yalnızca 2xx dışını istiyordu) ve ağ hatası da geliştirmede uyarı olarak yazılır. `sendNow` de artık
  `keepalive` ile gönderiyor (ortak `post`).
- README'deki kayıt tablosu ve `schema.sql` yorumları sözleşmeye işaret ediyor; README'ye cevap kodları ve yerel
  Worker'la deneme adımları eklendi.

#### Karar: geçersiz kayıt yalnızca kendisini reddettirir

Paket bir Odanın birbirinden bağımsız olaylarını taşır; tek bozuk alan yüzünden 49 geçerli kaydı atmak veri
kaybıdır ve istemci aynı paketi yeniden yollasa da sonuç değişmez (yeniden yollamak `legs` gibi tekil anahtarı
olmayan tablolarda çift kayıt da üretirdi). Bu yüzden:

- hepsi yazılırsa `204`; bir kısmı reddedilirse geçerliler yazılır ve `200` + `{ rejected: [{ index, problem }] }`;
  hiçbiri geçerli değilse aynı gövdeyle `400`. JSON bozuksa, paket boşsa ya da `MAX_BATCH`'i aşıyorsa paketin
  tamamı `400`.
- Reddedilenler Worker logunda `console.warn` ile görünür (yalnızca tür ve alan adı; kaydın içeriği loglanmaz).
- Geri Bildirim ekranı `response.ok`'a baktığı için kısmi retle "Teşekkürler" der; reddedilen kayıt istemci
  hatasıdır, Oyuncunun yeniden denemesi düzeltmez.
- D1 şeması değişmedi. Bilinen sınır: `DB.batch` tek işlemdir, SQL düzeyinde bir hata (ör. tablo yok) paketin
  tamamını geri alır ve 500 döner.

### Doğrulama

- `npm run typecheck` (oyun + testler + worker) temiz; `npm test` 107/107 geçti.
- Yeni testler: `tests/measure.test.ts` (her tür için geçerli kayıt, eksik ve `null` zorunlu alan, tanımsız alan,
  sınır dışı değer; isteğe bağlı `null`; nesne olmayan değer ve `toString` gibi bilinmeyen tür; `MAX_TEAMS` Takımlı Maç
  kabul, bir fazlası ret; aynı Takım iki kez ve boş Takım; iki tür Geri Bildirim kaydı sözleşmeye uyuyor),
  `tests/records.test.ts` (tek kayıt/dizi, kayıt başına ret, boş ve `MAX_BATCH + 1` paket).
- Sözleşme testi: `Recorder.test.ts`'deki bütün senaryoların bütün çıktıları (`opened`, `observe`, `closed`)
  JSON'dan geçirilip `parseRecord`'a veriliyor. Kontrol için Takım sınırını geçici olarak bozunca 12 testten 11'i
  kırıldı.
- Yerel Worker: `npx --yes wrangler@4.171.1 d1 execute … --local --file=schema.sql` ve `wrangler dev --local
  --port 8787 --var ALLOWED_ORIGINS:http://localhost:8080`. `curl` ile: hepsi geçerli 204; karışık paket 200 +
  `rejected` ve geçerli kayıt D1'de; hepsi geçersiz 400; bozuk JSON 400; boş paket 400; 70 KB gövde 413; izinsiz
  origin 403; OPTIONS 204 + CORS; 4 Takımlı Maç + `winner: null` 204 (D1'de `team_count 4`, `winner_team NULL`).
  Yerel D1'den tablo geçici olarak silinince 500 + `Access-Control-Allow-Origin` ve Worker logunda
  `D1_ERROR: no such table` görüldü (tablo sonra `schema.sql` ile geri kuruldu).
- Tarayıcı (iki sekme, `.env.development.local` ile `VITE_OLCUM_URL=http://localhost:8787`, sonra silindi): Oda
  kuruldu, ikinci sekme katıldı, Hedef Sayı 2 ile 1'e 1 Maç iki Turda oynandı. D1'de Oda (kapanış ve `max_players 2`
  dahil), katılma, Maç (`target_reached`, kazanan 0), iki Tur, dört Etap (`completed` ve `round_over`), Maç sonu Geri
  Bildirimi (puan 4, yazı), Mini Oyun oyu ve serbest Geri Bildirim göründü. Geçersiz bir kaydı `send` ile
  yollamak konsolda hem sözleşme uyarısını hem Worker'ın 400 cevabını yazdı.
- Not: iki sekme aynı tarayıcıda olduğu için aynı cihaz kimliğini paylaştı; `match_players`'ta tek satır görünmesi
  bundandır (`(match_id, player_id)` anahtarı). Gerçek (uzak) Cloudflare hesabına hiçbir şey gönderilmedi.

