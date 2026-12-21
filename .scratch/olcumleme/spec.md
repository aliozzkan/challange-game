# Ölçümleme ve Geri Bildirim

Oyunun nasıl oynandığını ölçmek ve Oyunculardan Geri Bildirim toplamak. Amaç iki yönlü:

- **Ürün ve denge kararları:** Hangi Mini Oyun çok zor ya da çok kolay, havuzdan hangisi çıkarılmalı, Hedef Sayı varsayılanı doğru mu? (Hıza göre Sayı formülü ertelendi; ölçüm verisi gelince ayrı issue.) (bkz. `../online/issues/06-sayi-ve-sureler.md`)
- **Kullanım takibi:** Kaç Oda kuruluyor, kaçında Maç başlıyor, kaç Maç bitiyor ya da yarım kalıyor?

Bu yüzden veri Etap düzeyinde ve ilişkisel olarak tutulur (Oda → Maç → Tur → Etap).

## Kararlar (2026-12-08)

- **Depolama:** Ücretsiz Cloudflare planında kendi Worker'ımız ve D1 (SQLite). Bkz. ADR 0002.
- **Ölçülen süreler:** Etap Süresi, Tur Süresi ve Maçın ne kadar sürdüğü (GLOSSARY). "Maç Süresi" yalnızca Lobide seçilen üst sınırdır; ölçülen değer için kullanılmaz.
- **Kesilen Etaplar da kaydedilir.** Her Etabın bir sonucu vardır: *tamamlandı*, *Tur bitince kesildi* ya da *Oyuncu koptu*. Kesilen Etaplar o ana kadar geçen süre ve ilerlemeyle birlikte tutulur. Yoksa yavaş kalan Etaplar kayda geçmez ve zor Mini Oyunlar olduğundan hızlı görünür.
- **Kimlik:** Tarayıcıda saklanan rastgele bir **anonim cihaz kimliği**. Oyuncu adı tutulmaz, e-posta sorulmaz.
- **Yalnızca yayındaki site ölçülür.** Geliştirme ortamında (`npm run dev`, localhost) hiçbir şey gönderilmez. Bot Oyuncu içeren Maçlar işaretlenir.
- **Oda, Maç, Tur ve Etap kayıtlarını Oda Sahibinin cihazı gönderir** (ADR 0001). Kayıtlar olay olur olmaz gönderilir, böylece Oda Sahibi Maç ortasında ayrılırsa en az veri kaybolur.
- **Geri Bildirimi her Oyuncu kendi cihazından gönderir.** Maç bittiğinde Oda Sahibi Odadan çıkmış olabilir.
- **Maç kaydında bitiş nedeni tutulur:**
  - *Hedef Sayıya ulaşıldı*
  - *Maç Süresi doldu* (Maç Süresi henüz yok)
  - *Final Turuyla belirlendi* (Final Turu henüz yok)
  - *Tek Takım kaldı*
  - *Hiç Takım kalmadı*
  - *Yarım kaldı*: Bitiş kaydı hiç gelmeyen Maç. Oda Sahibi ayrıldığı için Oda kapanmıştır.
- **Oda kaydı Maçtan bağımsızdır.** Hiç Maç başlamasa da Oda tutulur: kim ne zaman katıldı ya da ayrıldı, en fazla kaç Oyuncuya ulaşıldı.
- **Geri Bildirim iki yolla verilir:**
  - *Maç sonu ekranı:* İsteğe bağlı 1–5 puan, kısa yazı ve o Maçta oynanan her Mini Oyun için 👍/👎. Oyuncu "Geç" diyebilir.
  - *Geri Bildirim düğmesi:* Ana sayfada, Lobide ve Maç sonunda bulunur, yarışta yoktur. Serbest yazının yanında otomatik olarak anonim id, o anki Oda ve Maç ile tarayıcı bilgisi gider.
- **Kötüye kullanıma karşı:** Worker yalnızca yayındaki sitenin adresinden (Origin) gelen istekleri kabul eder. Biçimi bozuk ya da tanımsız alan içeren kayıtları reddeder. Serbest yazı en fazla 1.000 karakterdir. Hız sınırı yok.
- **Worker yayını:** Şimdilik elle yapılır (`npx wrangler deploy`). Kod repoda `worker/` klasöründe durur.
- **Bilgilendirme:** Ana sayfada küçük bir satır: "Oyunu iyileştirmek için anonim kullanım verisi toplanır." Kapatma seçeneği yok.
- **Oda, Maç ve Geri Bildirim kayıtlarında oyunun sürümü bulunur.** Tur, Etap ve oy kayıtları sürüme Maç üzerinden bağlanır. Böylece denge değişikliklerinin öncesi ve sonrası karşılaştırılabilir.

## Issue'lar

1. `01-worker-ve-d1.md`: Worker, D1 şeması ve yazma ucu
2. `02-mac-kayitlari.md`: Oda Sahibinin Oda, Maç, Tur ve Etap kayıtlarını göndermesi
3. `03-mac-sonu-geri-bildirim.md`: Maç sonu Geri Bildirim ekranı
4. `04-geri-bildirim-dugmesi.md`: Her an açılabilen Geri Bildirim
5. `05-bilgilendirme-notu.md`: Ana sayfadaki anonim veri notu
