# Canlı Yayın: kural feed.ts'e, sınıf izleyen ve yayınlayan olarak ayrılsın

Status: needs-triage
Blocked by: 18

## Neden

- `LiveFeed.ts:106-113` saf ve testsiz bir kural taşıyor: İzleyiciye lider Takım seçim olarak sabitlenir ve bu seçim
  her Maçta sıfırlanır. Test edilmiş `feed.ts` dururken kural ağ sınıfının içinde.
- `LiveFeed` iki sınıf bir arada (izleyen ve yayınlayan taraf, bölüm ayırıcılarla ayrılmış); 13 alan; `target` ve
  `viewers` dışarıdan yazılabilir.
- `FeedWindow.update` (`:88-105`) satır içinde bir görünüm modeli kuruyor.
- Türkçe tanımlayıcı: `devir` (Genel 1: tanımlayıcılar İngilizce).

## Yapılacaklar

- Kural `feed.ts`'e taşınır ve test edilir. Saf `feedView(room, myId, feed)` da `feed.ts`'e.
- `LiveFeed` → `FeedViewer` + `FeedBroadcaster` (ortak bağlantı yardımcısıyla); alanlar kapanır.
- `devir` → `handover`.

## Kural

CODING_STANDARDS: Nesneler 1, 5–6; Tasarım 3; Genel 1.

## Doğrulama

- `feed.ts` testleri: İzleyicinin Takım seçimi, Maç başında sıfırlanma, Devirde başlık ve Etap.
- Tarayıcıda iki gerçek pencere + botlar: yayın açılıyor, Devirde geçiyor, İzleyici Takım değiştirebiliyor, izlenme
  sayacı doğru.

Boyut: M–L
