# Yayın denemesi

Status: ready-for-human

Bütün çalışma tek bir varsayıma dayanıyor: Oynayan Oyuncunun Phaser tuvali, PeerJS üzerinden başka bir tarayıcıya doğrudan yayınlanabilir ve bu yayın oynayanın oyununu yavaşlatmaz. Diğer issue'lara başlamadan önce bu varsayım denenmeli. Kararlar `../spec.md` içinde, taşıma kararı ADR 0003'te.

## Yapılacaklar

- Oyunun koduna dokunmayan, atılacak bir deneme yapılır:
  - Bir tarayıcıda hareketli bir Mini Oyun açılır, örneğin Kanat Çırp ya da Tuğla Kırma.
  - Tuval `canvas.captureStream()` ile yakalanır ve PeerJS `call` ile ikinci bir tarayıcıya gönderilir.
  - İkinci tarayıcıda görüntü bir `<video>` içinde gösterilir.
- Kalite ayarları denenir:
  - Saniyede yaklaşık 15 kare.
  - Çözünürlük, oyun alanının yaklaşık yarısı. Tuval `RESOLUTION` ile büyütüldüğü için küçültmek gerekir, örneğin `RTCRtpSender` üzerinde `scaleResolutionDownBy` ve `maxBitrate` ile.
- Bağlantıyı kimin başlattığına karar verilir:
  - PeerJS'te arayan taraf bir akış vermek zorunda.
  - İzleyen mi bağlantıyı ister, oynayan mı arar? Bu, 02'deki "kim kimi izliyor" bilgisinin nerede tutulacağını belirler.
- Ölçülecekler:
  - Oynayanın kare hızı: yayın açıkken ve kapalıyken, 1 izleyenle ve 5 izleyenle.
  - Yaklaşık gecikme.
  - İzleyen başına giden veri miktarı.
- Yarış şeridi aynı tuvalde, oyunun üstünde duruyor. Yayında görünmesi sorun mu, yoksa kırpmak mı gerekir? Kırpmak ek bir tuval gerektirir. Bunun maliyeti de ölçülür.

## Kabul

- Bir tarayıcıda oynanan Mini Oyun, ikinci bir tarayıcıda yarım saniyeden az gecikmeyle akıcı görünüyor.
- 5 izleyen varken oynayanın oyununda gözle görülür bir yavaşlama yok. Ölçülen sayılar bu dosyanın sonuna yazıldı.
- Bağlantıyı kimin başlattığı ve şeridin kırpılıp kırpılmayacağı kararı bu dosyaya yazıldı.
- Varsayım tutmazsa (oynayan yavaşlıyorsa ya da yayın kurulamıyorsa) bu dosyaya yazıldı ve 02'ye geçilmeden spec yeniden konuşuldu.
