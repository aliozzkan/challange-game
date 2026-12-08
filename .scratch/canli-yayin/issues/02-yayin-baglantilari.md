# Yayın bağlantıları

Status: resolved
Blocked by: 01

Canlı Yayının arkasındaki işler: Kim kimi izler, bağlantılar ne zaman kurulur ve kapanır, Devirde yayın nasıl geçer. Bu issue ekranda bir şey çizmez, yalnızca yayını kurar ve izleyen tarafa bir video akışı verir. Kararlar `../spec.md` içinde, taşıma ADR 0003'te. Yöntem 01'deki denemeden alınır.

## Yapılacaklar

- **Kim kimi izler** (saf ve testli bir fonksiyon, Maç durumundan hesaplanır):
  - Takımdaki bir Oyuncu, Takımının o anki `runner`'ını izler. Bunun için kendisi o an oynamıyor olmalı ve yayını kapatmamış olmalı.
  - İzleyici seçtiği Takımın `runner`'ını izler. Seçim yapmadıysa lider Takımınkini izler. Lider değişince seçim değişmez.
  - Yayın yalnızca `racing` aşamasında vardır. `roundIntro`, `roundOver` ve `matchOver` aşamalarında yoktur.
  - `runner` bir botsa yayın yoktur.
- **Bağlantılar:**
  - Hesap değişince (Devir, Oyuncu koptu, Tur bitti, İzleyici Takım değiştirdi, yayın kapatıldı) gereken bağlantılar açılır, gereksiz olanlar kapanır.
  - Bağlantılar Oda Sahibine uğramaz.
  - Kopan ya da kurulamayan bağlantı oyunu bozmaz. İzleyen taraf "yayın yok" durumunu görür (03 bunu çizer).
  - Bir süre sonra yeniden denenir. Sürekli yeniden denemeyle oynayan yorulmaz.
- **Oynayan taraf:**
  - Mini Oyun açıldığı andan (hazır ekranı ve geri sayım dahil) Etap bitene ya da kesilene kadar tuvalini yayınlar.
  - Etap Sonucu kartı da tuvalde çizildiği için yayında görünür.
  - Kalite sınırları uygulanır: saniyede yaklaşık 15 kare, oyun alanının yaklaşık yarısı kadar çözünürlük. Oynayan yavaşlarsa önce yayının kalitesi düşer.
  - Kaç kişiye yayın yaptığını bilir (04 bunu çizer).
- **İzleyen taraf:** O an izlenen Oyuncuyu ve video akışını (ya da "yayın yok" durumunu) Maç ekranına verir.
- **Devir:**
  - Yeni oynayan Oyuncunun yayını açılınca eski bağlantı kapanır.
  - Arada kısa bir boşluk olabilir. Etap Sonucu kartı zaten bu anı doldurur.
  - Sıra izleyene geldiyse onun izlemesi biter.
- Yayın tercihi (açık/kapalı) cihazda hatırlanır ve yayını kapatan Oyuncuya yayın gönderilmez. 01'e göre bağlantıyı oynayan başlatıyorsa, bu tercihin Oda Sahibi üzerinden ona ulaşması gerekir. Bağlantıyı izleyen istiyorsa tercih cihazda kalabilir.

## Kabul

- "Kim kimi izler" fonksiyonunun testleri şu durumları kapsıyor: Takım üyesi, Etabını bitirmiş Oyuncu, oynayan Oyuncunun kendisi, İzleyicinin seçimi ve varsayılanı, bot `runner`, Tur aşamaları ve yayını kapatmış Oyuncu.
- İki gerçek tarayıcıyla (aynı Takım, en az 2 Etaplık bir Tur) bekleyen Oyuncu, arkadaşının Mini Oyununun video akışını alıyor. Devir olunca akış yeni oynayana geçiyor.
- Rakip Takımın Oyuncusuna hiçbir yayın gitmiyor.
- Bağlantı kurulamadığında Maç normal sürüyor.

## Comments

- 2026-12-08 — Uygulandı.
  - **Kurallar** `online/feed.ts` dosyasında, saf ve testli (`tests/Feed.test.ts`, 12 test):
    - `watchTarget`: kim kimi izler.
    - `mayAsk`: Rakip Takımdan gelen istek hiç kabul edilmez, Takım arkadaşı ve İzleyici kabul edilir.
    - `mayWatch` ve `isRunning`: istek sahibi şu an Canlı Yayını alabilir mi.
    - Kabul bölümündeki bütün durumlar testli.
  - **Bot:** `Player.bot` eklendi. Oda Sahibi bunu katılma mesajındaki `bot` bayrağından alır. Bot oynuyorsa hedef `live: false` olur ve bağlantı kurulmaz.
  - **Ağ:** `online/LiveFeed.ts`, her `RoomSession`'da `session.feed` olarak bulunur. Oda Sahibi ve Oyuncular, Odanın her yeni hâlinde `feed.update()` çağırır. Canlı Yayın bağlantıları `metadata.feed` ile işaretlenir ve Oda Sahibinin Odaya katılma karşılayıcısı bunları görmezden gelir.
  - **Oynayan:**
    - `Match.playLeg`, Mini Oyunu açarken `session.feed.startFeed(game, STRIP_HEIGHT)` çağırır.
    - Görüntü, yarış şeridi kırpılmış 512×340'lık bir kopyadır. Saniyede 15 kare gönderilir, oynayanın oyunu 40 kare/sn'nin altına düşerse 8'e iner.
    - İzleyen başına bit hızı 600 kbps ile sınırlı, kodlayıcı `maintain-framerate` ayarında.
    - Sıra başkasına geçince Canlı Yayın 3 sn daha açık kalır, böylece Etap Sonucu kartı da görünür.
  - **İzleyen:**
    - `feed.target` kimi izlediğini, `feed.stream` ve `feed.streamFrom` ekranda gösterilecek görüntüyü verir. Görüntü yoksa yedek görünüm çizilir (03).
    - Devirde yeni görüntü gelene kadar eskisi gösterilir.
    - Kopan ya da gelmeyen görüntü 2, 4, 8 ve 15 sn sonra yeniden denenir. Denemeler bitince hedef değişene kadar vazgeçilir.
    - `feed.setOff()` ve `feed.chooseTeam()` 03 içindir. Kapatma tercihi cihazda (`localStorage`) tutulur, Oda Sahibine gitmez. 01'deki karar böyleydi.
    - İzleyicinin Takımı ilk görüldüğünde liderdir, sonra değişmez. Her yeni Maçta sıfırlanır.
  - **Sayaç:** `feed.viewers` ve `feed.onViewers` 04 içindir. Yalnızca bağlantısı gerçekten kurulmuş izleyenleri sayar.
  - **Tarayıcıda denendi.** Commit edilmeyen geçici bir sayfada gerçek `hostRoom`/`joinRoom` kullanıldı. Kırmızı: Sahip + A, Mavi: B + C, İzleyici: S.
    - Takım arkadaşları ve İzleyici görüntüyü alıyor, rakibe gitmiyor. Rakibin doğrudan isteği kapatılıyor.
    - Devirde görüntü kesintisiz geçiyor (eski görüntü ~0,4 sn daha kalıyor).
    - Tur Sonunda ve Tur Açılışında Canlı Yayın kapanıyor, yeni yarışta ~0,5 sn içinde yeniden kuruluyor.
    - İzleyicinin Takım seçimi Tur boyunca korunuyor. Kapat/aç tercihi çalışıyor.
    - Zorla koparılan bağlantı ~3 sn'de geri geliyor ve Maç bu sırada sürüyor.
  - **Denenmeyenler:**
    - Gerçek Maç ekranı ve Mini Oyunlarla uçtan uca akış. `startFeed` çağrısı yalnızca kodda; 03'te ekranla birlikte denenecek.
    - Ayrı makineler ve gerçek ağ.
    - İzleyici seçiminin sabitlenmesi `LiveFeed` içinde ve testsiz.
