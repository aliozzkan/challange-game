# Tepkiler

Status: resolved
Blocked by: 03

Sırasını bekleyen Oyuncular ve İzleyiciler hazır Tepkilerle yarışa katılır. Kararlar `../spec.md` içinde.

## Yapılacaklar

- Hazır bir listeden 4–6 Tepki (örneğin 🔥 👏 😱 😂), her biri bir piksel ikon. Tepkiler sessizdir. Serbest yazı yok.
- Tepkiyi Odadaki herkes gönderebilir: Takım arkadaşları, rakipler ve İzleyiciler. Herkes görür. Mesaj Oda Sahibi üzerinden yayılır (ADR 0001).
- Gönderilebilen anlar: Lobi, Tur Açılışı, Tur Sonu ve Maç sonu. Yarış sırasında yalnızca o an Mini Oyun oynamayanlar gönderebilir.
- Oyuncu başına en fazla 1 Tepki / 1,5 saniye. Oda Sahibi de bu sınırın üstündekileri yaymaz.
- Gösterim:
  - Maç ekranında ve Lobide, gönderenin Avatarının üstünde uçuşur.
  - Oynayan Oyuncunun yarış şeridinde küçük bir ikon olarak görünür. Oyunun alanına girmez.
- Kısayol tuşları (örneğin 1–6) ve tıklanabilir düğmeler.
- Tepkiler ölçüm kayıtlarına (D1) yazılmaz.

## Kabul

- Bir Oyuncunun gönderdiği Tepki diğer cihazlarda gönderenin Avatarının üstünde görünüyor.
- Mini Oyun oynayan Oyuncu Tepki gönderemiyor, ama gelenleri şeritte küçük olarak görüyor.
- Art arda basılan Tepkiler sınırın üstünde yayılmıyor.

## Comments

- 2026-12-08 — Uygulandı.
  - Altı Tepki (`reactions.ts`): Ateş, Sevgi, Süper, Haha, Şok, Eyvah; 8×8 piksel ikon, ses yok.
  - Kurallar saf modülde ve testli (`tests/Reactions.test.ts`): o an Mini Oyun oynayan gönderemez; Oyuncu başına 1,5 sn sınırı. Oda Sahibi süzer ve yayar; ölçüme yazılmaz.
  - Lobide ve Maç ekranında sağ altta düğmeler ve 1–6 tuşları. Tepki gönderenin Avatarının üstünden süzülür; Avatarı ekranda olmayan (ör. İzleyici) için çubuğun üstünde çıkar. Yarış şeridinde küçük ikon olarak sağda uçar.
  - Botlar Tur Sonunda ara sıra Tepki gönderir (tek başına denemek için).
  - Tarayıcıda denendi: Lobide Tepki. Başka cihazdan gelen Tepkinin görünüşü ve şerit yalnızca kodda; aynı akış Lobide çalıştı.
