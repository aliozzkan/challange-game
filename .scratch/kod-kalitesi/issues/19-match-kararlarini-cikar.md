# Match.ts: karar mantığı saf modüllere çıksın ve test edilsin

Status: needs-triage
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
