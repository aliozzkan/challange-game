# Oda ve Maç durumu: açık alanlar kapansın, Room.ts yalnızca RoomState ile konuşsun

Status: resolved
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

## Comments

### Çözüm

- **MatchState:** bütün durum alanları `private`; dışarıya yalnızca `id` (readonly), `round` ve `phase` getter'ları
  ve `snapshot()` açık. Kurucu 5 argümandan `MatchSetup` nesnesi + `RandomSources`'a indi
  (`new MatchState({ teams, pool, targetScore, isConnected }, sources)`).
- **Ön koşullar tek kaynakta:** Takım kuralı `teamsProblem(teamSizes)` olarak `MatchState.ts`'e taşındı (en az
  `MIN_TEAMS` Takım, boş Takım yok, eşit sayı). `RoomState.startProblem` onu çağırır; `MatchState` kurucusu da
  çağırır ve sorun varsa hata fırlatır. Havuz Etap sayısından küçükse kurucu hata fırlatır. Bugün havuz 30 Mini
  Oyun, Takım en çok `MAX_TEAM_SIZE` = 6 Oyuncu olduğu için bu yalnızca programcı hatasında tetiklenir; Lobiye yeni
  bir başlama engeli eklenmedi.
- **`playerLeft`** yerine geçeni `firstConnected` ile seçer. Tek fark: bağlı kimse kalmadıysa elenen Takımın
  `runner`'ı ayrılan Oyuncu yerine Etap sırasının ilki olur (Takım zaten elenir; gösterimi etkilemez).
- **Etap Kralı** her `snapshot()`'ta değil, yalnızca `completeLeg`'de yeniden hesaplanır (ilerleme yayınları artık
  O(n²) hesap yapmıyor).
- **RoomState:** `players`, `teams`, `targetScore`, `match` `private`. `get inLobby` "yalnızca Lobide" korumasının
  6 kopyasının yerine geçti. Maç işlemleri RoomState'te: `currentRound`, `matchPhase`, `beginRace(round)`,
  `completeLeg`, `setProgress`, `startNextRound(round)`, `canReact(playerId)`. Kurucu `RoomOwner` nesnesi alır:
  `new RoomState({ id, name, avatar }, sources)` (4 → 2 argüman).
- **Karar: `RoundRef` (`{ match, round }`).** `Room.ts`'teki Tur Açılışı ve Tur Sonu zamanlayıcıları eskiden
  `state.match` nesnesini ve Tur numarasını yakalayıp karşılaştırıyordu (Maç bitip yenisi başlarsa eski
  zamanlayıcı yeni Maçı ilerletmesin diye). Bu karşılaştırma RoomState'e taşındı: zamanlayıcı kurulduğu Turu
  (`currentRound`) verir, `beginRace`/`startNextRound` başka bir Tur için `false` döner. Böylece Room.ts'te
  `state.match` zinciri kalmadı ve sıra bağımlılığı imzada görünüyor.
- **Karar: `canReact`.** `react()` hâlâ tam Maç snapshot'ı kuruyor ama artık Etap Kralını hesaplamadığı için ucuz
  ve Oyuncu başına 1,5 sn'de bir çalışıyor; kuralı ikinci kez yazmamak için `reactions.ts`'teki `canReact`
  kullanılmaya devam ediyor (RoomState.canReact üyelik + bu kural).
- **Testler:** `Feed.test.ts`'teki `state.match!.…` çağrıları RoomState API'sine geçti; `new RoomState(...)`
  çağrıları yeni kurucuya, `fixtures.ts` yeni kurucularına geçti. Yeni testler: RoomState'in Maç işlemleri ve
  eski Tur isteklerinin yok sayılması (7 test), MatchState kurucusunun ön koşulları (2 test).
- `Recorder.ts`'e dokunulmadı (yalnızca snapshot okuyor).

Kapsam dışı (raporlandı, yapılmadı): `RoomState.add(id, name, avatar, bot)` hâlâ 4 argümanlı ve `bot` bayrak
argümanı; testlerde çok sayıda çağıranı olduğu için ayrı bir işte `RoomOwner` benzeri bir nesneye toplanabilir.

### Doğrulama

- `npx tsc --noEmit -p .` ve `npx tsc --noEmit -p tests`: temiz.
- `npm test`: 196/196 geçti (MatchState 37, RoomState 35, Feed 13, Reactions 5, Recorder 16, legs 8). 11'in
  testlerinde değişen satırlar yalnızca `state.match!.…` yazma çağrıları ve kurucu çağrıları.
- ESLint: hata yok (yalnızca mevcut uyarılar); Prettier: temiz.
- Tarayıcı: diğer ajanların değişiklikleri sayfayı etkilemesin diye HEAD kopyası + bu issue'nun 3 dosyası ayrı
  portta (8093) çalıştırıldı. Oda Sahibi + 3 bot, 2'ye 2, Hedef Sayı 2: Tur Açılışı → 5 sn sonra yarış, Devir,
  Tur Sonu → Tur 2 Tur Açılışı → yarış → Maç Sonu (Mavi 2-0), Etap Kralı hesaplandı; Tepki yayıldı; `endMatch`
  sonrası Lobide Takım eklenebildi. Panel görünürken belge `hidden` olduğu için oyun döngüsü sahte zaman
  damgasıyla (`loop.sleep` + `stepLimitFPS`) sürüldü; Oda Sahibinin Etapları `session.completeLeg` ile bitirildi.
