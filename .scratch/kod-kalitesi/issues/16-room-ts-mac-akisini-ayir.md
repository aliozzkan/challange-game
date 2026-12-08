# Room.ts: Maç akışı ve Oda kuralları ağ katmanından ayrılsın

Status: resolved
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

## Comments

### Çözüm

- **Tur sırası saf `MatchClock`'ta** (`online/MatchClock.ts`). Zamanlayıcı dışarıdan verilir (`schedule(ms, run)`);
  Room.ts `setTimeout` verir. Room.ts'in her `broadcast()`'ı sonunda `clock.sync()` çağrılır: süren Tur Tur
  Açılışına ya da Tur Sonuna yeni girdiyse o aşamanın bitişi kurulur (her Turun her aşaması için tek zamanlayıcı;
  anahtar Maç kimliği + Tur + aşama). Zamanlayıcı `RoomState.beginRace/startNextRound(RoundRef)` çağırır; Oda
  değiştiyse `onChange` (= `broadcast`). Karar: zamanlayıcıyı kuran işlemi (startMatch, legDone) Room.ts'in bilmesi
  yerine aşamaya bakan `sync()` seçildi; böylece Room.ts'te "bu işlemden sonra şu zamanlayıcıyı kur" sırası
  (mantıksal bağımlılık) kalmadı. Davranış aynı: Tur Açılışına yalnızca Maç başlangıcı ve Tur Sonu, Tur Sonuna
  yalnızca `completeLeg` götürüyor (`MatchState`'te başka geçiş yok).
- **Tepki kuralı `RoomState.admitReaction(playerId, reaction, now)`**: hazır listede mi, Oyuncu Odada mı ve o an
  Tepki gönderebilir mi (`canReact`), sıklık sınırı (`ReactionGate`, artık RoomState'in alanı). `RoomState.canReact`
  bunun içine girdi ve silindi.
- **Katılma kontrolü**: ad ve Avatar kuralları zaten `RoomState.add`'deydi, cihaz kimliği denetimi issue 08 ile
  `messages.ts`/`isMeasureId`'ye taşınmıştı; Room.ts'te yalnızca bağlantı kaydı kaldı (`join`). Room.ts'teki "Avatar
  mesajı bağlı bir Oyuncudan mı" kontrolü yerine `RoomState.setAvatar` artık Avatar değiştiyse `true` döndürüyor
  (`setProgress` gibi); Room.ts yalnızca o zaman yayıyor.
- **Room.ts** gelen mesajı tek bir `switch` ile (`receive`) durum çağrısına çevirip `broadcast()` ediyor.
- **`Heartbeat`** (`online/Heartbeat.ts`) iki tarafta da kullanılıyor: `watch/heard/forget/stop`, `ping(peer)` ve
  `silent(peer)` fonksiyonları Room.ts'ten. Oda Sahibi katılan her Oyuncuyu, Oyuncu katıldığı anda Oda Sahibini
  izler (eski `if (!joined) return` ile aynı). Fark: Oda Sahibi sesi kesilen Oyuncuya düşürmeden önce son bir ping
  yollamıyor (bağlantı zaten kapatılıyor).
- **`throttle`** `online/throttle.ts`'e taşındı (davranış aynı), aralık zorunlu argüman.
- **`RoomSession`**: Oda Sahibine özel işlemler `owner?: OwnerControls`'a taşındı; katılanlarda hiçbir şey yapmayan
  boş metotlar ve `isOwner` silindi (ikisi aynı bilgiydi). Lobby.ts ve Match.ts `session.owner` kullanıyor.
- **Sabitler**: `PROGRESS_EVERY_MS = 200`, `CODE_LENGTH = 6` (Room.ts), `MAX_ID_LENGTH = 64` (`shared/measure.ts`;
  cihaz regex'i issue 08 ile oraya taşınmıştı).
- **Kapsam dışı bırakılanlar**: `legDone`'daki `legMs` doğrulaması ve `recorder.legTimeReported` yan kanalı ile
  `devices`/`bots` haritaları issue 15'in (Recorder) konusu; dokunulmadı.

### Doğrulama

- Testler (`node:test` `mock.timers`): `tests/MatchClock.test.ts` (Tur Açılışı → yarış, Tur Sonu → yeni Tur Açılışı
  → yarış, Hedef Sayıda Maç Sonu ve yeni Tur yok, aynı aşamada tek zamanlayıcı, Tur Açılışında Lobiye dönülüp yeni Maç
  başlarsa yeni Tur Açılışının tam sürmesi, Lobide zamanlayıcı yok), `tests/Heartbeat.test.ts`,
  `tests/throttle.test.ts`; `tests/RoomState.test.ts`'e `admitReaction` (4 test) ve `setAvatar` dönüşü. Katılma
  kontrolü testleri zaten vardı (`RoomState.add`, `messages.ts`).
- HEAD + yalnızca bu issue'nun dosyalarıyla ayrı bir worktree'de: `npm run typecheck`, `npm test` (224/224),
  `npm run lint` temiz.
- Tarayıcıda (aynı worktree, 8091 portu) Oda Sahibi + `/bots.html` botları:
  - 1. Maç (1'e 1, Hedef Sayı 2): Tur Açılışı 5,0 sn → yarış → Tur Sonu 5,0 sn → 2. Tur … → Maç Sonu (3 Tur).
  - Lobiye dönüp 2. Maç: yeni Maçın Tur Açılışı tam 5 sn, iki Tur, Maç Sonu.
  - 3. Maç (2'ye 2, `kop=1`): Etap ortasında düşen botun Etabını Takım arkadaşı devraldı; iki botu da düşen Takım
    elendi, Maç bitti; düşen botlar birkaç saniye sonra İzleyici olarak geri katıldı.
  - Tepki: art arda iki Tepkiden yalnızca ilki, geçersiz Tepki hiç yayılmadı. Oda Sahibi ve katılan Oyuncunun Avatar
    değişikliği Odaya yansıdı. Oda Sahibinin Lobisinde "+ Takım", "x", "-/+", "Maçı başlat" var; katılanınkinde
    yok ("Takımları Oda Sahibi kuruyor."). Konsolda hata yok.
  - Yapılamayan: Oyuncunun nabzının kesilmesi (sessiz kopma) tarayıcıda denenmedi; yalnızca `Heartbeat` testleriyle.
