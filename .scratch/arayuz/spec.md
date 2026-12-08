# Arayüz ve Party Hissi

Oyun şu an çalışıyor ama "arkadaşlarla party oyunu oynuyoruz" hissini vermiyor. Bu çalışma şu eksikleri kapatmak için:

- **Kazanma ve kaybetme anı yok.** Etabı bitiren Oyuncu Maç ekranına hiçbir sonuç görmeden dönüyor (`MiniGame.win()`). Turu başka Takım kazanırsa oynayan Oyuncu açıklama olmadan dışarı atılıyor (`MatchRun.exit()`).
- **Tur geçişi hissedilmiyor.** Tur sonu 4 saniyelik bir bekleme (`ROUND_PAUSE_MS`) ve bir yazı satırından ibaret. Yeni Tur da bir açılış olmadan başlıyor.
- **Skor zayıf.** Takımın Sayısı, kulvarının solunda duran küçük bir rakam.
- **Kimlik ve atmosfer yok.** Arayüzde yalnızca Arial ve düz dikdörtgenler var, ses yok. Oyuncunun adından başka bir kimliği yok.

Terimler `GLOSSARY.md` içinde tanımlı: Avatar, Tepki, Skor Tablosu, Tur Açılışı, Tur Sonu, Etap Sonucu, Etap Kralı.

## Kararlar (2026-12-08)

- **Tarz:** Hafif retro arcade. Prototipte (issue 01) **C Kartuş Kutusu** seçildi:
  - Krem zemin, kalın siyah çizgiler ve çizgi roman gölgesi.
  - Başlıklarda Tiny5, gövdede Jersey 10. İkisi de Türkçe karakterleri çiziyor; Press Start 2P ve Silkscreen bu yüzden elendi.
  - Maç ekranında solda Skor Tablosu, sağda yukarı tırmanan dikey kulvarlar.
  - CRT efekti ve müzik yok.
- **Kapsam:** Kabuk (Giriş, Lobi, Maç ekranı, yarış şeridi, geçişler) ve Mini Oyunların ortak iskeleti (`MiniGame.ts`: hazır ekranı, geri sayım, süre, bitiş). Her Mini Oyunun kendi grafikleri bu çalışmanın dışında.
- **Önce prototip:** Görsel dil, oyunun koduna dokunmayan tek bir HTML sayfasında 2–3 seçenekle denenir. Seçilen dil daha sonra Phaser'a aktarılır.
- **Ses: az ve yalnızca önemli anlarda.** Bu bir ofis oyunu: her olaya ses koyarsak Oyuncu sıkılır ve sesi kapatır.
  - Yalnızca dört anın sesi var: **sıran geldi** (Mini Oyunun açılması), **Tur Açılışı geri sayımı ve BAŞLA**, **Tur Sonu** (kazanan ve kaybeden için ayrı kısa melodi) ve **Maç sonu** (zafer ve mağlubiyet).
  - Bunların dışında ses yok: tıklama, Tepki, Devir, Etap Sonucu, Sayının eklenmesi ve Mini Oyunların içi sessizdir.
  - Sesler Web Audio ile kodla üretilir, yumuşak üçgen dalga kullanılır, seviye düşüktür ve her melodi en fazla yaklaşık 0,6 saniye sürer.
  - Ses varsayılan olarak açıktır. Her ekranın köşesinde bir aç/kapa düğmesi bulunur ve tercih cihazda hatırlanır.
- **Sıran geldi uyarısı:** Oyun çoğu zaman arka planda bir sekmede açık olacak. Sıran gelince sekme başlığı "▶ SIRAN GELDİ!" diye yanıp söner, Oyuncu sekmeye dönünce normale döner. Bu uyarı ses kapalıyken de çalışır.
- **Avatar:**
  - Kodla çizilen, yaklaşık 16 piksel karakterden oluşan bir havuz.
  - Giriş ekranında adla birlikte seçilir. Son seçim cihazda hatırlanır.
  - Lobide Oyuncu kendi kartından değiştirebilir. Maç sırasında değiştirilemez.
  - Aynı Odada birden fazla Oyuncu aynı Avatarı seçebilir. Oyuncuları Takım rengindeki çerçeve ayırır.
  - Bot Oyuncular rastgele bir Avatar alır.
- **Tur Açılışı:**
  - Her Turdan önce yaklaşık 5 saniye sürer, atlanamaz ve herkese gösterilir.
  - Her Takım bir satırda görünür: Avatarlar Etap sırasıyla dizilir, her birinin altında o Etabın Mini Oyunu yazar.
  - Kişiye özel bir vurgu içerir ("Sen 2. Etaptasın: Hızlı Yazma") ve sonunda 3-2-1-BAŞLA gelir.
  - Tur Süresi Tur Açılışından sonra başlar. Her Mini Oyunun 3 saniyelik kural okuma geri sayımı yerinde kalır.
- **Tur Sonu:**
  - Yaklaşık 5 saniye sürer ve herkese gösterilir, o an Mini Oyun oynayanlara da.
  - Mini Oyunun ortasındaki Oyuncunun ekranına önce "Tur bitti" kaplaması gelir, ardından Tur Sonu ekranına geçilir.
  - Kazanan Takımın renginde büyük bir yazı çıkar. Kişiye özeldir: "TURU ALDINIZ!" ya da "TURU KIRMIZI ALDI".
  - Son Etabı bitiren Oyuncunun Avatarı öne çıkar, Sayı animasyonla Skor Tablosuna eklenir. Kazanan ve kaybeden için birer kısa melodi çalar.
  - Tur Sonunun ardından Tur Açılışı gelir.
- **Etap Sonucu:**
  - Sıralama Etap Süresine göre yapılır: aynı Etabı tamamlayan diğer Takımların Oyuncularına göre kaçıncı olunduğu. Kesilmiş Etaplar sıralamaya girmez.
  - Etabı bitirince yaklaşık 2,5 saniyelik bir kart gösterilir: Etap Süresi, o anki sıra ("şimdilik 1."), Devrin kime geçtiği. Ses çalmaz.
  - Ardından Maç ekranında o Etabın yanında küçük bir rozet (🥇/🥈) kalır ve rakipler bitirdikçe güncellenir.
  - Devir olmadıysa aynı Oyuncu sonraki Etabı da oynar. Bu durumda kart sonraki Mini Oyunun geri sayımının üstünde gösterilir ve Takıma ek bekleme getirmez.
  - Etabı hiçbir rakip Takım tamamlamadıysa kart "Rakipler bu Etaba yetişemedi" yazar ve rozet çıkmaz.
- **Skor Tablosu:**
  - Yalnızca Takım düzeyindedir ve Maç ekranında sürekli görünür.
  - İçinde şunlar bulunur: sıra (1., 2., …), Takım rengi, üye Avatarları, Hedef Sayıya doğru dolan bir çubuk ve liderle aradaki fark.
  - Oyuncu düzeyinde istatistik içermez.
- **Maç sonu:**
  - Kişiye özel bir "ZAFER!" ya da "MAĞLUBİYET" yazısı çıkar.
  - Kazanan Takımın Avatarlarıyla bir podyum, nihai Skor Tablosu ve **Etap Kralı** (tek Oyuncu ödülü) gösterilir.
  - Etap Kralında berabere kalanların hepsi Etap Kralıdır. Yalnızca en az bir rakibin de tamamladığı Etaplar birincilik sayılır. Hiç birincilik yoksa Etap Kralı gösterilmez.
  - Maç sonu Geri Bildirim penceresi kutlamadan yaklaşık 4 saniye sonra açılır.
- **Tepki:**
  - Hazır bir listeden 4–6 Tepki seçilebilir (piksel ikon, ses yok). Serbest yazı ya da sohbet yok.
  - Odadaki herkes gönderebilir (Takım arkadaşları, rakipler ve İzleyiciler) ve herkes görür.
  - Lobide, Tur Açılışında, Tur Sonunda ve Maç sonunda gönderilebilir. Yarış sırasında yalnızca o an Mini Oyun oynamayanlar gönderebilir.
  - Oyuncu başına en fazla 1 Tepki / 1,5 saniye gönderilebilir.
  - Tepki, Maç ekranında gönderenin Avatarının üstünde uçuşur, oynayan Oyuncunun yarış şeridinde de küçük bir ikon olarak görünür.
  - Ölçüm kayıtlarına (D1) yazılmaz.
- **Etap Süresinin oyunda gösterilmesi:** ADR 0002'ye ek not düşüldü. Süreyi Oyuncunun cihazı bildirdiği için Etap Kralı hileyle alınabilir. Tur ve Maç sonucu bundan etkilenmez, risk kabul edildi.

## Kapsam dışı

- Her Mini Oyunun kendi grafiklerinin yeniden çizilmesi
- CRT efekti, arka plan müziği
- Oyuncu düzeyinde Skor Tablosu, Etap Kralı dışında Maç ödülleri
- Hıza göre Sayı (`../online/issues/06-sayi-ve-sureler.md`). Tur Sonu, Tura verilen Sayı neyse onu gösterir.

## Issue'lar

1. `01-gorsel-dil-prototipi.md`: Görsel dili seçmek için HTML prototipi
2. `02-gorsel-dil-ve-ses-temeli.md`: Font, palet, ortak parçalar, ses motoru; Giriş, Lobi ve MiniGame iskeleti
3. `03-avatar.md`: Avatar havuzu, seçimi ve gösterimi
4. `04-tur-acilisi-ve-tur-sonu.md`: Tur Açılışı ve Tur Sonu
5. `05-etap-sonucu.md`: Etap Sonucu kartı ve rozetleri
6. `06-skor-tablosu-ve-mac-ekrani.md`: Skor Tablosu ve Maç ekranının yeniden tasarımı
7. `07-mac-sonu-ve-etap-krali.md`: Maç sonu ekranı ve Etap Kralı
8. `08-tepkiler.md`: Tepkiler

Sıra: 01 → 02 → 03. Ardından 04, 06 ve 07 Avatara dayanır. 05 ise yalnızca 02'ye bağlı. 08, 03'e bağlı.
