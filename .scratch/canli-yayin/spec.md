# Canlı Yayın

Yarış sırasında Mini Oyun oynamayan Oyuncu bugün Maç ekranında yalnızca Takım kartlarını ve oynayan Oyuncunun kartının altında dolan bir ilerleme çubuğunu görüyor (`.scratch/arayuz/ekranlar/10-yaris-panosu-sira-bekliyor.jpg`). Takım arkadaşının çabaladığını, takıldığını ya da son anda yetiştiğini göremiyor. Sırasını bekleyen ya da Etabını bitirmiş Oyuncu oyundan kopuyor.

Bu çalışma, oynayan Oyuncunun Mini Oyun ekranını Takım arkadaşlarına ve İzleyicilere canlı göstermek için.

Terimler `GLOSSARY.md` içinde: **Canlı Yayın**, İzleyici, Etap, Devir, Tepki. Taşıma kararı: `docs/adr/0003-canli-yayin-oyuncular-arasi-dogrudan.md`.

## Bugün ağda ne var

- Ağ yıldız biçiminde: her Oyuncu yalnızca Oda Sahibine bağlı (ADR 0001, `Room.ts`). Oyuncu kimlikleri PeerJS kimlikleriyle aynı, yani Oyuncular birbirini bulup doğrudan bağlanabilir.
- Mini Oyunlar ağa yalnızca `progress` (0–1 arası oran) ve `legDone` gönderiyor. Oyun alanını gösterecek bir veri yok.
- Her Oyuncunun Mini Oyunu kendi `Math.random()`'uyla ayrı üretiliyor. Aynı Etaptaki iki Oyuncu aynı Mini Oyunu oynasa da içerik farklı.
- Oyunun tamamı tek bir Phaser tuvalinde çiziliyor ve bu tuval ekranın piksel yoğunluğunda (`RESOLUTION`) açılıyor. Mini Oyun oynanırken yarış şeridi (`RaceStrip`) aynı tuvalde, oyunun üstünde duruyor.
- Botların ekranı ve Mini Oyunu yok (`src/bots/Bot.ts`).

## Kararlar (2026-12-08)

- **Ne gösterilir:** Oynayan Oyuncunun ekranı video gibi canlı gösterilir. Bunun için oynayanın tuvali yayınlanır, Mini Oyunlara dokunulmaz.
  - Reddedilenler: Her Mini Oyunun kendi durumunu gönderip izleyenin cihazında yeniden çizilmesi (29 oyunun her birine ayrı iş çıkarır) ve oyun alanı olmadan yalnızca olay özeti göstermek ("izlemek" sayılmaz).
- **Kim izler:**
  - Takım arkadaşları: o an Mini Oyun oynamıyorlarsa, sıra bekleyen de Etabını bitirmiş olan da, yalnızca **kendi Takımlarının** oynayan Oyuncusunu izler.
  - Rakip Takımlar birbirinin Canlı Yayınını görmez.
  - İzleyici (Takımı olmayan Oyuncu) istediği Takımın yayınını seçer. Başlangıçta lider Takımın yayını gösterilir. Lider değişince seçim değişmez.
  - Bu kitle Tepki kuralıyla aynıdır: yarış sırasında o an Mini Oyun oynamayanlar.
- **Devir:**
  - Takım arkadaşı Etabını bitirip Devir yapınca yayın kesintisiz biçimde Takımın yeni oynayan Oyuncusuna geçer.
  - Arada Etap Sonucu kartı geçiş anı olarak görünür.
  - Sıra izleyen Oyuncuya geldiyse yayın onun için kapanır ve kendi Mini Oyunu açılır.
- **Ne zaman görünür:**
  - Mini Oyunun hazır ekranı ve 3 saniyelik geri sayımı da yayında görünür. Yayın, oynayanın Mini Oyunu açıldığı andan başlar.
  - Tur Sonu gelince yayın kapanır ve herkes Tur Sonu ekranını görür. Tur Açılışında yayın yoktur.
- **Yer:**
  - Maç ekranında, başlık bandıyla Takım kartları arasındaki boş alanda durur. Takım kartları olduğu gibi kalır.
  - Pencerede oynayanın Avatarı, adı ve Mini Oyunun adı yazar.
  - Gelen Tepkiler pencerenin üstünde uçuşur.
  - Yayın sessizdir.
- **Açma/kapama:**
  - Maç ekranına gelince yayın kendiliğinden açılır.
  - Küçük bir düğmeyle kapatılabilir. Tercih cihazda hatırlanır, ses düğmesi gibi.
  - Kapatan Oyuncu bugünkü ekranı görür ve yayın ona gönderilmez.
- **Oynayan Oyuncu:** Yarış şeridinde "👁 3" biçiminde bir sayaç görür. Sayaç kaç kişinin izlediğini gösterir, kimin izlediğini göstermez. Kimse izlemiyorsa sayaç görünmez.
- **Kalite:**
  - Çözünürlük oyun alanının yaklaşık yarısıdır. Saniyede yaklaşık 15 kare gönderilir, gecikme en fazla yarım saniyedir.
  - Oynayanın oyununun akıcılığı her zaman yayından önce gelir. Yayın oynayanı yavaşlatırsa önce yayının kalitesi düşer.
- **Taşıma:** Yayın oynayan Oyuncudan izleyenlere doğrudan gider, Oda Sahibine uğramaz (ADR 0003).
- **Yayın yoksa:** Bot oynuyorsa ya da bağlantı kurulamadıysa, yayın alanında oynayanın Avatarı, Mini Oyunun adı ve büyük bir ilerleme çubuğu (bugünkü `progress`) görünür. Hata mesajı gösterilmez.
- **Adalet:** Rakibin yayını görülemediği için rakibin aynı Mini Oyunu oynayışından ders çıkarma sorunu yoktur. İzleyicinin yarışta çıkarı yoktur.

## Kapsam dışı

- Rakip Takımların yayını, birden fazla yayının aynı anda gösterilmesi
- Yayında ses, yayının kaydedilmesi ya da sonradan tekrar izlenmesi
- Mini Oyunların durumunu ağa gönderip yeniden çizmek
- Bağlantı kurulamayan ağlar için TURN sunucusu. Bu ağlarda yedek görünüm yeterli kabul edildi. Sık görülürse ayrıca karar verilir.
- Yayının kurulup kurulamadığının D1'e ölçülmesi. Gerekirse ayrıca karar verilir.

## Issue'lar

1. `01-yayin-denemesi.md`: Bir tuvalin iki tarayıcı arasında doğrudan yayınlanabildiğini ve oynayanı yavaşlatmadığını denemek
2. `02-yayin-baglantilari.md`: Kimin kimi izlediği, bağlantıların kurulması, Devirde geçiş ve kalite sınırları
3. `03-mac-ekraninda-yayin.md`: Maç ekranındaki yayın alanı, İzleyicinin Takım seçimi, kapatma düğmesi ve yedek görünüm
4. `04-izlenme-sayaci.md`: Yarış şeridindeki "👁" sayacı

Sıra: 01 → 02. Ardından 03 ve 04 ikisi de 02'ye bağlı ve birbirinden bağımsız.
