# Oda bağlantısının açılış ve kapanış hataları

Status: resolved
Blocked by: -

## Neden

Hepsi BUG? (doğrulanmalı):

- **Bilerek çıkınca "Oda Sahibi ayrıldı" bildirimi:** katılan tarafta `leave()` (`Room.ts:281`) oturumu kapalı
  işaretlemiyor. `peer.destroy()` bağlantının `close` olayını tetikler, o da `onClosed('Oda Sahibi ayrıldı…')`
  çağırır (`:296-303`). Bu yüzden her çağıran önce `onClosed`'u boşaltmak zorunda: `Lobby.ts:76`, `Match.ts:207`,
  `Bot.ts:85`.
- **Biriken dinleyiciler:** `pagehide` dinleyicileri (`Room.ts:261,335`) hiç kaldırılmıyor; her yeni oturumda
  bir tane daha ekleniyor.
- **Yeniden katılan Oyuncu düşüyor:** `drop()` peer id ile çalışıyor (`Room.ts:252,258`). Bir Oyuncu yeniden
  katılırsa eski bağlantısının `close` olayı yeni bağlantıyı düşürür.
- **Doğrulanmayan mesajlar:** mesajlar `raw as ToOwner` / `ToPlayer` ile tipleniyor (`Room.ts:236,327`).
  `null` bir mesaj hata fırlatıyor; katılan taraf bilmediği bir mesaj türünü `state` sayıyor.
- **Dolu Oda:** `RoomState.add` (`RoomState.ts:55-56`) "Oda dolu mu" kontrolünü "Oyuncu zaten Odada mı"
  kontrolünden önce yapıyor; dolu bir Odada aynı Oyuncunun tekrar `join`'i reddediliyor.
- **Oda Sahibinin adı:** `Room.ts:113` Oda Sahibinin adını `trim() || 'Oda Sahibi'` ile geçiriyor; diğer
  Oyunculara uygulanan 12 karakter sınırı uygulanmıyor.

## Yapılacaklar

- Sessiz bir `shutdown()` çıkarılır. `leave()` onu çağırır; `close(reason)` = `shutdown()` + bildirim. Çağıranlar
  artık `onClosed`'u boşaltmaz.
- `pagehide` dinleyicisi `shutdown()`'da kaldırılır.
- `drop()` peer id yerine bağlantı nesnesiyle eşleşir.
- Gelen mesajlar küçük bir saf fonksiyonla doğrulanır (`parseToOwner`, `parseToPlayer`); bilinmeyen tür yok sayılır.
- `RoomState.add`'de kontrollerin sırası düzeltilir; Oda Sahibinin adı da aynı isim kuralından geçer.

## Kural

CODING_STANDARDS: Anlaşılırlık 5 (mantıksal bağımlılık), Genel 4.

## Doğrulama

- Testler: `RoomState.add` (dolu Odada tekrar katılım, Oda Sahibi adının kırpılması), mesaj doğrulama fonksiyonları.
- Elle: Lobiden ESC ile çık → bildirim yok. Aynı sekmede iki kez Oda kur/çık → `pagehide` dinleyici sayısı artmıyor
  (DevTools `getEventListeners(window)`). Bot sayfasından bir botu durdurup yeniden başlat → yeni bağlantı düşmüyor.

Boyut: S–M

## Comments

### Çözüm

Her BUG? maddesi ayrı ayrı doğrulandı:

- **Bilerek çıkınca "Oda Sahibi ayrıldı" bildirimi — doğrulandı (kod okuma, PeerJS 1.5.5 kaynağı).**
  `peer.destroy()` → `_cleanup()` → `DataConnection.close()` → `emit("close")` eşzamanlı çalışıyor; katılan tarafın
  `leave()`'i `closed` işaretlemediği için `close('Oda Sahibi ayrıldı…')` → `onClosed` çağrılıyordu. Düzeltme:
  `joinRoom`'da sessiz `shutdown()` (closed işaretler, nabzı durdurur, `pagehide` dinleyicisini kaldırır, yayını ve
  peer'ı kapatır); `close(reason)` = `shutdown()` + bildirim; `leave()` ve `fail()` `shutdown()` çağırır. Oda
  Sahibinin `close`'u zaten sessizdi, adı `shutdown` oldu. `Lobby.ts`, `Match.ts` ve `Bot.ts` artık `onClosed`'u
  boşaltmıyor (Bot'taki açıklama yorumu da gereksizleşti). `RoomSession.onClosed`/`leave` sözleşmesi `/** */` ile
  yazıldı. `Match.ts`'deki `playLeg`'in `onClosed`'u yakalaması boşaltma değil, olduğu gibi kaldı.
- **Biriken `pagehide` dinleyicileri — doğrulandı (kod okuma).** Oda Sahibinde `close`, katılanda adsız bir arrow
  eklenip hiç kaldırılmıyordu. Artık iki rolde de `shutdown()` dinleyicidir ve kendini kaldırır.
- **Yeniden katılan Oyuncu düşüyor — doğrulanmadı, düzeltilmedi.** `joinRoom` her katılışta `openPeer()` ile
  kimliksiz `new Peer()` açıyor; PeerJS sunucusu her seferinde yeni bir rastgele kimlik veriyor (Bot'un
  `dropAndRejoin`'i de "yeni biri olarak" döner). Eski bağlantının `close`'u eski kimliği düşürür, yeni bağlantıya
  dokunmaz. Aynı peer'dan ikinci bir Oda bağlantısı açan bir istemci kodu yok (Canlı Yayın bağlantıları
  `isFeedConnection` ile ayrılıyor). Tarayıcıda da yeniden üretilmedi (Doğrulama'ya bakın). `drop()` peer id ile
  kaldı; ileride aynı kimlikle yeniden bağlanma eklenirse bağlantı nesnesiyle eşleştirilmeli.
- **Doğrulanmayan mesajlar — doğrulandı (kod okuma).** `raw as ToOwner` sonrası `message.type` `null`'da
  TypeError fırlatıyor; katılan taraf `ping`/`rejected`/`reaction` dışındaki her şeyi `state` sayıp
  `session.room = message.room` yapıyordu. Düzeltme: yeni saf modül `online/messages.ts`; `ToOwner`/`ToPlayer` tipleri
  oraya taşındı, `parseToOwner`/`parseToPlayer` mesaj değilse ya da türü bilinmiyorsa `null` döner ve alanların
  tipini denetler. Cihaz kimliği biçim denetimi (`DEVICE_ID`) de Room.ts'den buraya geldi.
- **Dolu Oda — doğrulandı (test kırmızıydı).** `RoomState.add`'de "zaten Odada mı" kontrolü "dolu mu"nun önüne
  alındı. Not: bugünkü istemci bir bağlantıda tek `join` yolladığı için arayüzden ulaşılamıyordu; `add`'in sözleşme
  hatasıydı.
- **Oda Sahibinin adı — doğrulandı (test kırmızıydı: 20 karakterlik ad kısaltılmıyordu).** Arayüzden ulaşılamıyordu
  (Home ad girişini 12 karakterle sınırlıyor). İsim kuralı RoomState'te tek fonksiyonda (`playerName`,
  `MAX_NAME_LENGTH`); Oda Sahibi ve Oyuncular aynı kuraldan geçiyor; `hostRoom` adı ham geçiriyor.

Kararlar:

- `join`'de `name` string değilse `''` olur (eski `String(name ?? '')` toleransı; RoomState 'Oyuncu' verir); yanlış
  tipteki isteğe bağlı alanlar (`avatar`, `device`, `legMs`) düşürülür, mesaj kabul edilir. `progress`, `avatar`,
  `react` sayı taşımıyorsa mesaj yok sayılır. Aralık denetimleri (`isAvatar`, `isReaction`, `setProgress`,
  `completeLeg`'in Etap Süresi denetimi) olduğu yerde kaldı.
- `state` mesajında Odanın durumu yalnızca nesne mi diye bakılır; alan alan doğrulanmaz (onu Oda Sahibinin kendi
  RoomState'i üretiyor; derin doğrulama bugün gereksiz karmaşıklık).
- Geçersiz bir mesaj da nabız sayılır (`lastHeard` güncellenir): bağlantının canlı olduğunu gösteriyor.

Kapsam dışında görülenler: `Home.ts` ad girişindeki `12` RoomState'teki `MAX_NAME_LENGTH` ile aynı kural ama ayrı
sayı (sihirli sayı); `RoomState.add`'in `bot = false` bayrak argümanı; Room.ts'de dokunulmayan 120 karakteri aşan
satırlar (Issue 16 kapsamı).

### Doğrulama

- Test-first: `tests/RoomState.test.ts`'e iki test (dolu Odada tekrar katılım; Oda Sahibi adının kırpılması ve
  kısaltılması), ikisi de önce kırmızıydı. Yeni `tests/messages.test.ts` (8 test): mesaj olmayan veri, bilinmeyen
  tür, `join` alanları ve cihaz kimliği biçimi, `legDone`, sayı taşımayan `progress`/`avatar`/`react`, `state`,
  `reaction`, `rejected`.
- `npm run typecheck` temiz; `npm test` 51/51 geçti.
- Tarayıcıda (iki sekme, localhost:8080):
  - Oda Sahibi aynı sekmede iki kez Oda kurup ESC ile çıktı: `pagehide` dinleyici sayısı Lobide 1, çıkınca 0, iki
    turda da aynı. (`getEventListeners` DevTools'a özgü olduğundan `window.add/removeEventListener` sarılarak sayıldı.)
  - Katılan Oyuncu iki kez katılıp Lobiden ESC ile çıktı: `onClosed` hiç çağrılmadı, Home'da bildirim yok,
    dinleyici sayısı 1 → 0.
  - Katılan Oyuncu Maç sahnesinden (Tur Açılışı) ESC ile çıktı: `onClosed` çağrılmadı, bildirim yok.
  - Oda Sahibi ayrılınca katılan taraf hâlâ "ODA SAHİBİ AYRILDI, ODA KAPANDI." bildirimini gördü.
  - Bot sayfasında bot durdurulup yeniden başlatıldı: yeni peer kimliği aldı (`c459517c…` → `817027e9…`) ve 10 sn
    sonra hâlâ Odadaydı; yeniden katılan Oyuncunun düşmesi üretilemedi.
- Yapılamayan: `null` mesajın eski kodda fırlattığı hata tarayıcıda ayrıca tetiklenmedi (kod okumasıyla açık; yeni
  davranış testte).
