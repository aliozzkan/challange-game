> Taşındı: SMY-11 (Multica)

# Mini Oyun Havuzu

Status: ready-for-human

24 Mini Oyun fikri tek bir seçim menüsünde oynanabilir prototip olarak denendi. Amaç, fikirleri kâğıt üzerinde değil oynayarak elemekti.

## Kararlar

- Şimdilik havuzda 24 Mini Oyun var: aşağıdaki 22 oyun ile daha önce seçilen Stroop ve Hızlı Yazma. Başta konuşulan 12 sayısı bir sınır değil.
- Dizi Tekrarı ve Hızlı Hesap oynandıktan sonra havuzdan çıkarıldı.

Havuzdaki 22 oyun (numaralar ilk fikir listesindeki numaralardır, 6 ve 10 çıkarılan oyunlardır):

- Dikkat ve göz: 1 Farklı Olanı Bul, 2 Sırayla Tıkla, 3 Kaç Tane?, 4 Hedef Vur, 5 Aynısını Seç
- Hafıza: 7 Kart Eşleştirme, 8 Sayıyı Aklında Tut, 9 Ne Değişti?
- Sayı ve mantık: 11 Hangisi Büyük?, 12 Sıradaki Hangisi?, 13 Sırala
- Kelime: 14 Karışık Harfler, 15 Eksik Harf, 16 Tersten Yaz, 17 Kelime mi, Değil mi?
- El becerisi ve zamanlama: 18 Tuşa Abanma, 19 Ok Dizisi, 20 Tam Zamanında, 21 Dar Yol, 22 Yerine Sürükle, 23 Noktaları Birleştir, 24 Boruları Çevir

Prototip kodu: `prototype/mini-oyun-secimi` dalı, `src/game/prototype/picker/`.

## Açık

- Oyunların soru sayıları ve süreleri ilk tahmin; tek tek ayarlanmadı.
- Bu prototipte kurallar ve ekran aynı dosyada. Gerçek uygulamada Stroop'taki gibi ayrılmalı.
- Prototipte Karışık Harfler 4 saniye takılınca bir harf açıyor; bu ipucunun yeterli olup olmadığı denenmedi.

## Comments

- 2026-12-08 — Güncel durum (koddan, `games.ts`): havuz artık **29 oyun**, yukarıdaki 24 sayısı eskidi.
  - Elenenler (8): Sırayla Tıkla, Kaç Tane?, Kart Eşleştirme, Ne Değişti?, Sıradaki Hangisi?, Kelime mi Değil mi?, Yerine Sürükle, Noktaları Birleştir (`9dfa510`).
  - Eklenenler: 6 tek tuş adayı (25–30, bkz. `04-tek-tus-adaylari.md`), 7 arcade oyunu (31–37: Uzay Nişancısı, Tuğla Kırma, Karşıya Geç, Kutu İtme, Kanat Çırp, Engelli Koşu, Yukarı Zıpla) ve Stroop (38) ile Hızlı Yazma (39).
  - Menüdeki her oyun Maça da girer (`MATCH_GAMES = GAMES`); aday işareti kaldırıldı (`5fec04d`).
- Hâlâ açık: soru sayıları ve süreler oynanarak ayarlanmadı (insan denemesi gerekiyor). Kural ile ekranın ayrılması yalnızca Stroop ve Hızlı Yazma'da yapıldı; diğer oyunlar hâlâ kural ve ekran bir arada (`MiniGame.ts` başlık notu). Karışık Harfler ipucu da denenmedi.
- Durum `ready-for-human`: kalan iş oynayıp ayarlamak ve hangi oyunların kalacağına karar vermek.

- 2026-12-10 — Eleme ölçütü kararlaştırıldı (bkz. `../spec.md`): Mini Oyunlar yalnızca beğeniye göre elenir.
  Oyuncu, Ölçüm Panelindeki Geri Bildirim yorumlarını ve Mini Oyun oylarını okuyup bir eleme planı çıkarır; bu
  issue o plan için `ready-for-human` kalır. Soru sayıları ve süreler artık bu issue'da değil, her Mini Oyunun
  kendi issue'sunda ayarlanır (hedef: ortalama Oyuncu için 30 sn). Kural ile ekranın ayrılması kod kalitesi
  geçişinde bütün oyunlar için yapıldı (`.scratch/kod-kalitesi/issues/24`). Karışık Harfler ipucu, o Mini Oyunun
  kendi issue'sunda denenecek.
