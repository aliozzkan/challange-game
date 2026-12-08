# Mini Oyun kuralları saf modüllere çıksın ve test edilsin

Status: resolved
Blocked by: 12

Bütün Mini Oyunlar Maçlarda oynanıyor (`games.ts:57` `MATCH_GAMES = GAMES`), ama kurallarının hiçbiri test
edilmiyor.

## Neden

- Kurallar sahnelere kilitli; sahneler `phaser`'ı, `display.ts` de `window`'u okuduğu için node testleri bu kodu
  yükleyemiyor:
  - cevap denetimi ve tur üretimi: `numbers.ts:7-15, 31-34, 71-72` (Bigger, SortBars), `attention.ts:59-65, 88-93`
    (şekil döndürme ve aynalama);
  - `hands.ts:191, 203-213, 255` (Pipes `solutionMasks` ve çözüm kontrolü);
  - `onetap.ts:8-13, 73-74, 177-187, 268, 310-315, 334, 398-400` (açılar, Tower üst üste binme ve en küçük genişlik,
    Bridge `reached`, Lumberjack engelli taraf, ColorGate `colorAt`, Pins başlangıcı);
  - Sokoban: saf ızgara mantığı sahnenin içinde; koordinatlar string olarak tutulup `split(',').map(Number)` ile geri
    okunuyor (`sokoban.ts:112,116`); `at()` aslında bir anahtar üretiyor;
  - Crossing araba konumu formülü (`crossing.ts:67-68`).
- StroopRules ve TypingRules bu ayrımın zaten yapıldığı iki örnek.

## Yapılacaklar

- Her oyun dosyasının yanına Phaser'sız bir `*Rules.ts` (rastgelelik 12'deki `random.ts` ile dışarıdan verilir).
  Sahneler yalnızca çizer ve girdiyi kurala iletir.
- Sokoban: `SokobanRules` (`{ row, col }` hücreleri, seviye ayrıştırma, itme, `isSolved`).
- Kurallar test edilir.

## Kural

CODING_STANDARDS: Tasarım 3, Anlaşılırlık 4, Nesneler 9, Testler 5.

## Doğrulama

- Testler: her kural modülü için doğru/yanlış cevap ve sınır durumları; Sokoban'da duvara itme, kutuya itme, iki
  seviyeyi çözme; Pipes çözüm kontrolü; Tower üst üste binme.
- Tarayıcıda her değişen oyun bir kez oynanır.

Boyut: M–L (oyun grubu başına ayrı PR olabilir: numbers+attention, hands, onetap, Sokoban+Crossing)

## Comments

### Çözüm

Beş commit, oyun grubu başına bir tane (`826bbe0` numbers+attention, `cc219c9` hands, `1f4bf5b` onetap,
`8782152` Sokoban, `55aaae9` Crossing) ve bu notun commit'i. Her kural modülü yalnızca `random.ts`'i import ediyor
(Crossing hiçbir şey); rastgelelik `Random` parametresiyle dışarıdan verilebiliyor, varsayılanı `Math.random`.

- `picker/NumbersRules.ts`: `biggerRound()` (sonuçları farklı iki işlem ve büyük olanın sırası; işlem türü
  `switch` yerine `pick(OPERATIONS)`), `SortBarsRound` (beş farklı boy seviyesi, `take(level)`, `isSorted`).
  Sahne seviyeyi piksel boya kendisi çeviriyor; boy seviyeyle artan olduğu için sıralama denetimi aynı.
- `picker/AttentionRules.ts`: `oddOneRound()` (benzer karakter çifti ve farklı olanın yeri), `sameShapeRound()`
  (şekil, dört seçenek, doğru seçenek; döndürme ve aynalama burada).
- `picker/HandsRules.ts`: `PipesPuzzle` (yol seçimi, `solutionMasks`, karıştırma, `rotate(i)`, `isSolved`),
  çizim için `PIPE_SIDES` ve `GRID`.
- `picker/OneTapRules.ts`: açı hesapları; `startingPins`, `landingAngle`, `hitsPin` (İğne Sapla);
  `isOnTarget` (Kilit Noktası); `stackBlock` (Kule: üst üste binme ve en dar blok, örtüşme yoksa `null`);
  `nextSpan` ve `reachesPlatform` (Köprü); `Tree` (Oduncu: dal üretimi, `isBlocked`, `chop`); `sliceAt`
  (Renk Kapısı'nın `colorAt`'i).
- `sokoban/SokobanRules.ts`: `SOKOBAN_LEVELS` ve `SokobanBoard`: `{ row, col }` kareleri, bölüm ayrıştırma,
  `move(step)` (yürüme ve itme; duvara ya da arkası dolu kutuya yürünemez, `false` döner), `isSolved`. String
  anahtarlar (`at()`, `split(',').map(Number)`) kalktı.
- `crossing/CrossingRules.ts`: 26'dan sonra formül sahnenin `carBox` metodundaydı; `LANES`, araçların halkadaki
  dizilişi (`trafficSlots`) ve konum (`carX`) buraya taşındı. Çarpışma kutusu sahnede kaldı (`rowY` ekran
  düzeni).

Kararlar:

- Tur döngüsü (`round`, `progress`, `++round >= N`) sahnelerde kaldı; o issue 25'in konusu. Kural modülleri tur
  üretir ve cevabı denetler.
- Davranış birebir korundu: her modülde `random()` çağrılarının sayısı ve sırası eskisiyle aynı (Pipes'ta yol,
  sonra her parça için dolgu seçimi ve dönüş; Aynısını Seç'te şekil, doğru yer, karıştırma, sonra yalnızca doğru
  seçenekte dönüş; Köprü'de önce boşluk sonra genişlik). Kod okunarak denetlendi.
- Kural modüllerine taşınan sayılar adlandırıldı (örn. `MIN_GAP`, `PLATFORM_SHRINK`, `SAME_BRANCH_CHANCE`);
  sahnelerdeki ekran sayılarına dokunulmadı (issue 27).
- Issue'da sayılmayan ama aynı türden iki küçük kural da taşındı: Kilit Noktası isabeti (`isOnTarget`, açı
  yardımcıları zaten kural modülündeydi) ve Köprü boşluk üretimi (`nextSpan`, `reachesPlatform`'un girdisi).
- Hedef Vur'un konumu, Kilit Noktası'nın yeni nokta açısı, Renk Kapısı'nın topu ve Tower'ın kayışı gibi ekran
  konumu ve fiziğe bağlı kısımlar sahnede kaldı.

### Doğrulama

- HEAD'in temiz kopyasına (`git archive`) yalnızca bu issue'nun dosyaları kopyalanarak her commit'ten önce:
  `npm run typecheck` temiz, `npm test` 295/295, `npm run lint` 0 hata (Prettier ve kapanış parantezi denetimi
  temiz). ESLint uyarı sayısı azaldı (taşınan sayılar adlandırıldı; 1421 → 1396 aynı tabanda), yeni uyarı yok.
- Altı kural modülü `node --experimental-transform-types` ile Phaser'sız yüklendi; elle birkaç çağrı denendi
  (Sokoban'da itme, `stackBlock` örtüşme/örtüşmeme/en dar blok).
- Kullanıcı kararıyla atlandı: "Kurallar test edilir" maddesi ve Doğrulama'daki testler (yeni test yazılmadı),
  tarayıcıda her değişen oyunun oynanması.
