# Online çekirdek: kimlik ve süre tipleri, bayrak argümanlar

Status: needs-triage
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
