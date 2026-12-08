# Recorder: Etap Süresi Maç durumundan okunsun, observe bölünsün

Status: needs-triage
Blocked by: 08, 13, 14

## Neden

- Recorder Etap Süresini yan kanaldan alıyor: `Room.ts:191-192` `legTimeReported`'ı `completeLeg`'den sonra ve
  `broadcast()`'tan önce çağırmak zorunda (gizli sıra kuralı). Aynı `legMs` doğrulamasının iki yerde yazılmasının
  (`Room.ts:192`, `MatchState.ts:176`) kök nedeni bu. `MatchSnapshot.legs` doğrulanmış `ms`'i zaten taşıyor ve
  Tur Sonunda o Turun Etapları hâlâ orada.
- `observe` (`Recorder.ts:50-115`) katılma/ayrılma, Maç başlangıcı, Tur başlangıcı, Etap değişimi, Tur Sonu ve
  Maç Sonunu tek fonksiyonda yapıyor.
- `legEnded` (`:127`) 8 konumsal argüman alıyor; `result: string` davranış seçiyor (`'completed' && reported`).
- Bot bilgisi iki yerde: `Room.ts:120`'deki `bots` kümesi ve `Player.bot`; Recorder `isBot`'u bağlamdan alıyor.
- `MeasureRecord` tipsiz (08'de tiplenir).

## Yapılacaklar

- Recorder Etap Süresini `match.legs`'ten okur; `legTimeReported`, `reported` haritası ve `Room.ts`'deki çağrı ve
  ikinci doğrulama silinir.
- `observe`, olay türü başına küçük metotlara bölünür; `legEnded` bir nesne alır.
- Bitiş nedeni 14'teki snapshot alanından gelir.
- `isBot` snapshot'tan okunur; `RecorderContext`'ten çıkar.
- Kayıtlar 08'deki sözleşme tipleriyle üretilir.

## Kural

CODING_STANDARDS: Anlaşılırlık 5, Fonksiyonlar 2, 4; Nesneler 8. Smell: Gereksiz tekrar.

## Doğrulama

Recorder testleri (kayıtların içeriği değişmeden) ve 08'deki sözleşme testi geçer.

Boyut: M
