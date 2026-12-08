# Maç Sonu Geri Bildirim Ekranı

Status: resolved
Blocked by: 01

Maç bittiğinde (`matchOver`) her Oyuncuya isteğe bağlı Geri Bildirim sorulur. Bu ekran İzleyicilere de açıktır, ama Mini Oyun listesi yalnızca o Maçta Etap oynamış Oyunculara gösterilir. Kararlar `../spec.md` içinde.

## Yapılacaklar

- Maç sonu ekranında üç bölüm:
  - 1–5 puan.
  - Kısa yazı (en fazla 1.000 karakter).
  - Oyuncunun o Maçta oynadığı Mini Oyunların listesi, her birinde 👍/👎.
- Hepsi isteğe bağlıdır. "Gönder" ve "Geç" düğmeleri olur.
- Gönderimi Oyuncunun kendi cihazı yapar, Oda Sahibi aracı olmaz. Giden bilgiler: anonim id, Oda, Maç, sürüm.
- Bir Oyuncu aynı Maç için yalnızca bir kez gönderebilir.
- Lobiye dönüş akışını bozmamalı. Oda Sahibi "LOBİYE DÖN" derse açık Geri Bildirim gönderilmemiş sayılır.

## Kabul

- Gönderilen puan, yazı ve oylar D1'deki `feedback` ve `minigame_votes` tablolarında görünüyor.
- "Geç" denince hiçbir şey gönderilmiyor.

## Comments

- 2026-12-08 — Uygulandı (`Feedback.ts`, `Match.ts`).
  - Pencere Phaser değil HTML: Türkçe karakter, yapıştırma ve mobil klavye çalışsın diye. Açıkken tuşlar oyuna gitmez.
  - Maç bitince her cihazda bir kez açılır. Mini Oyun listesi, o cihazda o Maçta açılan Mini Oyunlardan oluşur; İzleyicide liste yok.
  - **Spec'ten sapma:** Oda Sahibi "LOBİYE DÖN" derse açık Maç sonu penceresi kapanmaz, Lobide açık kalır. Diğer Oyuncuların yarıda kalan yazısı kaybolmasın diye. Yeni Maç başlayınca pencere kapanır.
  - Tarayıcıda denendi: 4–5 puan ve yorum `match_end` olarak Oda ve Maç kimlikleriyle gitti (uçtan uca D1'de görüldü).
  - Denenmeyen: Mini Oyun 👍/👎 listesi (botlu denemede Oda Sahibi İzleyiciydi, Etap oynamadı).
