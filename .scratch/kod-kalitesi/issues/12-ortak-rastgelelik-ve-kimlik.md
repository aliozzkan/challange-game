# Ortak rastgelelik ve kimlik yardımcıları; Stroop ve Typing testleri

Status: needs-triage
Blocked by: 01

## Neden

- Karıştırma üç kez yazılmış: `MatchState.ts:109-116`, `picker/MiniGame.ts:13-24`, `typing/TypingRules.ts:59-67`.
  Rastgele seçim `StroopRules.ts:72-74`'te tekrar. Rastgele tam sayı `Room.ts:96-99`, `ui.ts:279`,
  `Bot.ts:25,38`'de ayrı ayrı.
- `randomId` `MatchState.ts:79`'da duruyor ama `RoomState`, `Measure`, `Bot` de kullanıyor (Taşınamazlık).
- `StroopRules` ve `TypingRules` test edilebilsin diye ayrıldı ama testleri yok. `correctCount`, `current`,
  `position` dışarıdan yazılabilir (`StroopRules.ts:20-22`, `TypingRules.ts:22-23`). İkisindeki `mistakeCount` hiç
  okunmuyor; ekranlar hatayı ayrıca sayıyor (`miss()` / `this.mistakes++`).
- Rastgele yardımcılar `MiniGame.ts`'de durduğu için arcade klasörleri yalnızca yardımcı için `MiniGame`'i import
  ediyor.

## Yapılacaklar

- Saf `src/game/random.ts`: `randomBelow`, `pick`, `shuffle` (kopya döndürür), hepsi isteğe bağlı bir `random`
  kaynağı alır. `src/game/ids.ts`: `randomId`.
- Bütün kopyalar bunları kullanır; `MiniGame.ts` yeniden dışa aktarmaz, oyunlar doğrudan import eder.
- `StroopRules`/`TypingRules`: alanlar salt okunur getter olur, `mistakeCount` silinir, sabit `random` ile testleri
  yazılır.

## Kural

CODING_STANDARDS: Kod kokuları 5, 3; Nesneler 3; Testler 5.

## Doğrulama

- `random.ts` testleri (sabit kaynakla `shuffle` kopya döndürür ve girdiyi değiştirmez; `pick` sınırlar).
- Stroop ve Typing testleri: doğru/yanlış cevap, kelime ilerlemesi, büyük/küçük harf, karakter olmayan tuşlar.
- Tarayıcıda Stroop, Hızlı Yazma ve birkaç picker oyunu oynanır.

Boyut: S
