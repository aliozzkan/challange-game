# Yayın denemesi

Status: resolved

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

## Comments

- 2026-12-08 — Denendi. **Varsayım tuttu.** Oynayanın tuvali PeerJS ile doğrudan yayınlanabiliyor ve 11 izleyende bile oynayanı yavaşlatmıyor. 02'ye geçilebilir.
  - **Deneme:** `prototip/canli-yayin-denemesi` dalında (main'e girmez): `yayin-denemesi.html` + `src/game/prototype/yayin-denemesi/main.ts`. `npm run dev` → `/yayin-denemesi.html`. Kanat Çırp sahte bir `MatchRun` ile döngüde ve kendiliğinden oynanır. Tuval `captureStream(15)` ile yakalanır, `RTCRtpSender` üzerinde `scaleResolutionDownBy`, `maxBitrate` (600 kbps) ve `maxFramerate` (15) ayarlanır.
  - **Gecikme ölçümü:** Oynayan, şeridin yerine saatin 16 bitini siyah-beyaz kareler olarak çizer. İzleyen bu kareleri videodan okuyup kendi saatiyle karşılaştırır. Bu, ekrandan ekrana gerçek gecikmedir.
  - **Ortam:** Tek Mac (Apple Silicon, 120 Hz ekran), Claude'un tarayıcı paneli (Chromium). Oynayan ve izleyenler aynı makinede olduğu için ağ gecikmesi yok (RTT 1–2 ms).
  - **Ölçümler** (her biri 8 sn ortalama). İlk üç satırda oynayan ve izleyen aynı sayfada iki çerçeve olarak duruyor, bu gerçekteki "Phaser + tek video" durumuna benziyor. Son üç satırda oynayan bir sekmede, izleyenler başka bir sekmede. Tuval boyutu çerçevenin büyüklüğüne göre değişiyor (`RESOLUTION` 2 ya da 3).

    | Senaryo | Tuval | Oynayanın kare hızı | Kare başına ana iş | Uzun kare (>40 ms) | İzleyen başına giden | Gecikme (medyan) |
    |---|---|---|---|---|---|---|
    | Yayın yok (taban) | 2048×1536 | 120 | 0,26 ms | 0 | – | – |
    | Yakalama açık, izleyen yok | 2048×1536 | 118 | 0,26 ms | 0 | – | – |
    | 1 izleyen | 2048×1536 | 120 | 0,20 ms | 0 | ~230 kbps, 512×384, 15 fps | 85–89 ms |
    | 5 izleyen | 3072×2304 | 120 | 0,18 ms | 0 | ~260 kbps, 512×384, 15 fps | 72–134 ms |
    | 11 izleyen | 3072×2304 | 120 | 0,17 ms | 0 | ~230 kbps (toplam ~2,5 Mbps) | 49–130 ms |
    | 5 izleyen + kırpma | 3072×2304 | 120 | 0,19 ms (+0,04 kopya) | 0 | ~260 kbps, 512×340 | – |

    - Kodlama her izleyen için ayrı yapılıyor ve kare başına ~2–3 ms sürüyor. Bu iş ana iş parçacığında değil. `qualityLimitationReason` her zaman `none`, düşen kare 0, izleyende çözme ~0,5 ms.
    - **İlk kare:** İzleyenin isteğinden ilk görünen kareye kadar tek izleyende ~0,6 sn, 5 izleyen aynı anda istediğinde 1,1–1,5 sn. Devirde yayın bu kadar boş kalır. Etap Sonucu kartı (2,5 sn) bu boşluğu örter.
  - **Tuzak (02 ve 03 için önemli):** Aynı sayfada 5 izleyen videosu birlikte oynatılınca sayfanın tamamı, oynayan çerçeve dahil, 15 kare/sn'ye düştü. Ana iş artmadı ve uzun kare yoktu, yani yavaşlatan şey birden fazla videonun aynı sayfada birleştirilmesi. Gerçek oyunda her izleyen tek bir video gösteriyor (S3: yalnızca kendi Takımı, İzleyici tek Takım seçer). Tek video + Phaser aynı sayfadayken 120 kare/sn korundu. **Sonuç:** Maç ekranında aynı anda birden fazla Canlı Yayın videosu gösterilmemeli.
  - **Karar: Bağlantıyı izleyen ister, görüntüyü oynayan arar.**
    - PeerJS'te `peer.call()` arayanın bir akış vermesini istiyor, izleyenin verecek akışı yok. Bu yüzden izleyen oynayana bir veri bağlantısı açıp "izle" der, oynayan da ona `call` ile tuvalini yollar.
    - Kimin izlediğini izleyenin kendisi bilir. "Yayını kapat" tercihi izleyenin cihazında kalabilir, Oda Sahibi üzerinden yaymaya gerek yok (02'deki koşullu madde).
    - Oynayan kaç kişiye yayın yaptığını açık `call` sayısından bilir (04).
  - **Karar: Şerit kırpılsın.** Kopyalama kare başına ~0,04 ms tutuyor ve oynayanın kare hızına etkisi ölçülemeyecek kadar küçük. Bu bir üst sınır: denemede kopyalama her karede (120/sn) yapıldı, oysa yayın için 15/sn yeterli. GPU'dan geri okuma ayrıca ölçülmedi, ama kare hızı 120'de kaldı. Kırpmalı yayında saat kareleri kesildiği için gecikme ölçülmedi. Ayrıca tuval zaten küçük bir 2D tuvale indirildiği için `scaleResolutionDownBy` gerekmiyor ve çözünürlük tuvalin ölçeğinden (`RESOLUTION` 1–3) bağımsız oluyor. İzleyen kendi Maç ekranında yarış durumunu zaten görüyor. Şeritteki "👁" sayacının ve Tepkilerin yayına da yansıması kafa karıştırır.
  - **Denenmeyenler:**
    - Ayrı makineler ve gerçek ağ. Ofis ağında bağlantı kurulamayan durumlar (NAT/güvenlik duvarı) denenmedi. Spec'e göre yedek görünüme düşülür.
    - Zayıf bir dizüstü. 11 ayrı kodlayıcının toplam işlemci yükü (11 × 15 × ~2,5 ms ≈ yarım çekirdek) yavaş bir makinede hissedilebilir. 02'deki "oynayan yavaşlarsa önce kalite düşer" kuralının gerçek bir anlamı var.
    - Firefox ve Safari.
    - Arka plan sekmesi. Oynayan sekmesi arka plandaysa `requestAnimationFrame` durur ve yayın da donar. Oynayan zaten sırası gelince sekmeye dönüyor, bu yüzden sorun beklenmiyor.
