# Sihirli sayılar: ekran boyutu, renk paleti ve oyun ayarları adlandırılsın

Status: resolved
Blocked by: 10, 18

[kesin] kural (İsimler 5). 10'daki `no-magic-numbers` uyarıları tam listeyi verir; aşağıdakiler incelemede bulunanlar.
Dosya başına ayrı PR olabilir.

## Neden

- **Ekran boyutu:** `512`/`1024`/`768`/`384` her yerde, oysa `display.ts` `WIDTH` ve `HEIGHT`'ı dışa açıyor
  (`MiniGame.fitBelow`, Menu, RaceStrip `1024/768`, Lobby `512`, `1004 - 163`, Feedback `1004 - 90`).
- **Renkler:** `'#1b1f2a'` Menu ve MiniGame'de; Menu'deki `0x3a4152` = `BOX`; `'#ffd166'` = `YELLOW`; TypingPrototype
  (`:31`) `YELLOW`'u `0xffd166` olarak yeniden tanımlıyor; `0xe57373` 4 dosyada, `0x64b5f6` 2 dosyada; `'#6bd36b'`,
  `'#aabbcc'`, `0x8a93a6` tekrar.
- **Online sahneler:** Match `buildRacing` `108/12/104`, `gap = 14` (`FEED_GAP = 14`'ten farklı bir şey),
  `buildRoundIntro` `540/628` ve `150, 96, 118, 556/76/594, 340`, `drawLegKing(AREA_MID - 214)` (kutu 428), podyum
  `150/105/72, ±170, 448`, finisher `110/240/132/210`, karakter başına piksel `/10` (Match `:509,:563`) ile `/11`
  (FeedWindow `:132`), animasyon süreleri `300/280/360/900/650/350/450`; Lobby `showReaction` `841/680`; Scoreboard
  `78`, `34`, `1200/500/300/1300`, `26 + i * 24` (iki kez); Feedback `setTimeout 1200`; RaceStrip `160`, `268`.
- **Mini Oyunlar:** crossing `6` (başlangıç sütunu, 4 kez), `1250`, `-110`, `18`, `44/40`, `200`, `rowY(3)`,
  `CELL * 5` (`LANES.length`'ten türemeli); flappy `435` iki kez; jumper `660/560/380/800/14`; breakout `Math.PI / 3`,
  `9` (kürek yarı yüksekliği), `18`, `445/590`, `PADDLE_Y - 30`, `0.35`, tuğla ızgarası `137/150/210/42` ve `3×6`;
  shooter `35` (gemi yarı genişliği), `31/29` (hedef + mermi yarı boyutundan türemeli), satır başına `5`,
  `220/90`, `272/120`, `56×36`, `1.7`, `6×22`; runner `+ 16`; sokoban `430/50/10/22`; stroop `182/220/620/200/90`
  ve `['1','2','3','4']` (`STROOP_COLORS.length`'ten); typing `400`, `200`, `5`; picker düzen sayıları
  (`MiniGame.ts:119, 123-133, 189-191, 218-223, 251-252, 283, 308`, `Menu.ts:14-28`).
- **Açılış ve araçlar:** `src/main.ts:6-7` `3000`, font listesi, `'24px'`; worker'daki `3660`, `?? 30` (09'da).

## Yapılacaklar

- `SCREEN` (genişlik, yükseklik, orta) ve `MARGIN` sabitleri `display.ts`'ten; ortak palet 18'deki `palette.ts`'e,
  oyunlar `hex()` ile kullanır. `text()` da sayı renk alır.
- Her dosyanın düzen ve ayar sabitleri dosyanın başında; birbirinden türeyenler türetilir (yarı boyutlar, hit
  yarıçapları, şerit sayısı).

## Kural

CODING_STANDARDS: İsimler 5 [kesin], Tasarım 1.

## Doğrulama

ESLint `no-magic-numbers` uyarısı kalmaz ve kural `error`'a çekilir. Tarayıcıda her değişen ekran önce/sonra ekran
görüntüsüyle karşılaştırılır; görünüm değişmedi.

Boyut: M (mekanik)

## Comments

### Çözüm

Dört paralel parçada yapıldı (dosyalar ayrık), önce ortak zemin: Mini Oyun renkleri `picker/colors.ts`'te, testlerde
kural kapalı (testteki sayılar beklenen değerlerdir) (`9ba2555`).

#### 27D (1f4ae13, 2aa038b)
27D (Arcade ve kural dosyalı Mini Oyunlar: breakout, crossing, flappy, jumper, runner, shooter, sokoban, stroop, typing): Ekran ortası ve genişliği `display.ts`'teki `WIDTH`'ten, renkler `picker/colors.ts`'ten geliyor. Typing'in YELLOW kopyası ile yazı renkleri DONE/PENDING/WHITE'a, Stroop'un ipucu rengi HINT'e bağlandı; paylaşılmayan renkler dosyanın başında yerel sabit. Birbirinden türeyenler türetildi: Karşıya Geç'in başlangıç sütunu `COLS`'tan, başlangıç satırı ve yol bandı `LANES.length`'ten; tuğla ızgarası FIELD genişliğinden; Uzay Nişancısı'nın hedef sayısı, ilk hedef sütunu ve mermi çıkışı ızgaradan ve yarı boylardan; Stroop'un buton konumları ve cevap tuşları `STROOP_COLORS.length`'ten. Sayı dizileri (kapı boşlukları, platform konumları) eslint-disable yerine nesne dizisine döndü. Breakout'un 60 derecelik en büyük eğimi `Phaser.Math.DegToRad` ile yazıldı. Değerler birebir aynı; tarayıcıda karşılaştırma kullanıcı kararıyla atlandı.
#### 27B (c24d86e, 914544e, f32f9e4)
Online ekranlar, ortak arayüz ve araçlar (27B): display.ts'e ekran kenarı boşlukları (MARGIN, MARGIN_BOTTOM) eklendi. Ayrı bir SCREEN sabiti gerekmedi; ekran ortası `WIDTH / 2` ile yazılıyor. widgets.ts yazı hizalarını (ORIGIN), köşe düğmesi derinliğini (CORNER_DEPTH) ve kutu çerçevesini (BOX_LINE) dışa açıyor. Karartma rengi INK'ten türüyor, Takım renkleri paletteki renkleri kullanıyor, açılıştaki font listesi palette.ts'teki HEAD/BODY. Giriş, Lobi, Geri Bildirim ve roomControls'ün yerleşim sayıları dosya başında öğe başına toplandı; ortalanan kutuların kenarları genişliklerinden türüyor. Sesler MIDI nota adlarıyla bir veri tablosunda. Bot'un aralıkları { min, max } oldu, Worker'da süre birimleri ve çeyreklikler adlandırıldı. RATINGS puan ölçeğinin kendisi olduğu için uyarısı satırında gerekçeyle kapatıldı. Görünüm değerleri birebir korundu; tarayıcıda önce/sonra karşılaştırması kullanıcı kararıyla atlandı.
#### 27C (1041878, 95ac15b, 104d0a1, 2cd5071)
Picker klasöründe (MiniGame, RoundGame, LegCards, iki host, Menu, games ve oyun dosyaları, *Rules.ts, legStart, frameStep, colors.ts) bütün sihirli sayılar dosya başında adlandırıldı; birlikte anlam taşıyanlar tek nesnede (`CARD`, `NOTICE`, `ARROW_GRID`, `PIN_SPIN` gibi) toplandı. Ekran ortası ve kenarları `display.ts`'in `WIDTH` / `HEIGHT`'ından geliyor; ortalanmış ızgaraların sol kenarı, kart içi ölçüler, çubuk uzaması, dilim açısı ve isabet payı türetiliyor. Mini Oyun renkleri `colors.ts`'ten; Stroop ile Renk Kapısının ortak dört rengi için `PAINTS` eklendi. Kural dosyalarındaki sayı dizileri uzunluk sabitinden üretiliyor. MiniGame'deki geçici renk yeniden dışa aktarımı silindi. `text()` string renk almaya devam ediyor (`label()` ile tutarlı, çağıranlar `hex()` geçiriyor).

#### Birleştirme ve kural (ana oturum)

- Parçaların yerel kopyaları tek sabitte: `MS_PER_SECOND` `src/game/time.ts`'te (frameStep, format, Bot, BreakBar,
  RoundIntroView, FeedBroadcaster ayrı ayrı tanımlıyordu); origin `0.5` `widgets.ts`'teki `MIDDLE` ve
  `ORIGIN.leftMiddle` / `ORIGIN.rightMiddle` (13 dosyada yerel kopyası vardı); Stroop'un dört rengi `PAINTS`'ten; tek
  başına oyundaki alt boşluk `display.ts`'teki `MARGIN_BOTTOM`; `ids.ts`'teki 36 tabanı ve rastgele karakter sayısı
  adlandırıldı.
- `@typescript-eslint/no-magic-numbers` artık `error`.
- Bilerek bırakılanlar: nesne alanındaki tween süreleri (anahtar adı onları adlandırıyor, kural işaretlemiyor);
  karakter başına piksel farkı (Maç görünümlerinde 10, Canlı Yayın penceresinde 11) ve soluk alpha farkları (0,35 /
  0,4 / 0,45) adlandırıldı ama eşitlenmedi: eşitlemek görünümü değiştirir.

### Doğrulama

`npm run typecheck` temiz, `npm test` 295/295, `npm run lint` 0 hata (kural `error`). Önce/sonra ekran görüntüsü
karşılaştırması kullanıcı kararıyla atlandı; eşdeğerlik her parçada kod okunarak ve türetilen değerler eski sayılarla
tek tek karşılaştırılarak denetlendi.
