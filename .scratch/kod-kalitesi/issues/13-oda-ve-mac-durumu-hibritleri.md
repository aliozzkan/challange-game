# Oda ve Maç durumu: açık alanlar kapansın, Room.ts yalnızca RoomState ile konuşsun

Status: needs-triage
Blocked by: 11

## Neden

- `MatchState.ts:84-91` ve `RoomState.ts:36-39` dışarıdan yazılabilir alanlar açıyor. `RoomState.targetScore`
  yazılabilir olduğu için `setTargetScore`'daki sınır atlanabilir.
- `Room.ts:166,171-174,182,189-198` `state.match.completeLeg/beginRace/startRound/phase/round` zinciriyle Maç
  durumuna uzanıyor; testler de aynısını yapıyor.
- `RoomState`'te "yalnızca Lobide" koruması (`if (this.match) return`) 5 kez yazılmış.
- `MatchState` çağıranın kontrol ettiği şeylere güveniyor: eşit ve boş olmayan Takımlar (`teams[0].members.length`,
  `:104`) yalnızca `startProblem`'de kontrol ediliyor; `pool.length >= legCount` hiç kontrol edilmiyor (değilse
  `games[leg]` `undefined`).
- `playerLeft` (`MatchState.ts:210`) yerine geçeni `firstConnected` olmadan arıyor (bugün zararsız ama tutarsız).
- `snapshot()` her yayında Etap Kralını O(n²) ile yeniden hesaplıyor; `react()` yalnızca `canReact` için tam
  snapshot kuruyor.

## Yapılacaklar

- Alanlar `private` olur, okuma getter'larla yapılır.
- `RoomState`, Maç işlemlerini kendisi sunar (`completeLeg`, `setProgress`, `advance`…); `Room.ts` ve testler
  `state.match`'e uzanmaz.
- `get inLobby`; `MatchState` kurucusu ön koşullarını kendisi denetler (ya da `startProblem` tek kaynak olur ve
  `MatchState` onu çağırır).
- `playerLeft` `firstConnected`'ı kullanır.

## Kural

CODING_STANDARDS: Nesneler 1, 3; Tasarım 6; Anlaşılırlık 5.

## Doğrulama

11'deki testler ve mevcut testler değişmeden geçer (yalnızca iç alanlara uzanan satırlar yeni API'ye geçer).
Tarayıcıda botlarla bir Maç.

Boyut: M
