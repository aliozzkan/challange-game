# Ortak rastgelelik ve kimlik yardımcıları; Stroop ve Typing testleri

Status: resolved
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

## Comments

### Çözüm

- Yeni saf `src/game/random.ts`: `Random` tipi, `randomBelow`, `pick`, `shuffle` (kopya döndürür, girdiyi
  değiştirmez). Hepsi son parametre olarak isteğe bağlı bir `random` kaynağı alır (varsayılan `Math.random`).
- Yeni `src/game/ids.ts`: `randomId` (`MatchState.ts`'ten taşındı). Konum `src/game/`: Worker `randomId`'yi ve
  rastgele yardımcıları kullanmıyor, `src/shared/`'e koymak gereksizdi. Botlar zaten `src/game/`'i import ediyor.
  `src/shared/measure.ts`'in dayandığı "cihaz kimliği '-' içermez" koşulu `randomId`'nin sözleşmesine yazıldı.
- Kopyalar kaldırıldı: `MatchState`'in özel `shuffle`'ı, `MiniGame.ts`'deki `randomBelow`/`pick`/`shuffle`,
  `TypingRules.pickWords`'teki Fisher–Yates, `StroopRules`'un özel `pick`'i. Üçü de aynı algoritmaydı
  (`j = floor(random * (i + 1))`, sondan başa), bu yüzden sabit `random` ile verilen sıra aynı kaldı
  (fixtures'taki `unshuffled` değişmeden çalışıyor).
- `MiniGame.ts` yardımcıları yeniden dışa aktarmıyor; picker oyunları (`attention`, `hands`, `memory`, `numbers`,
  `onetap`, `wordgames`) doğrudan `../../random.ts`'ten import ediyor. Arcade klasörleri bu yardımcıları zaten
  kullanmıyordu.
- Rastgele tam sayılar `randomBelow`'a geçti: `Room.ts` Oda kodu, `deviceAvatar.ts` ilk Avatar, `Bot.ts` Avatar ve
  Tepki. `RoomState`, `Measure`, `Bot` `randomId`'yi `ids.ts`'ten alıyor. `MatchState.RandomSources.random`
  artık `Random` tipinde.
- `StroopRules`: `correctCount` ve `current` salt okunur getter (arkada özel `correct`, `question`), `random`
  `readonly`. `TypingRules`: `position` salt okunur getter (arkada özel `cursor`); `random` artık alan değil, yalnızca
  kurucuda metni üretmek için kullanılıyor. İkisinde de `mistakeCount` silindi (hiç okunmuyordu); `answer`/`type`
  sözleşmesindeki "yanlış yalnızca sayılır" ifadesi buna göre düzeltildi.

Issue'dan sapmalar ve kararlar:

- Kesirli rastgele değerler (`Math.random() * aralık`: `widgets.ts` Tepki konumu, `Match.ts`, `RaceStrip.ts`,
  `FeedWindow.ts`, `onetap.ts` açıları, `Bot.ts` `randomBetween`) olduğu gibi kaldı. Issue'nun saydığı `ui.ts:279`
  bugün `widgets.ts`'te kesirli bir kaydırma (`Math.random() * 16 - 8`), tam sayı değil; tek kullanım için
  `randomBetween` gibi yeni bir yardımcı eklemek gereksiz karmaşıklık olurdu.
- `random.ts` testleri ile Stroop ve Typing testleri kullanıcı kararıyla atlandı (yeni test yazılmıyor).

### Doğrulama

- HEAD'in (9cfe781) temiz bir kopyasına yalnızca bu issue'nun değişiklikleri uygulanarak (`MiniGame.ts`'te issue
  26'nın `horizontalInput` hunk'ı hariç):
  - `npm run typecheck` temiz (oyun, testler, Worker).
  - `npm test`: 295 test, 295 geçti (MatchState/RoomState `RandomSources` ve fixtures `unshuffled` testleri dahil).
  - `npm run lint` çıkışı 0; değişen dosyalarda uyarı sayısı değişmedi (314 → 314), Prettier temiz.
- Eşdeğerlik kod okunarak denetlendi: üç karıştırma ve iki `pick` aynı sayıda `random()` çağrısını aynı sırayla
  yapıyor, aynı indeksi seçiyor.
- Tarayıcıda Stroop, Hızlı Yazma ve picker oyunlarını oynama kullanıcı kararıyla atlandı.
