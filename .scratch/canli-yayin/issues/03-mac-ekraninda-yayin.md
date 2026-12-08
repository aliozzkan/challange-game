# Maç ekranında yayın

Status: ready-for-agent
Blocked by: 02

02'nin verdiği video akışı Maç ekranında gösterilir. Kararlar `../spec.md` içinde.

## Yapılacaklar

- **Yayın alanı:**
  - Maç ekranında, başlık bandıyla Takım kartları arasındaki boş alana yerleşir (`.scratch/arayuz/ekranlar/10-yaris-panosu-sira-bekliyor.jpg`). Takım kartları ve Skor Tablosu yerinde kalır.
  - Pencere Kartuş Kutusu görsel dilinde olur: kalın siyah çerçeve, çizgi roman gölgesi, Takım renginde bir başlık şeridi.
  - Başlıkta oynayanın Avatarı, adı ve Mini Oyunun adı yazar.
  - Video, Phaser sahnesinin üstüne ya da içine yerleştirilir. Ekran ölçeklenince (`Scale.FIT`) pencereyle birlikte doğru yerde kalır.
  - Yayın sessizdir.
- **Tepkiler:** Gelen Tepkiler yayın penceresinin üstünde de uçuşur. Gönderenin Avatarının üstünde uçuşmaya da devam eder.
- **Yedek görünüm:** Bot oynuyorsa, bağlantı henüz kurulmadıysa ya da kurulamadıysa, pencerede oynayanın Avatarı, Mini Oyunun adı ve büyük bir ilerleme çubuğu (`progress`) görünür. Hata mesajı çıkmaz.
- **Devir:** Pencere başlığı yeni oynayana geçer. Video gelene kadar yedek görünüm gösterilir.
- **İzleyici için Takım seçimi:** Pencerenin yanında ya da başlığında Takım renklerinde küçük düğmeler bulunur. Tıklanınca o Takımın yayınına geçilir. Takım üyeleri bu düğmeleri görmez.
- **Kapatma düğmesi:**
  - Pencerenin köşesinde yer alır. Tercih cihazda hatırlanır.
  - Kapalıyken pencere küçük bir "Canlı Yayını aç" düğmesine dönüşür ve ekran bugünkü haline döner.
- Tur Açılışı, Tur Sonu ve Maç sonu ekranları değişmez. Yayın yalnızca yarış sırasında görünür.

## Kabul

- Sırasını bekleyen Oyuncu, Takım arkadaşının Mini Oyununu Maç ekranında canlı görüyor. Devir olunca pencere yeni oynayana geçiyor.
- İzleyici Takım düğmeleriyle istediği Takımın yayınına geçebiliyor.
- Bot oynarken ve bağlantı yokken yedek görünüm çıkıyor, hata mesajı çıkmıyor.
- Kapatma tercihi sayfa yenilenince de korunuyor.
- Tarayıcıda denendi ve ekran görüntüsü `.scratch/canli-yayin/ekranlar/` altına kondu.
