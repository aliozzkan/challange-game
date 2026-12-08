# Match.ts aşama görünümlerine bölünsün; Lobi ve Maç ortak kontrolleri paylaşsın

Status: needs-triage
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
