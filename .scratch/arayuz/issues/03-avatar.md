# Avatar

Status: resolved
Blocked by: 02

Her Oyuncu bir Avatar seçer ve Avatar Oyuncunun göründüğü her yerde adıyla birlikte gösterilir. Kararlar `../spec.md` içinde.

## Yapılacaklar

- Kodla çizilen, yaklaşık 16 piksel karakterden oluşan bir havuz. Görsel karakteri issue 01'de seçilen dile uyar.
- Giriş ekranında adın yanında Avatar seçimi. Son seçim cihazda hatırlanır.
- Avatar, Oyuncunun Oda bilgisinin parçası olur ve Oda Sahibi üzerinden herkese yayılır (ADR 0001).
- Lobide Oyuncu kendi kartına tıklayarak Avatarını değiştirebilir. Maç sırasında değiştirilemez.
- Aynı Odada aynı Avatar birden fazla Oyuncuda olabilir.
- Avatar çerçevesi Oyuncunun Takımının rengindedir, İzleyicilerde nötr bir renk kullanılır.
- Lobi sütunlarında Oyuncu kartları Avatarla gösterilir.
- Bot Oyuncular (`bots.html`) rastgele bir Avatar alır.

## Kabul

- Farklı cihazlardaki Oyuncular birbirinin Avatarını Lobide görüyor.
- Lobide Avatar değiştirince diğer Oyuncularda da güncelleniyor.
- Sayfa yenilenince son seçilen Avatar yeniden seçili geliyor.

## Comments

- 2026-12-08 — Uygulandı.
  - Havuz `avatars.ts`: 12 Avatar (16 değil; ayırt edilebilirlik için yeterli görüldü), 12×12 piksel, dosya yok.
  - Giriş ekranında `<` `>` düğmeleri ve ok tuşlarıyla seçilir, cihazda hatırlanır (ilk ziyarette rastgele).
  - Avatar `join` mesajıyla Oda Sahibine gider, `RoomState` doğrular (geçersizse ilk Avatar). Testler: `tests/RoomState.test.ts`.
  - **Sapma:** Lobide Avatar, Oyuncu kartına tıklayarak değil sol üstteki ayrı bir seçiciyle değiştirilir. Oda Sahibinde kart tıklaması zaten Oyuncu taşımak için kullanılıyor; iki davranış çakışırdı.
  - Çerçeve Takım renginde, İzleyicide gri. Botlar rastgele Avatarla katılır.
  - Tarayıcıda denendi: Lobide Avatar değiştirme ve botların Avatarları.
