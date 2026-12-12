# Kılık altyapısı

Status: resolved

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

## Çözüm

- `minigames/guises.ts` (Phaser'sız): her Mini Oyun için bir ortak şekil (`shape`) ve Avatar adına göre çizilmiş
  Kılıklar (`drawn`).
  - `guiseOf(gameKey, avatar)`: o Avatar için çizilmiş bir Kılık varsa onu verir. Yoksa ortak şekli Avatarın
    paletiyle boyar. Mini Oyunun Kılığı yoksa `null`.
  - Boyut her Mini Oyunun `shape` çizimine göre belirleniyor.
- `MiniGame.guise(x, y, width)`: Oyuncunun Kılığını çizimin oranında ekrana koyar.
  - Avatarı 07'deki gibi host veriyor: Maçta `MatchRun.avatar`, menüde cihazda seçili Avatar.
  - Doku, Mini Oyun ve Avatar başına bir kez üretiliyor.
- **Uzay Nişancısı:** sarı dikdörtgen yerine 14×5'lik ortak gemi şekli kullanılıyor. Pilotta (09) yeniden
  çizilecek; 12 Kılık o zaman `drawn` altına girecek.
- **Tek kaynak:** 07'deki `hasGuise` bayrağı kalktı; bir Mini Oyunun Kılığı olup olmadığı yalnızca `GUISES`'tan
  okunuyor.
  - Sonuç: Kılığı henüz `GUISES`'a girmemiş 8 şekil oyununda (Tuğla Kırma, Karşıya Geç, Kutu İtme, Kanat Çırp,
    Engelli Koşu, Yukarı Zıpla, Köprü Kur, Oduncu) Avatar şimdilik Kalanın yanında görünüyor.
  - Her oyunun ortak şekli çizilince bu oyunlardan kalkar.
- **Seçim sayfası (`tools/guise-sheet.ts`, Node, ek paket yok):**
  - `node --experimental-transform-types tools/guise-sheet.ts <anahtar>`: 12 Avatarın Kılığını gösterir; çizilmemiş
    olanlar "(ortak şekil)" diye işaretli.
  - İkinci argüman olarak `IDEAS` dışa aktaran bir `.ts` dosyası verilirse, fikirleri Ayının renkleriyle ortak
    şeklin yanında gösterir.
  - Sayfa `.scratch/mini-oyunlar/kilik-<anahtar>.html` olarak yazılır.

## Doğrulama

- Birim testleri (`tests/guises.test.ts`):
  - Kılık verisinin biçimi: satırlar eşit, harfler Avatar harflerinden, çizilmiş Kılıklar gerçek Avatar adlarına
    bağlı.
  - `guiseOf` seçimi: çizilmiş Kılık, ortak şekil ya da `null`.
- `npm test` 300/300 geçti, typecheck ve ESLint hatasız.
- Betik iki modda da çalıştırıldı; üretilen PNG geçerli (14×5).
- Tarayıcı denemeleri kullanıcıda.
