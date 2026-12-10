# Kılavuz ve Kalan iskeleti

Status: resolved

Arkadaşlarını izleyen Oyuncunun gözlemi: bütün Mini Oyunlarda tanıtım çok uzun ve hızlıca anlaşılmıyor. Çözüm iki
yeni öğe (GLOSSARY: Kılavuz, Kalan; kararlar `../spec.md`).

## Bugünkü durum

- Her Mini Oyunun 1–3 cümlelik kural metni var (`games.ts` `help`). Yalnızca Etap başındaki geri sayım kartında ve
  Turun ilk Etabı için Tur Açılışında görünüyor; oyun başlayınca kayboluyor.
- İlerleme sağ üstte küçük bir `done/total` yazısı (`MiniGame.ts` `progress`). 29 Mini Oyunun hepsi bunu bildiriyor.

## Yapılacaklar

- **Kılavuz:** Mini Oyun, kontrol simgelerini (← →, ↑ ↓, BOŞLUK, basılı tut, fare tıklama, fare sürükleme, harf
  tuşları, rakam tuşları) ve en fazla üç kelimelik bir amacı bildirir. Simgeler ortak bir kümeden çizilir. Kılavuz
  Tur Açılışında, geri sayım kartında ve oyun boyunca ekranın oyunu kapatmayan bir köşesinde aynı görünür. `help`
  cümleleri kalkar.
- **Kalan:** `progress(done, total)` yerine üst ortada, Mini Oyunun adının yerinde büyük bir `total - done`
  sayısı; her düşüşte kısa bir vurgu. Sağ üstteki `done/total` kalkar. Yarış şeridine giden ilerleme kesri değişmez.
- İskelet bu issue'da yazılır ve yalnızca üç Mini Oyunda doldurulur: Uzay Nişancısı (birden çok tuş), Oduncu
  (yalnızca klavye), Boruları Çevir (yalnızca fare). Diğer 26 Mini Oyunun Kılavuz içeriği o oyunların kendi
  issue'larında yazılır; o zamana kadar onlarda yalnızca adları görünür.

## Doğrulama

- Tarayıcıda üç Mini Oyun menüden ve bir Maç içinde: Kılavuz Tur Açılışında, geri sayımda ve oyun sırasında aynı;
  Kalan her başarıda bir düşüyor ve 0'da Etap bitiyor.
- Oyuncunun arkadaşları bu üç Mini Oyunu ilk kez oynar; tanıtımın hızlı anlaşılıp anlaşılmadığı issue'ya not edilir.

Boyut: M

## Çözüm

- `guides.ts` (Phaser'sız): `Control` simge kümesi, `GUIDES` verisi ve `guideOf`. Üç Mini Oyun dolduruldu: Uzay
  Nişancısı (← → BOŞLUK, "Hepsini vur"), Oduncu (← →, "Ağacı kes"), Boruları Çevir (fare, "Boruları bağla").
- `GuideView.ts`: Kılavuz tek bir düzende çizilir (amaç solda, simgeler sağda). Yalnızca boyu ve rengi değişir:
  `GUIDE_ON_CARD`, `GUIDE_ON_GAME` ve `GUIDE_ON_BAND`. Geri sayım kartında, oyunun sağ üst köşesinde ve Tur
  Açılışının kural bandında aynı satır görünür.
- Kalan, üst ortada ve başlık satırında büyük yazılır. Yalnızca azalınca kısa bir büyüme ile vurgulanır ve vurgular
  üst üste binmez. Sağ üstteki `done/total` ile oyun sırasındaki ad kalktı. Yarış şeridine giden kesir aynı kaldı.
- Uzay Nişancısı, Oduncu ve Boruları Çevir'in `help` cümleleri silindi; `help` artık isteğe bağlı.

## Spec'ten sapmalar (kullanıcı kararıyla)

- **`help` cümleleri yedek olarak kalıyor.** Kılavuzu yazılmamış 26 Mini Oyun eski cümlesini göstermeye devam eder.
  Bir Mini Oyunun Kılavuzu yazılınca o oyunun cümlesi silinir.
- **Simge kümesinin yalnızca üç simgesi var:** ← →, BOŞLUK ve fare tıklama. Bu üç oyunun ihtiyacı bu kadar. ↑ ↓,
  basılı tut, fare sürükleme, harf tuşları ve rakam tuşları, onları kullanan Mini Oyunun kendi issue'sunda `Control`
  türüne eklenir.
- **Kalan, başlık satırında üst ortada duruyor** (y≈12), adın eski yerinde (y=100) değil. O satırı Stroop'un "RENGİ
  SEÇ / YAZIYI SEÇ" ipucu kullanıyor. Kalan bu ipucunun hemen üstünde.

## Doğrulama

- Birim testi: `tests/guides.test.ts` (her amaç en fazla üç kelime). `npm test` 298/298 geçti. Typecheck ve lint
  temiz.
- **Tarayıcıda, menüden:**
  - Uzay Nişancısı, Oduncu ve Boruları Çevir'de Kılavuz geri sayım kartında ve köşede aynı satır olarak göründü.
  - Kalan azaldı: Oduncu'da 30'dan 29'a.
  - Kılavuzu olmayan Stroop eski cümlesini ve ipucunu gösterdi.
- **Tarayıcıda, botlu bir Maçta:** `bots.html` ile kuruldu ve ilk Mini Oyun geçici olarak Uzay Nişancısı'na
  sabitlendi (geri alındı). Tur Açılışının bandında aynı Kılavuz satırı göründü. Konsolda hata yok.
- **Denenmedi:**
  - Kalanın 0'a inince Etabı bitirmesi. Bitiş mantığına dokunulmadı.
  - Arkadaşlarla ilk oynayış gözlemi; kullanıcı yapacak.
