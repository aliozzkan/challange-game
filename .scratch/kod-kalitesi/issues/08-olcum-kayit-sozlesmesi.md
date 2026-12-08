# Ölçüm kayıtlarının biçimi tek kaynaktan gelsin

Status: needs-triage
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
