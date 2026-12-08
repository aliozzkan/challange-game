# Yayın bağlantıları

Status: ready-for-agent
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
