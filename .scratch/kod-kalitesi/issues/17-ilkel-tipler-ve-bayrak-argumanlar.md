# Online çekirdek: kimlik ve süre tipleri, bayrak argümanlar

Status: resolved
Blocked by: 13

## Neden

- İlkel tip takıntısı: `scores: Record<number, number>` (`MatchState.ts:56-57, 88`) CODING_STANDARDS'taki örneğin ta
  kendisi. Ayrıca `running: Map<number, Running>` (`Recorder.ts:27`), `devices: Map<string, string>`
  (`Room.ts:119`); Oyuncu kimliği, süre, Tepki ve Avatar her yerde çıplak `string`/`number`.
- Bayrak argümanlar:
  - [kesin] `Measure.send(records, { closing })` (`Measure.ts:34-40`) `sendBeacon` ile `fetch` arasında seçiyor.
  - `RoomState.add(id, name, avatar, bot = false)` (`RoomState.ts:54`): 4 argüman + bayrak.
  - `LiveFeed.hangUp(viewer, only?)`.
- Çıplak sayılar: Hedef Sayı sınırları `1`/`20`, varsayılan `5`, isim uzunluğu `12` (Home.ts:72'de de); `LiveFeed.ts:129`
  `LINGER_MS + 1000`; `sound.ts` zarf sayıları `0.005`, `0.7`, `0.02` ve `:72` `600`.

## Yapılacaklar

- Tek yerde tip takma adları: `TeamId`, `PlayerId`, `Score`, `Ms` (ve gerekirse `Reaction`, `AvatarIndex`).
- `send` + `sendOnClose`; `add(request: JoinRequest)`; `hangUp` iki fonksiyona.
- `MAX_NAME_LENGTH`, Hedef Sayı sınırları ve diğer sabitler adlandırılır; `Home.ts` aynı sabiti kullanır.

## Kural

CODING_STANDARDS: Anlaşılırlık 4, Fonksiyonlar 4, 6 [kesin], İsimler 5 [kesin].

## Doğrulama

`tsc` ve testler; tarayıcıda Oda kur, Maç oyna, sekmeyi kapat (`sendOnClose`).

Boyut: M (mekanik)

## Comments

### Çözüm

- **Tip takma adları tek yerde:** yeni saf modül `online/domain.ts`: `TeamId`, `PlayerId`, `Score`, `Ms`,
  `AvatarIndex`, `ReactionIndex`. Online çekirdekte kullanılıyor: `MatchState` (`TeamRace`, `LegRecord`,
  `MatchSnapshot.scores: Record<TeamId, Score>`, `MatchSetup`, süre sabitleri), `RoomState` (`Player`, `Team`,
  metot parametreleri, `admitReaction ... reaction is ReactionIndex`), `Recorder` (`running: Map<TeamId, Running>`,
  `now: Ms`), `Room.ts` (`RoomSession`, `OwnerControls`, `connections`/`devices: Map<PlayerId, …>`), `messages.ts`,
  `reactions.ts`, `avatars.ts` (`isAvatar`), `Heartbeat`, `MatchClock`, `throttle`. Tipin söylediğini tekrar eden
  yorumlar silindi (`Takım id'si → Sayı`, `Takım id'si → oynanan Etap`, `now: epoch milisaniye`).
- **`Measure.send` + `sendOnClose`:** `{ closing }` bayrağı kalktı. İkisi de paket gövdelerini ortak `packets()`'ten
  alıyor (sözleşme uyarısı, Worker adresi yoksa konsola yazma, `MAX_BATCH`'lik bölme); `sendOnClose` önce
  `sendBeacon` dener, olmazsa `fetch`'e düşer (eski davranış). `Room.ts`'teki Oda Sahibi `shutdown`'ı `sendOnClose`
  çağırıyor.
- **`RoomState.add(request: JoinRequest)`:** `JoinRequest = { id, name, avatar?, bot? }` (4 argüman + `bot` bayrağı
  yerine). `Room.ts`'in `join`'i ve testlerdeki bütün çağıranlar (`RoomState`, `Recorder`, `Feed` testleri,
  `fixtures.ts`) güncellendi. `bot` artık davranış seçen bir argüman değil, isteğin bir alanı.
- **Sabitler:** `Home.ts` ad girişi `RoomState`'teki `MAX_NAME_LENGTH`'i kullanıyor; Lobinin varsayılan Hedef Sayısı
  `DEFAULT_TARGET_SCORE` (RoomState); `sound.ts`: `ATTACK_SEC`, `SUSTAIN_PART`, `STOP_AFTER_SEC`, `NOTE_PART`,
  `TITLE_BLINK_MS`.

Zaten yapılmış olduğu için atlananlar:

- Hedef Sayı sınırları `1`/`20`: issue 08 ile `src/shared/limits.ts`'te (`MIN/MAX_TARGET_SCORE`).
- `MAX_NAME_LENGTH`: issue 06 ile RoomState'te vardı; yalnızca Home.ts'teki `12` kalmıştı.
- `LiveFeed.ts`'teki `LINGER_MS + 1000`: issue 22'nin (commit'lenmemiş) çalışmasında `FeedViewer.ts`'te
  `PREVIOUS_KEPT_MS` olarak adlandırılmış görünüyor; dokunulmadı.
- `LiveFeed.hangUp(viewer, only?)`: kapsam dışı, issue 22 yapıyor.

Kararlar ve sapmalar:

- `Reaction` yerine `ReactionIndex`: `AvatarIndex` ile tutarlı ve değerin Tepkinin kendisi değil `REACTIONS`'taki
  sırası olduğunu söylüyor.
- `Score` adı issue'dan ve `targetScore`/`scores` alanlarından; GLOSSARY'de Sayının İngilizce adı `Point`. Alanlar
  zaten `score` dediği için tip de `Score` kaldı.
- `Ms` hem süre hem epoch anı (`now`, `since`) için; ayrı bir `Timestamp` tipi bugün ayrım kazandırmıyor.
- Ağdan gelen, henüz doğrulanmamış değerler (`ToOwner`'daki `avatar`, `react`) `number` kaldı: doğrulanmamış bir
  sayıya `AvatarIndex` demek yanıltıcı olurdu. Oda Sahibinin süzüp yaydığı Tepki (`ToPlayer.reaction`) `ReactionIndex`.
- Takma adlar yapısal olarak `number`/`string` olduğundan diğer ajanların dosyalarına (`Match.ts`, `Lobby.ts`,
  `Scoreboard.ts`, `RaceStrip.ts`, `LiveFeed.ts`, `feed.ts`, `FeedWindow.ts`, `legs.ts`, Mini Oyunlar) ve
  Worker'la paylaşılan `src/shared/measure.ts` sözleşmesine yayılmadı. Cihaz kimliği için ayrı tip açılmadı.

### Doğrulama

- `npm run typecheck` temiz; `npm test` 295/295 geçti (değişen testler yalnızca `add` çağrıları); `npm run lint`
  0 hata (yalnızca mevcut uyarılar), Prettier temiz.
- Tarayıcıda doğrulama (Oda kur, Maç oyna, sekmeyi kapatınca `sendOnClose`) kullanıcı kararıyla atlandı; yeni test
  de kullanıcı kararıyla yazılmadı. `Measure.ts` `import.meta.env` okuduğu için `node --test` ile yüklenemiyor;
  `sendOnClose` yalnızca tip denetimiyle doğrulandı.
