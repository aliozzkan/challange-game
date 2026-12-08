# Room.ts: Maç akışı ve Oda kuralları ağ katmanından ayrılsın

Status: needs-triage
Blocked by: 13

## Neden

- `hostRoom` (`Room.ts:110-263`) ~150 satır: eş kurulumu, ölçüm bağlantısı, Tur zamanlayıcıları (`:170-177`,
  `:188-202`), Tepki kontrolleri (`:180-185`), katılma kontrolleri (cihaz regex'i, varsayılan ad, `:247-256`) ve
  nabız. Maçın çekirdeği olan Tur Sonu → Tur Açılışı → yarış sırası hiç test edilmiyor.
- `RoomSession`'ın Oda Sahibine özel metotları (`Room.ts:51-57, 285-290`) katılanlarda hiçbir şey yapmıyor.
- Nabız iki kez yazılmış (`:224-231`, `:294-309`).
- Ağ katmanı bilmesi gerekmeyen kuralları biliyor; ADR 0001'deki "durum modülleri saf" ayrımı burada bozuluyor.

## Yapılacaklar

- Zamanlı adımlar, bir zamanlayıcı (`schedule(ms, fn)`) ya da `now` alan saf koda taşınır (örneğin
  `MatchClock`). `admitReaction` ve katılma kontrolü saf olarak `RoomState`/`reactions.ts`'e taşınır.
- `Room.ts` yalnızca mesajı durum çağrısına çevirir ve `broadcast()` eder.
- `RoomSession` → ortak arayüz + isteğe bağlı `owner?: OwnerControls`.
- `Heartbeat` sınıfı iki tarafta da kullanılır.
- Sabitler: throttle `200`, kod uzunluğu `6`, cihaz regex'indeki `64`.

## Kural

CODING_STANDARDS: Tasarım 3, Fonksiyonlar 1–2, Nesneler 7–8. Smell: Gereksiz tekrar.

## Doğrulama

- Testler: Tur sırası sahte zamanlayıcıyla (Tur Sonu → Tur Açılışı → yarış süreleri, Maç Sonu), `admitReaction`,
  katılma kontrolü, throttle (`node:test` `mock.timers`).
- Tarayıcıda botlarla iki Maç; bir botun Etap ortasında düşmesi (`flakiness`).

Boyut: L
