# Skor Tablosu ve Maç Ekranının Yeniden Tasarımı

Status: resolved
Blocked by: 02, 03

Maç ekranına sürekli görünen bir Skor Tablosu eklenir. Kulvarlar yeni görsel dile geçirilir ve Avatarlarla gösterilir. Kararlar `../spec.md` içinde.

## Yapılacaklar

- **Skor Tablosu:** yalnızca Takım düzeyinde ve Maç ekranında sürekli görünür.
  - Takımlar Sayıya göre sıralanır (1., 2., …), sıra değişince animasyonla yer değiştirir.
  - Takım rengi ve üye Avatarları.
  - Hedef Sayıya doğru dolan bir çubuk.
  - Liderle aradaki fark.
  - Elenen Takım soluk görünür ve "elendi" yazar, Sayısı yerinde kalır.
  - Bu Oyuncunun Takımı vurgulanır.
- **Kulvarlar:** Takımın konum işareti, o Etabı oynayan Oyuncunun Avatarıdır. Bekleyen Takım arkadaşları da kulvarda Etap sırasıyla görünür.
- **Durum satırı:** Bugünkü yazı satırının yerine daha belirgin, kişiye özel bir bant gelir ("Takımın için Ayşe oynuyor: Hızlı Yazma", "Sıran 2 Etap sonra").
- **Yarış şeridi** (`RaceStrip`): yeni dile geçirilir, Sayılar ve Takım sırası okunur kalır.
- Issue 05'teki Etap Sonucu rozetleri ve issue 08'deki Tepkiler için yer bırakılır.

## Kabul

- 2, 3 ve 4 Takımlı Maçlarda Skor Tablosu ve kulvarlar ekrana sığıyor ve okunuyor.
- Bir Tur kazanılınca Skor Tablosunda sıra değişiyorsa animasyonla değişiyor.

## Comments

- 2026-12-08 — Uygulandı.
  - `Scoreboard.ts`: sıra (eşit Sayı aynı sıra), Takım rengi, üye Avatarları, Hedef Sayı çubuğu, liderle fark, soluk "ELENDİ", kendi Takımı vurgulu.
  - Maç ekranı: solda Skor Tablosu, sağda aşağıdan yukarı tırmanan Takım sütunları (damalı bitiş çizgisi, Etap başına Avatar, ad ve Mini Oyun, oynanan Etapta ilerleme çubuğu). Üstte kişiye özel bant ("Bot 1 oynuyor: Stroop · Sıran 1 Etap sonra").
  - Sıra değişimi animasyonu Tur Sonundadır: Sayılar yalnızca Tur bitince değişir.
  - Yarış şeridi yeni dilde; konum işareti oynayan Oyuncunun Avatarı.
  - Tarayıcıda denendi: 2, 3 ve 4 Takım.
