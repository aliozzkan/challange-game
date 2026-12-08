# Maç ekranında yayın

Status: resolved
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

## Comments

- 2026-12-08 — Uygulandı.
  - **Pencere:** `online/FeedWindow.ts`. Maç ekranı yalnızca yerini verir (`place`).
    - Pencere bandın altındaki boşluğa, görüntünün oranını koruyarak sığdırılır.
    - Takım sütunları yalnızca pencerenin en küçük boyu (başlık + 200 piksel görüntü) sığmıyorsa kısalır.
    - Video bir Phaser `Video` nesnesi olarak sahnenin içinde çizilir. Bu yüzden `Scale.FIT` ile tuvalle birlikte ölçeklenir. Sessizdir.
    - Pencere yalnızca kendi durumu değişince yeniden çizilir, böylece video her pano çiziminde baştan açılmaz.
  - **Başlık:** Takım renginde bir şerit üzerinde Avatar, "CANLI · ad · Mini Oyun", İzleyici için Takım düğmeleri ve ✕ yer alır. Dar pencerede önce "CANLI ·" düşer, o da yetmezse sondan kısaltılır.
  - **Yedek görünüm:** Avatar, Mini Oyun adı ve ilerleme çubuğu. Bağlantı beklenirken altta küçük bir "Görüntü bekleniyor…" yazar. Bot oynuyorsa bu yazı çıkmaz. Hata mesajı yok.
  - **Devir — bu metinden sapma:** Yeni görüntü gelene kadar yedek görünüm yerine eski oynayanın görüntüsü (Etap Sonucu kartıyla) kalır. Başlık o an kimin görüntüsü gösteriliyorsa onu yazar (`feed.streamFrom`). Bu, spec'teki "Etap Sonucu kartı geçiş anı olarak görünür" kararına ve 02'ye uyar. Yeni görüntü gelince başlık yeni oynayana geçer.
  - **Tepkiler** pencerenin üstünde de uçuşur. Gönderenin Avatarının üstünde de uçuşmaya devam eder.
  - **Kapatma:** Kapatınca ekran bugünkü düzenine döner. Pencerenin yerinde "▶ Canlı Yayını aç" düğmesi kalır. Düğme yalnızca açılınca gösterilecek bir şey varsa görünür: yarış sürüyor, sıra bende değil, Takımım elenmemiş. Tercih `localStorage`'da tutulur ve açılışta okunur.
  - `gameName` artık `picker/games.ts` içinde, Maç ekranı ve pencere aynısını kullanıyor.
  - **Tarayıcıda denendi:** Gerçek Maç, 3 sekme (Oda Sahibi, Takım arkadaşı, İzleyici) ve bot sayfası. Ekran görüntüleri `../ekranlar/` altında.
    - Bekleyen Oyuncu arkadaşının Mini Oyununu canlı görüyor (01).
    - Devirde pencere yeni oynayana geçiyor (02, 09).
    - Tur Sonunda pencere yok (03).
    - İzleyici lideri izliyor, botta yedek görünüm ve ilerleme çubuğu çıkıyor (04, 10).
    - İzleyici Takım düğmesiyle Takım değiştiriyor (08, 09).
    - Kapat/aç çalışıyor (05).
    - Tepki pencerenin üstünde uçuşuyor (07).
    - Deneme sırasında düzeltilenler: seçili Takım düğmesi başlıkla aynı renkte olduğu için görünmüyordu; artık açık renk çerçeveli. Bot için "Görüntü bekleniyor…" yazısı kaldırıldı.
  - **Denenmeyenler ve bilinenler:**
    - Eski görüntünün Devirde kalması ekran görüntüsünde yakalanamadı (~0,4 sn). 02'de ölçülmüştü.
    - Kapatma tercihinin sayfa yenilenince korunması ayrıca denenmedi: Maç ortasında yenileme Odadan çıkarır. Kayıt ve okuma kodda var.
    - Arka plandaki sekmede oynayanın tuvali çizilmediği için izleyen siyah görüntü görür. Gerçekte oynayanın sekmesi öndedir.
    - Pencere, yarış başlarken panonun kayarak gelme ve solma geçişine katılmıyor. Görsel olarak küçük bir tutarsızlık.
    - Görüntü oranı (512×340) `LiveFeed`'deki kırpmayla elle eşleştirildi. Kırpma değişirse ikisi birlikte değişmeli.
