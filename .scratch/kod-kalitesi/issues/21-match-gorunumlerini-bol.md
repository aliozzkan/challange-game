# Match.ts aşama görünümlerine bölünsün; Lobi ve Maç ortak kontrolleri paylaşsın

Status: resolved
Blocked by: 19

## Neden

- Aşama kontrolleri dosyaya dağılmış: `build` (`:384-387`, eksiksiz olmayan else zinciri), `startBreak`
  (`:420-432`), `drawBreak` (`:436`), `drawBoard` (`:405`), `update` (`:239,:244`), `roundText` (`:382`). Yeni bir
  aşama 6 yeri değiştirmeyi gerektiriyor.
- [kesin] Bayrak argümanlar: `build(…, fromRoundIntro)`, `buildRacing(match, started)` (çağıranın verdiğinden farklı
  adla), `buildRoundOver(match, final)`.
- `Match`, ~20 alanla koordinasyon, Etap başlatma (`playLeg`/`MatchRun`), ara çubuğu (6 `break*` alanı) ve bütün
  görünümleri tek sınıfta tutuyor.
- Lobi ve Maç aynı oda-sahne kurulumunu tekrar ediyor (`Match.ts:174-216`, `Lobby.ts:61-81`): 1–6 Tepki tuşları,
  ESC, ESC etiketi, `soundButton(20, 752)`, `reactionBar(1004 - 163, 718)` (163 çubuğun yarı genişliği, iki yerde
  elle), `onClosed`/`onReaction` bağlantıları. Sahneler tek geri çağırma yuvalarını ele geçiriyor
  (`session.onChange`, `feed.onChange`, `onViewers`, `onReaction`, `playLeg` `:308-309`).
- Maç ile Canlı Yayın penceresi birbirine bağlı: Maç pencerenin düzenini hesaplıyor (`session.feed.target`,
  `offersOpen()`, `FEED_MIN_H/OPEN_H`, `:543-549`, gereksiz bir `phase === 'racing'`); `place()`'in `update()` ve
  `reactionSpot()`'tan önce çağrılması gerekiyor.
- Bilinenler: "Sırada ne var" bloğu (`:640-646`); `Lobby.drawAvatarPicker` ve `Home.drawAvatarPicker` neredeyse
  aynı (ve Home'daki aslında avatarı çizmiyor).

## Yapılacaklar

- `Record<Stage, StageView>` (eksiksiz): her görünümde `draw`, `redrawsOnChange`, isteğe bağlı ara çubuğu etiketi ve
  süresi. `buildRoundOver` + `buildFinalRound`; BAŞLA ayrı bir `playGoBanner()`.
- `BreakBar` ve `LegLauncher` sınıfları; `Match` ince bir koordinatör kalır.
- `roomControls(scene, session, onReact)` yardımcısı; isteğe bağlı olarak `session.subscribe()` → abonelikten çıkma
  fonksiyonu.
- `feedWindow.layout(area): usedHeight`.
- Ortak `avatarPicker` bileşeni.

## Kural

CODING_STANDARDS: Tasarım 2, Fonksiyonlar 6 [kesin], Nesneler 4–6, Anlaşılırlık 5. Smell: Gereksiz tekrar.

## Doğrulama

- 19'daki testler değişmeden geçer.
- Tarayıcıda botlarla iki Maç; her aşama ve geçiş (Tur Açılışı, yarış, Tur Sonu, Final Turu, Maç Sonu) ekran görüntüsüyle
  önce/sonra karşılaştırılır. Lobi ve Maçta 1–6 Tepki ve ESC.

Boyut: L

## Comments

### Çözüm

Dört commit (davranışı değiştirmeyen bölme; kod okunarak eşdeğerlik denetlendi):

1. **Ortak Oda kontrolleri ve Avatar seçici.** `roomControls(scene, session, showReaction)` (`roomControls.ts`): ses
   düğmesi, ESC ve etiketi, Tepki çubuğu, 1–6 tuşları, `onClosed`/`onReaction` bağlantıları; Tepki çubuğunu döner
   (Maç onu Tepki gönderemeyen Oyuncudan gizler, Lobi Avatarı olmayan gönderenin Tepkisini onun üstünde gösterir).
   Tepki iki ekranda da `canReact`'e bakıyor (Lobide Maç yok, her zaman izinli: davranış aynı). Çubuğun yeri
   `widgets.ts`'teki `REACTION_BAR_WIDTH`'ten (163 elle yazılmıyor). `AvatarPicker` (`AvatarPicker.ts`): ortada Avatar,
   iki yanında kalıcı oklar; oklar `onStep(-1 | 1)` çağırır, Avatarı çağıran `show(index, frame)` ile çizer. Giriş
   ekranı ve Lobi kullanıyor; döngüsel sıra `avatars.ts`'te `nextAvatar`. Home'daki `drawAvatarPicker` artık Avatarı da
   çiziyor (seçici bir bütün).
2. **Canlı Yayın penceresi kendi düzenini hesaplıyor.** `FeedWindow.minHeight()` (sütunların üstünde ayrılacak en az
   yükseklik: pencere, "aç" düğmesi ya da 0) ve `FeedWindow.layout(area)`. `FEED_MIN_H`, `FEED_OPEN_H`, `fitFeed`,
   `offersOpen` artık dışa açık değil; Maçtaki gereksiz `phase === 'racing'` kalktı. Her görünümdeki `place(null)`
   kalktı: pencere yarış dışında zaten çizilmiyor (`feedView` null), Tepki yeri izlenen yokken verilmiyor; böylece
   "place, update'ten önce çağrılmalı" sırası kalmadı. `FeedWindow.ts`/`feed.ts`'teki `players.find` ve
   `races.find(...).out` aramaları `playerById`/`teamOf`/`isTeamOut`'a geçti (`feed.ts`'teki iki `races.find` Oyuncu
   değil yarış araması, `roomLookup`'ta karşılığı yok; kaldı).
3. **`BreakBar`, `LegLauncher`, `MatchBoard`.** Ara çubuğunun 6 alanı `BreakBar`'da (`start({ label, total })`,
   `draw(endsAt)`); Etabın açılışı `LegLauncher.play(match, leg)` (kod aynen taşındı); Skor Tablosu ve çizim anahtarı
   `MatchBoard`'da (`draw`, Tur Sonu için `drawRoundEnd`, `spotOf`). `killTweens` `transitions.ts`'e.
4. **Aşama görünümleri.** `StageView` sözleşmesi (`title`, `draw`, `redrawsOnChange`, `addsRoundPoints`, isteğe bağlı
   `opened(previous)` ve `breakBar(match, previous)`), `Match.views: Record<Stage, StageView>` (eksiksiz; yeni aşama
   tek bir görünüm sınıfı ister). Görünümler kendi dosyalarında: `RoundIntroView`, `RacingView`, `RoundEndView`
   (`RoundOverView` + `FinalRoundView`, ortak Turu alan Takım ve son Etabı bitiren), `MatchOverView`. Ortak çizim alanı
   `StageCanvas` (`keep`, `later`, `band`, `spots`, `clear`). Bayrak argümanlar kalktı: `build(…, fromRoundIntro)` ve
   `buildRacing(match, started)` yerine `RacingView.opened(previous)` → `playGoBanner()`; `buildRoundOver(match, final)`
   yerine iki görünüm ("Sırada ne var" her birinde tek satır). Ara çubuğunun etiketi ve süresi görünümün `breakBar`'ında;
   Skor Tablosundaki Sayı animasyonu `addsRoundPoints`; başlık `title`. Geri Bildirim düğmesi gizli kurulup her karede
   `stage === 'matchOver'` ile açılmak yerine Maç sonu görünümünde kuruluyor (Maç sonu sahnede bir kez çizilir).
   `Match.ts` 761 → ~180 satır, 13 alan; yalnızca koordinasyon (görünüm seçimi, Skor Tablosu, ara çubuğu, sesler,
   Tepki, Etap açılışı).

Issue'dan sapmalar ve kararlar:

- `feedWindow.layout(area): usedHeight` yerine `minHeight()` + `layout(area)`: sütunlar yalnızca pencerenin en az
  yüksekliği sığmıyorsa kısalıyor, pencere de sütunlardan kalan alanı dolduruyor. Tek çağrı bu iki adımlı düzeni
  bozardı (ya pencere ya sütunlar büyürdü).
- `session.subscribe()` (isteğe bağlıydı) yapılmadı: `RoomSession` arayüzünü ve Room.ts'i değiştirir; sahneler hâlâ
  tek geri çağırma yuvalarını atıyor, ama `onClosed`/`onReaction` artık tek yerde (`roomControls`).
- `AvatarPicker` Avatarı kendisi değiştirmiyor ve kaydetmiyor: Lobide çizilen Avatar Oda Sahibinin yaydığı, Giriş
  ekranında bağlanırken seçim kilitli. `nextAvatar` + `saveAvatar` iki çağıranda birer satır.
- Oklar kalıcı (Giriş ekranında tıklanan düğme kendi tıklama olayında silinmesin); Lobide kutu, başlık ve oklar
  `create`'te bir kez, Avatar her yenilemede çiziliyor. Oyuncu Odada yoksa (bir anlığına) eskiden kutu hiç çizilmezdi,
  şimdi kutu ve oklar duruyor.
- Lobinin Tepki çubuğu da Maçtaki gibi 20 derinlikte (görünümlerin üstünde); Lobide üstüne binen bir şey yok.

Kapsam dışı görülenler:

- `RacingView`'daki `current` koşulunda `match.phase === 'racing'` yarış görünümünde hep doğru (eskiden de vardı;
  dokunulmadı).
- Görünüm dosyalarındaki sihirli sayılar (koordinatlar, boyutlar) olduğu gibi taşındı (lint uyarısı olarak
  kalıyorlar).

### Doğrulama

- Her commit için HEAD + yalnızca o commit'in dosyalarıyla ayrı bir worktree'de: `npm run typecheck` temiz, `npm test`
  295/295 (19'un testleri değişmeden), `npm run lint` 0 hata.
- Tarayıcıda botlarla iki Maç, aşama geçişlerinin ekran görüntüsüyle karşılaştırılması ve Lobi/Maçta 1–6 Tepki ve ESC
  kullanıcı kararıyla atlandı. Eşdeğerlik kodu okuyarak denetlendi (çizim sırası, derinlikler, zamanlayıcılar, BAŞLA
  koşulu, ara çubuğu toplam süresi, Sayı animasyonunun tüketilme anı).

