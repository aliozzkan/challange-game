# Kılavuz ve Kalan iskeleti

Status: ready-for-agent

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
