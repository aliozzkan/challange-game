# Kılık altyapısı

Status: ready-for-agent

Oyuncunun bir şekli yönettiği Mini Oyunlarda o şekil Oyuncunun Avatarının Kılığıdır (GLOSSARY: Kılık; ADR 0004;
`../spec.md`). Bu issue çizimleri değil, onları taşıyacak altyapıyı kurar.

## Yapılacaklar

- Kılık verisi Avatarlar gibi kodda harf dizileridir (`online/avatars.ts` `PixelArt` biçimi): Mini Oyun × Avatar.
  Boyut Mini Oyuna göre değişebilir (Avatarlar 12×12; Kılıklar büyük olabilir). Veri Phaser'sız bir modülde durur.
- Mini Oyun, Oyuncunun Avatarı için Kılığını ister. Kılığı henüz çizilmemiş Avatar için o Mini Oyunun ortak şekli,
  Avatarın paletiyle (`a`, `b`, `r`) boyanarak kullanılır.
- Maçta Mini Oyun, Etabı oynayan Oyuncunun Avatarını `MatchRun` üzerinden alır; menüde cihazda seçili Avatar.
- Seçim sayfası: bir Mini Oyunun Kılık seçeneklerini ya da 12 Avatarın Kılığını harf dizilerinden PNG'ye çevirip
  yan yana gösteren tek bir HTML sayfası üreten küçük bir betik (Node, ek paket yok). Sayfa `.scratch/mini-oyunlar/`
  altına yazılır.

## Doğrulama

- Kılık verisinin biçimini denetleyen test (satır uzunlukları eşit, palette olmayan harf yok), `avatars.ts`
  testleri gibi.
- Tarayıcıda Uzay Nişancısı: Kılığı olmayan bir Avatarla ortak gemi Avatarın renklerinde görünüyor.

Boyut: M
