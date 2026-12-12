# Oyun

Takımların bayrak yarışı mantığıyla, sırayla Mini Oyunları tamamlayarak her Turun Sayısını kazanmaya çalıştığı, en fazla 12 kişilik çevrimiçi bir oyun.

## Language

### Oda ve katılım

**Oda** (`Room`):
En fazla 12 Oyuncunun bir araya geldiği oyun alanı. Adı vardır, herkese açık ya da şifreli olabilir ve bir linkle paylaşılabilir.
_Avoid_: Sunucu, masa, kanal

**Lobi** (`Lobby`):
Odanın, Maç başlamadan önce Oyuncuların beklediği ve Maç ayarlarının seçildiği durumu. Ayrı bir yer değildir.
_Avoid_: Bekleme odası

**Oyuncu** (`Player`):
Bir Odaya katılmış kişi.
_Avoid_: Kullanıcı, katılımcı

**Avatar** (`Avatar`):
Oyuncunun Odada kendini temsil eden karakteri. Oyuncu bunu sabit bir havuzdan seçer. Aynı Odada birden fazla Oyuncu aynı Avatarı seçebilir. Oyuncunun bir şekli yönettiği Mini Oyunlarda Kılığıyla, diğerlerinde olduğu gibi görünür.
_Avoid_: Karakter, profil resmi, ikon

**Kılık** (`Guise`):
Bir Avatarın, Oyuncunun bir Mini Oyunda yönettiği şekle dönüşmüş hâli (ör. Ayının uzay gemisi). Her Avatarın her böyle Mini Oyun için kendine ait, ayrı çizilmiş bir Kılığı vardır.
_Avoid_: Form, skin, kostüm, araç, karakter

**Tepki** (`Reaction`):
Bir Oyuncunun Odadaki herkese gönderdiği, hazır bir listeden seçilen kısa duygu işareti (ör. 🔥, 👏). Serbest yazı içermez.
_Avoid_: Emoji, sohbet, mesaj

**Oda Sahibi** (`RoomOwner`):
Odayı kuran, Lobide Maç ayarlarını seçen, Takımları oluşturup silen ve Oyuncuları Takımlara atayan Oyuncu. Odadan ayrılırsa Oda kapanır.
_Avoid_: Host, admin, yönetici, kurucu

**İzleyici** (`Spectator`):
Odada bulunan ama o Maçta hiçbir Takıma atanmamış Oyuncu. Maç sırasında Odaya katılan herkes Maç bitene kadar İzleyicidir.
_Avoid_: Seyirci, yedek

**Takım** (`Team`):
Aynı Sayı için birlikte yarışan Oyuncular grubu. Bir Maçta 2, 3 ya da 4 Takım olur. Bütün Takımların Oyuncu sayısı eşittir ve bir Takımda tek bir Oyuncu da olabilir. Maç sırasında bir Takımın bağlı hiçbir Oyuncusu kalmazsa Takım o Maçtan **elenir**: bir daha Tur oynamaz, Sayısı Skor Tablosunda kalır ve Maç boyunca geri dönmez. Elenmeyen tek Takım kaldığında Maçı o kazanır (Hedef Sayıya ulaşmamış olsa da).
_Avoid_: Grup, ekip, taraf

### Maç

**Maç** (`Match`):
Lobide seçilen Hedef Sayı ve Maç Süresiyle oynanan, art arda gelen Turların bütünü. Hedef Sayıya ilk ulaşan Takım ya da Maç Süresi bittiğinde en çok Sayısı olan Takım kazanır. Kazanan belli olmadan Oda kapanırsa (Oda Sahibi ayrılırsa) Maç **yarım kalır**.
_Avoid_: Oyun, oturum, karşılaşma

**Hedef Sayı** (`TargetScore`):
Bir Takımın Maçı kazanmak için toplaması gereken Sayı miktarı.
_Avoid_: Skor limiti, bitiş skoru

**Maç Süresi** (`MatchDuration`):
Maçın en fazla ne kadar süreceği. Bittiğinde o anda süren Tur tamamlanır, ardından en çok Sayısı olan Takım kazanır. Bir Maçın gerçekte ne kadar sürdüğü Maç Süresi değildir.
_Avoid_: Zaman limiti, sayaç

**Final Turu** (`FinalRound`):
Maç Süresi bittiğinde en çok Sayıya sahip Takımlar berabereyse kazananı belirlemek için oynanan ek Tur. Yalnızca berabere kalan Takımlar oynar.
_Avoid_: Uzatma, tie-break, altın gol

**Skor Tablosu** (`Scoreboard`):
Takımların Sayılarına göre sıralandığı, Hedef Sayıya ne kadar kaldığını gösteren tablo.
_Avoid_: Puan tablosu, sıralama, leaderboard

### Yarış

**Tur** (`Round`):
Takımların tek bir Sayı için yarıştığı bölüm. Bir Takımın son Etabı tamamlandığında biter ve Sayıyı o Takım alır.
_Avoid_: Raund, el, bölüm, seviye

**Sayı** (`Point`):
Bir Turu ilk bitiren Takımın kazandığı ödül. Miktarı Turun ne kadar hızlı bitirildiğine göre artar. Bir Takımın Maç boyunca topladığı Sayıların toplamı da o Takımın Sayısı olarak anılır.
_Avoid_: Skor, puan, gol

**Etap** (`Leg`):
Bir Turun sıradaki aşaması. Her Takımdan o sırada bulunan bir Oyuncu Etabı oynar. Aynı Etapta bütün Takımlara aynı Mini Oyun, aynı soru ve engel dizisiyle gelir; bir Takımın Etabı rakibinkinden kolay gelmez. Oyuncuların Etap sırası her Turda karıştırılır.
_Avoid_: Sıra, aşama, adım, challenge

**Devir** (`Handoff`):
Bir Oyuncu Etabını tamamladığında yarışın Takımındaki bir sonraki Oyuncuya geçmesi. Sıradaki Oyuncu bağlı değilse Devir olmaz ve aynı Oyuncu sonraki Etabı da oynar.
_Avoid_: Pas, transfer

**Etap Süresi** (`LegTime`):
Bir Oyuncunun bir Etabın Mini Oyununu açmasından bitirmesine kadar geçen süre; başlangıçtaki geri sayım dahil değildir. Etap tamamlanmadan biterse (Turu başka Takım kazandı ya da Oyuncu koptu) o ana kadar geçen süredir ve Etap **kesilmiş** sayılır.
_Avoid_: Oyun süresi, skor süresi

**Etap Sonucu** (`LegResult`):
Bir Etabı tamamlayan Oyuncunun, aynı Etabı tamamlayan diğer Takımların Oyuncuları arasında Etap Süresine göre kaçıncı olduğu. Kesilmiş Etaplar sıralamaya girmez. Turu kimin kazandığını etkilemez.
_Avoid_: Etap skoru, Etap kazananı, challenge sonucu

**Etap Kralı** (`LegKing`):
Bir Maçta en çok Etap Sonucu birinciliği alan Oyuncu. Yalnızca en az bir rakip Takımın da tamamladığı Etaplar birincilik sayılır. Berabere kalanların hepsi Etap Kralıdır.
_Avoid_: MVP, en iyi oyuncu, Maç yıldızı

**Tur Süresi** (`RoundTime`):
Bir Turun başlamasından bir Takımın son Etabını tamamlamasına kadar geçen süre. Tur Açılışını içermez. Sayının miktarını belirler.
_Avoid_: Raund süresi, Maç Süresi

**Tur Açılışı** (`RoundIntro`):
Her Turdan önce herkese birkaç saniye gösterilen hazırlık anı. Her Takımın o Turdaki Etap sırasını ve her Etabın Mini Oyununu tanıtır. Tur, Tur Açılışı bitince başlar.
_Avoid_: Hazırlık ekranı, intro, lobi

**Tur Sonu** (`RoundEnd`):
Bir Takım Turu bitirdiğinde herkese, o an Mini Oyun oynayanlara da, gösterilen an. Turu kimin aldığını ve kazanılan Sayıyı duyurur.
_Avoid_: Ara, mola, Tur arası

**Canlı Yayın** (`LiveFeed`):
Bir Etabı oynayan Oyuncunun Mini Oyun ekranının, Takım arkadaşlarından o an Mini Oyun oynamayanlara ve İzleyicilere canlı gösterilmesi. Rakip Takımlar birbirinin Canlı Yayınını görmez; İzleyici istediği Takımınkini seçer.
_Avoid_: İzleme, yayın, ekran paylaşımı, seyir

**Mini Oyun** (`MiniGame`):
Bir Etapta oynanan kısa beceri oyunu, örneğin hızlı yazma ya da yazının rengine göre seçim yapma. Başarısız olunmaz, yalnızca daha yavaş tamamlanır. Oyunda belirli bir Mini Oyun havuzu vardır.
_Avoid_: Challenge, görev, bulmaca

**Kılavuz** (`Guide`):
Bir Mini Oyunun nasıl oynandığını cümle kullanmadan gösteren küçük kutu: hangi tuşlarla ya da fareyle oynandığı simgelerle, amacı en fazla üç kelimeyle anlatılır (ör. ← → ve "Ağacı kes"). Tur Açılışında, Etap başındaki geri sayımda ve oyun boyunca ekranda aynı Kılavuz görünür.
_Avoid_: Tanıtım, talimat, açıklama, kurallar, info

**Kalan** (`Remaining`):
Mini Oyunun bitmesi için daha ne kadar iş yapılması gerektiği; oyun boyunca büyük yazılır ve her başarıda bir azalır (ör. 5 hedef vurulacaksa 5, 4, 3, 2, 1). İşin geri alınabildiği Mini Oyunda yanlış hamleyle artabilir (ör. Boruları Çevir'de yerinden çevrilen parça).
_Avoid_: Hedef, geri sayım, ilerleme, skor

### Geri Bildirim

**Geri Bildirim** (`Feedback`):
Bir Oyuncunun Oyun hakkında isteğe bağlı olarak bildirdiği görüş. İki yolla verilir: Maç sonunda (1–5 puan, kısa yazı ve o Maçta oynadığı her Mini Oyun için beğendim/beğenmedim) ya da yarış dışındaki herhangi bir anda serbest yazıyla. Oyuncunun kim olduğunu söylemez.
_Avoid_: Yorum, şikâyet, anket, değerlendirme
