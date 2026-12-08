---
status: accepted
---

# Ölçüm ve Geri Bildirim kendi Cloudflare Worker'ımıza ve D1'e yazılır

Oda, Maç, Tur ve Etap kayıtlarıyla Geri Bildirimler, hazır bir analitik aracına değil, ücretsiz Cloudflare planında çalışan kendi küçük Worker'ımıza gönderilir ve D1'de (SQLite) tutulur. Asıl amaç Mini Oyun dengesi ve Sayı formülü gibi kararlar için Etap düzeyinde ilişkisel sorgular yapabilmek (Oda → Maç → Tur → Etap). Bunun için SQL gerekiyor ve veri, sessiz geçen bir haftadan sonra kaybolmamalı. Kayıtları ADR 0001 gereği Oda Sahibinin cihazı gönderir.

## Considered Options

- **PostHog**: Hazır grafik, huni ve anket sunuyor; ücretsiz planı ayda 1M olay. Reddedildi: ücretsiz planda SQL ile sorgulama net değil, ilişkisel kayıtlar olay modeline zorla sığıyor. Geri Bildirim de zaten oyunun içinde kendi arayüzümüzle toplanacak.
- **Supabase**: Kod yazmadan tarayıcıdan doğrudan yazılabiliyor ve Postgres var. Reddedildi: Ücretsiz proje 7 gün az kullanılırsa duraklatılıyor ve o andan sonraki kayıtlar sessizce kayboluyor.
- **Firebase / GA4, Google Sheets**: Reddedildi. BigQuery sandbox'ındaki tablolar 60 gün sonra siliniyor ve GA4 serbest metne uygun değil. Apps Script ucunda CORS sorunları var ve kırılgan.

## Consequences

- Hazır grafik yok; veriye D1'in SQL konsolundan ya da `wrangler d1 execute` ile bakılır.
- Yazma ucu herkese açıktır, isteyen sahte kayıt gönderebilir. Worker gelen veriyi biçim ve boyut açısından doğrular, ama tam koruma yok. Bu, ADR 0001'deki "Oda Sahibi sonuçları değiştirebilir" riskiyle aynı sınıfta ve bilerek kabul edildi.
- Issue 03'te gereken kendi tanıştırıcı sunucumuz, ileride aynı Cloudflare hesabında Durable Objects ile kurulabilir.
- Tamamlanan bir Etabın Etap Süresini Oyuncunun kendi cihazı ölçer ve Oda Sahibine bildirir, kaydı yine Oda Sahibi gönderir. Bu, ADR 0001'deki "sonuçlara Oda Sahibinin cihazı karar verir" ilkesine bir istisna gibi görünür, ama süre yalnızca ölçüm içindir, Turu kimin kazandığını etkilemez. Oda Sahibinin saati ağ gecikmesini de süreye katardı. Kesilen Etaplarda süre Oda Sahibinin saatinden tahmin edilir ve bu yüzden biraz uzun çıkar.
- **Ek (2026-12-08):** Etap Süresi artık yalnızca ölçüm için kullanılmıyor, oyunda da gösteriliyor. Etap Sonucu (aynı Etabı oynayanlar arasındaki sıra) ve Etap Kralı ödülü bu süreye göre belirleniyor. Oyuncu kendi cihazının bildirdiği süreyi değiştirip Etap Kralı olabilir. Ama Turu ve Maçı kimin kazandığına yine Oda Sahibinin cihazı karar veriyor, bu yüzden bu hile riski bilerek kabul edildi.
