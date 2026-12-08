# Match.ts: karar mantığı saf modüllere çıksın ve test edilsin

Status: resolved
Blocked by: 14, 18

`Match.ts` en sık değişen dosya (10 commit), 751 satır ve hiç testi yok. Bölünmeden (21) önce kararlarının
testle sabitlenmesi gerekiyor.

## Neden

- Cihaz belleği 9 modül düzeyi globalde (`Match.ts:50-67`: `finishedLeg`, `pendingNotice`, `cued`, `seenPhase`,
  `animatedRounds`, `finalRoundShown`, `raceStart`, `played`, `askedFeedback`) ve çizim kodunun içinde değişiyor:
  `drawBoard` (`:405-406`), `buildRoundOver` zamanlayıcısı `finalRoundShown`'ı değiştirip `stage()`'i etkiliyor
  (`:643`), `buildMatchOver` ses çalıp geri bildirim penceresini zamanlıyor (`:678`, `:694-705`).
- Önbellek anahtarları farklı sıralarla elle kuruluyor: `stage:id:round` (`:226`) ve `id:round:phase` (`:261,:263`),
  `previous.startsWith('roundIntro:')` (`:233`), `roundOver:${id}:${round-1}` (`:429`); `:109` `legToken`
  biçimini elle kopyalıyor.
- Karar mantığı çizime karışık: `drawMyStatusBand` (`:611-625`), Maç Sonu başlık/detay (`:668-677`), podyum sırası
  (`:711-713`, Scoreboard'un `order`'ından farklı kural: kazanan birinde ilk, diğerinde değil), yarış hücre ve
  pencere boyutları (`:535-549`).
- Oda aramaları tekrar: `players.find(p => p.id === …)` 9 kez (Match, FeedWindow, RaceStrip, Scoreboard, Lobby);
  `teams.find(…)?.name ?? '?'` 3 kez; `races.find(teamId)?.out` 3 kez; `this.session.room.…` Match'te 17 kez.
- Küçükler: `:584` `current ? INK : done ? INK : MUTED` (`current || done`), `:569` iç içe ternary, `:314` olumsuz
  bileşik koşul, `isLastLeg`/`nextLeg` sınırları (`:95,:104,:109`) dağınık; `Match.dirty` (Lobi'deki gibi
  `needsRedraw` olmalı).

## Yapılacaklar

- `matchCards.ts` (saf): `legResultCard`, `roundEndCard`, `short`; Etap anahtarı 07'deki modülden.
- `MatchScreenMemory` (saf, enjekte edilir): 9 globalin yerini alır; `stage(match, now)`, `cues(match, myTeam)`,
  `countdownFor(leg)`, `markLegFinished`; anahtarlar `ViewKey { stage, matchId, round }` değer nesnesiyle.
  Görünümler yalnızca çizer.
- Saf metin/düzen yardımcıları: `statusText`, `matchOverSummary`, `standings` (Scoreboard ile ortak), `racingLayout`.
- Oda arama yardımcıları `RoomState`/`MatchState` yanında: `playerById`, `teamName`, `teamOf`, `isTeamOut`.
- Küçük netlik düzeltmeleri.

## Kural

CODING_STANDARDS: Fonksiyonlar 2, 5; Tasarım 3, 5, 6; Anlaşılırlık 2–4, 6. Smell: Anlaşılmazlık.

## Doğrulama

- `MatchScreenMemory` testleri: BAŞLA yalnızca Tur Açılışı → yarış geçişinde; Tur ve Maç sesi bir kez; Final Turu
  kartı Maç Sonundan önce; ilk Etap koşanlarına ikinci geri sayım yok; geri bildirim Maç başına bir kez.
- `matchCards`, `standings`, `statusText`, `matchOverSummary` testleri.
- Tarayıcıda botlarla iki Maç; Oyuncu olarak da bir Etap oynanır.

Boyut: M

## Comments

### Çözüm

Yeni saf modüller (hepsi `node --test` ile yükleniyor; Phaser, `sound.ts`, `MiniGame.ts` import etmiyor):

- `online/MatchScreenMemory.ts`: dokuz modül globalinin (`finishedLeg`, `pendingNotice`, `cued`, `seenPhase`,
  `animatedRounds`, `finalRoundShown`, `raceStart`, `played`, `askedFeedback`) yerine tek sınıf. `Match` sahnesi onu
  yapıcıdan alır (varsayılan: yeni bir bellek; Phaser sahne nesnesini oyun boyunca bir kez kurduğu için bellek
  sahnenin her açılışında aynı kalır, globallerle aynı ömür). Arayüz: `stage(match, now)`, `cues(match, me, now)`,
  `legToPlay(match, myId)`, `startLeg(match, leg)`, `finishLeg(token, result)`, `takeRoundPointsAnimation(match)`,
  `takeFeedbackGames(matchId)`. Üç "bir kez" kümesi (`cued`, `animatedRounds`, `askedFeedback`) tek bir `once`
  kümesinde. Görünüm anahtarı `ViewKey { stage, matchId, round }` değer nesnesi (`viewKeyOf`, `sameView`,
  `followsRoundEnd`); elle kurulan `stage:id:round`, `id:round:phase`, `startsWith('roundIntro:')` ve
  `roundOver:${id}:${round-1}` dizeleri kalktı.
- `online/matchCards.ts`: `legResultCard`, `roundEndCard`, `short` ve kart süreleri. `isLastLeg`/`nextLeg` sınırları
  tek yerde. `roundEndCard` "diğer Takımlar ayrıldı" sonucunu artık `endReason`'dan çıkarıyor (14'ün notu).
- `online/matchText.ts`: `statusBand` (yarıştaki bant yazısı ve rengi), `matchOverSummary` (Maç sonu başlığı, açıklama,
  renk), `SPECTATOR_TEXT`. Mini Oyun adı `GameName` fonksiyonuyla verilir (`games.ts` Phaser sahnelerini yüklüyor).
- `online/matchLayout.ts`: Maç ekranının sabit düzeni (`AREA_X`, `BAND_Y`, `BOARD` …, Match.ts'ten taşındı) ve
  `racingLayout` (sütun genişliği, Etap hücresi, Canlı Yayın alanı, `columnX`, `legY`).
- `online/standings.ts`: `standings` (Skor Tablosu sırası; Scoreboard'un `order`'ı) ve `podium` (Maçı alan önce).
- `online/roomLookup.ts`: `playerById`, `teamName`, `teamOf`, `isTeamOut`, `matchTeamIds`. Koordinatörün isteğiyle
  RoomState.ts'e değil ayrı modüle kondu (başka bir ajan RoomState'i değiştiriyordu).
- `legs.ts`: `currentLeg(match, playerId)` (Oyuncunun o an oynadığı Etap; `isRunning` ve `legToPlayNow` bunu
  kullanıyor) ve `playerOfLeg(match, race, leg)` (yarış panosundaki iç içe ternary). `exit`'teki `stillMine` artık
  `currentLeg(...)?.token === token` (07'nin notu: `!out` eksikti).

`Match.ts` yalnızca çiziyor: sesler `memory.cues` → `playCue`; Final Turunun bitişi `buildRoundOver` zamanlayıcısı
yerine `memory.stage`; Maç sesi `buildMatchOver` yerine `cues` (görünüm değişince de `cue()` çağrılıyor); Geri Bildirim
`takeFeedbackGames`. Küçükler: `dirty` → `needsRedraw`, `current ? INK : done ? INK : MUTED` → `current || done`,
`600` → `ROUND_POINTS_AFTER_MS`, `this.session.room.…` aramaları `roomLookup`'a. `Scoreboard.ts`, `RaceStrip.ts`,
`Lobby.ts` aramaları `roomLookup`'a geçti.

Issue'dan sapmalar ve kararlar:

- `countdownFor(leg)` + `markLegFinished` yerine `startLeg(match, leg)` → `{ countdownMs, notice }` ve
  `finishLeg(token, result)` → hemen gösterilecek kart. Mini Oyunun açılışı (geri sayım, taşınan kart, Geri Bildirim
  için oynanan Mini Oyun) tek olay; çağıranın üç çağrıyı sırayla yapması gerekmiyor.
- `cues` `now` da alıyor: Hedef Sayıyla biten Maçın sesi Final Turu gösterildikten sonra çalar, bunu bilmek için.
- `statusText` yerine `statusBand` (yazı + bant rengi için Takım): ikisi aynı "bu Oyuncunun yarışı" aramasından çıkıyor.
- Yarış başlarken "o an Etap oynayanlar" kümesi yerine bu Oyuncunun o anki Etabının anahtarı saklanıyor; geri sayımsız
  açılış koşulu (`race.leg === 0`, aynı Maç ve Tur, yarış başlarken koşan) ile eşdeğer.
- Podyum ile Skor Tablosu sırası farkı korundu: podyumda Maçı alan Takım birinci (diğer Takımlar ayrıldıysa Sayısı az
  olabilir), Skor Tablosu yalnızca Sayıya bakar. Birleştirmek ürün kararı; `podium`'un yorumunda yazıyor.
- `roundEndCard`'ın "Tur bitti!" dalı silindi: Tur Sonunda her zaman Turu alan bir Takım var, dal ulaşılamazdı.
- BAŞLA sesindeki `once` kalktı: geçiş (Tur Açılışı → yarış, aynı Tur) her Tur için bir kez görülebilir.

Bilinen küçük davranış farkı: Final Turunun süresi eskiden Phaser'ın sahne saatiyle (sekme gizliyken durur) sayılıyordu,
şimdi duvar saatiyle (`Date.now()`, ilk gösterildiği andan). Sekme açıkken aynı; Final Turu sırasında sekme gizlenip
geri gelinirse Maç sonu hemen açılır. Ara çubuğu zaten duvar saatiyle sayıyordu; şimdi ikisi aynı anda biter.

Kapsam dışı bırakılanlar:

- `FeedWindow.ts` ve `feed.ts`'teki `players.find`/`races.find(...).out` aramaları (koordinatörün isteğiyle; 22 o
  dosyalarda çalışıyordu). 21 ya da sonraki bir iş `roomLookup`'a geçirebilir.
- `RaceStrip.ts`'teki iç içe ternary (`race.out ? MUTED : mine ? ACCENT : INK`) ve 120'yi aşan eski yorum satırları
  (`Match.ts` 2, 377, 602, 738; `RaceStrip.ts` 31) dokunulmadı.
- Bayrak argümanlar (`build(…, fromRoundIntro)`, `buildRacing(match, started)`, `buildRoundOver(match, final)`) ve
  aşama `switch`'leri 21'in konusu.

### Doğrulama

- Koordinatör kullanıcı kararını iletmeden önce yazılan testler (kaldılar): `tests/MatchScreenMemory.test.ts` (19:
  BAŞLA yalnızca Tur Açılışı → yarış geçişinde, Tur ve Maç sesi bir kez, Final Turu Maç sonundan önce ve süresi ilk
  gösterilişten, ilk Etap koşanına ikinci geri sayım yok, Devir olmadıysa kart sonraki Etabın geri sayımında, Geri
  Bildirim Maç başına bir kez, Sayı animasyonu Tur başına bir kez, ara çubuğu sürekliliği), `matchCards` (9),
  `matchText` (9), `standings` (3), `matchLayout` (3), `roomLookup` (5), `legs` (+4). Üç karar mutasyonla denendi
  (Final Turu beklemesi, geri sayım koşulu, BAŞLA geçişi): her biri bozulunca ilgili test kırmızı.
- HEAD + yalnızca bu issue'nun dosyalarıyla ayrı bir worktree'de: `npm run typecheck` temiz, `npm test` geçti,
  `npm run lint` 0 hata (Match.ts uyarıları 218 → 210).
- Tarayıcıda doğrulama (botlarla iki Maç, Oyuncu olarak bir Etap) kullanıcı kararıyla atlandı. Eşdeğerlik kodu
  okuyarak denetlendi.
