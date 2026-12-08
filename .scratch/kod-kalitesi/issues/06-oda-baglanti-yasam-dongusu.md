# Oda bağlantısının açılış ve kapanış hataları

Status: needs-triage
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
