# Oda ve Maç durumunun test boşlukları

Status: needs-triage
Blocked by: 01

Online çekirdekteki her refactor'ın (13–17) güvenlik ağı.

## Neden

- `RoomState`'in yalnızca 2 testi var (Avatar). Takım ekleme/silme, `assign`, `startProblem`, Hedef Sayı sınırı,
  isim kırpma, dolu Oda testsiz.
- `MatchState`'te bağlantısı kopan takım arkadaşına Devir, Takımın elenmesi ve Hedef Sayıyla kazanma doğrudan
  test edilmiyor; yalnızca Recorder ve Feed testleri dolaylı olarak dokunuyor. `setProgress` sınırları ve geçersiz
  `legMs` testsiz.
- `Feed` testleri tekrarlanabilir değil: `RoomState.ts:86` `MatchState`'i `random` vermeden kuruyor; Etap sırası
  ve Mini Oyun seçimi her çalıştırmada değişiyor (`tests/Feed.test.ts:12-29`). `MatchState`'in `id`'si
  (`randomId()`) de verilemiyor.
- Testler iç yapıya uzanıyor: `Feed.test.ts:28-29,45,74-77` `state.match!.races.find(..)!.runner`,
  `state.match!.completeLeg`.
- Aynı fixture üç yerde: "Takımlar → `() => 0.999` ile `MatchState`" (`MatchState.test.ts:9-14`,
  `Recorder.test.ts:36-39`, `Reactions.test.ts:10-11`), aynı yorumla.
- `Recorder.test.ts:43` `start()` yardımcısı içinde bir assert saklı; hepsi ona bağlı ve hata yanlış testi gösterir.
- Birden çok davranışı doğrulayan testler: `MatchState.test.ts:16`, `RoomState.test.ts:22`, `Feed.test.ts:121`,
  `Recorder.test.ts:215`, `Reactions.test.ts:28`.

## Yapılacaklar

- `RoomState` bir `random` (ve `newId`) alır, `MatchState`'e geçirir.
- `tests/fixtures.ts`: `matchOf(teams, { target, offline })`, `roomWithTeams()`.
- Yukarıdaki eksik testler yazılır; çok davranışlı testler bölünür; `start()` içindeki assert kendi testine taşınır.
- Testler durumu `snapshot()`'tan okur; iç alanlara uzanan satırlar 13'te alanlar kapanınca tamamen kalkar
  (bu issue'da yalnızca okuma tarafı).

## Kural

CODING_STANDARDS: Testler 1, 4, 5; Tasarım 5; Kod kokuları 5.

## Doğrulama

`npm test` iki kez art arda aynı sonucu verir; yeni testler mevcut davranışı belgeler (hiçbir üretim kodu davranışı
değişmez, yalnızca `random`/`newId` parametreleri eklenir).

Boyut: M
