# Mini Oyun kuralları saf modüllere çıksın ve test edilsin

Status: needs-triage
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
