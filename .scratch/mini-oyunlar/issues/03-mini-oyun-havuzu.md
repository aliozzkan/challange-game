# Mini Oyun Havuzu

Status: needs-triage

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
