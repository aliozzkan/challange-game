# Maç Sonu Geri Bildirim Ekranı

Status: ready-for-agent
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
