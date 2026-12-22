> Taşındı: SMY-8 (Multica)

# Mini Oyunların tek tek geçişi

Bütün Mini Oyunlar prototipten çıktı ama hiçbiri oyun olarak bitmiş değil: süreleri ilk tahmin, tanıtımları uzun ve
anlaşılmıyor, Oyuncu kendini oyunda görmüyor. Bu belge, havuzda kalan her Mini Oyunun tek tek ve ayrıntılı ele
alınmasının kararlarını toplar. Kararlar 2026-12-08 tarihli sorgulama oturumundan.

Kapsam yalnızca Mini Oyunlar. Maç, Oda ve Canlı Yayın kodu bu işin dışında.

## Sıra

1. Paralel: Etap tohumu (05), Kılavuz ve Kalan iskeleti (06), Kılık altyapısı (08). Bu sırada Oyuncu, Geri Bildirim
   yorumlarına ve oylarına bakarak eleme planını çıkarır (03).
2. Kılığı olmayan Mini Oyunlarda Avatar (07), 06'dan sonra.
3. Pilot: Uzay Nişancısı (09). Kılavuz, Kalan ve Kılık birlikte ilk kez burada yapılır; arkadaşlara oynatılır.
   Pilot sonucuna göre issue şablonu düzeltilir.
4. Oduncu (10) ve Boruları Çevir (11): klavye ve fare için Kılavuzun ikinci ve üçüncü denemesi.
5. Eleme planında kalan diğer Mini Oyunlar, her biri kendi issue'suyla, aşağıdaki şablonla.

Kod kalitesi geçişi (`.scratch/kod-kalitesi/`) bu işten önce bütün Mini Oyunlar için yapıldı. Tek tek geçişte
dokunulan kod `CODING_STANDARDS.md`'ye izci kuralıyla uyar; ayrı bir kod kalitesi geçişi planlanmaz.

## Kararlar

- **Eleme yalnızca beğeniye göre.** Kararı Oyuncu, Geri Bildirim yorumlarını ve Mini Oyun oylarını okuyarak verir.
  Süre aralığının dışında kalmak ya da mekaniği başka bir Mini Oyunla çakışmak eleme sebebi değildir.
- **Süre.** Bir Mini Oyun 15–40 sn sürer; ortalama bir Oyuncu için hedef 30 sn. Ayar, Oyuncunun (bu oyunları çok
  oynamış olan) kendi süresiyle yapılır: onun için hedef yaklaşık 25 sn. Soru, hedef ve engel sayıları buna göre
  değiştirilir.
- **Cihaz.** Şimdilik klavye ve fare. Mobil ileride gelecek; bugün hiçbir karar onu dışarıda bırakmaz. Her Mini
  Oyun issue'sunda dokunmatikte nasıl oynanacağına dair tek satır not durur, uygulanmaz.
- **Aynı dizi.** Aynı Etapta bütün Takımlar aynı soru ve engel dizisini görür (GLOSSARY: Etap). Bu, Etabın
  zorluğunu adil kılar ve Etap Sonucunu anlamlı yapar.
- **Kılavuz cümlenin yerini alır.** Kural cümleleri (`games.ts` `help`) tamamen kalkar. Kılavuz: kontrol simgeleri
  ve en fazla üç kelimelik amaç. Tur Açılışında, Etap başındaki geri sayımda ve oyun boyunca aynı Kılavuz görünür.
  Yanlışın sonucu Kılavuzda anlatılmaz, oynarken görülür. Simgeler ilk aşamada sabittir.
- **Kalan.** Oyun sırasında üst ortada, Mini Oyunun adının yerinde büyük yazılır ve her düşüşte kısa bir vurgu
  yapar. Sağ üstteki küçük `3/10` kalkar.
- **Kılık** (ADR 0004). Oyuncunun bir şekli yönettiği Mini Oyunlarda her Avatarın elle çizilmiş kendi Kılığı
  vardır. Kılıklar Avatarlar gibi kodda harf dizileridir. Kılığı henüz çizilmemiş Avatar, o Mini Oyunun ortak
  şeklinin Avatarın paletiyle boyanmış hâlini kullanır.
- **Kılık akışı.** Her Mini Oyun için: üç Kılık fikri Ayı üzerinde çizilir, Oyuncu birini seçer; seçilen fikirle 12
  Avatar çizilir, Oyuncu yan yana bakıp düzeltme ister. Seçenekler ve 12 Kılık, PNG'ye çevrilerek tek bir HTML
  sayfasında gösterilir.
- **Kılığı olmayan Mini Oyunlar** (Stroop, Hızlı Yazma, kelime ve sayı oyunları): Avatar Kalanın yanında olduğu
  gibi durur ve doğru ya da yanlışa kısa bir tepki verir.

## Mini Oyun issue şablonu

Her Mini Oyun issue'su bu başlıklarla başlar ve bir çalışma oturumudur: Oyuncu oynar, birlikte tasarlanır, ajan
uygular.

- **Kılavuz:** kontrol simgeleri ve en fazla üç kelimelik amaç.
- **Kalan:** neyin sayıldığı ve başlangıç değeri.
- **Süre:** Oyuncunun ölçülen süresi, hedef ~25 sn, değiştirilen sabitler.
- **Kılık:** şekil yönetilen bir Mini Oyunsa üç fikir, seçilen ve 12 Avatarın durumu; değilse "Kılık yok".
- **Tasarım fikirleri:** serbest.
- **Dokunmatik notu:** tek satır, uygulanmaz.

Şekil yönetilen Mini Oyunlar (Kılık gerekenler), koddan ilk tahmin: Uzay Nişancısı, Tuğla Kırma, Karşıya Geç, Kutu
İtme, Kanat Çırp, Engelli Koşu, Yukarı Zıpla, Köprü Kur, Oduncu. Her issue kendi Mini Oyunu için kesinleştirir.
