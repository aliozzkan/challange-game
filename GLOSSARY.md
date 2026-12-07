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

**Oda Sahibi** (`RoomOwner`):
Odayı kuran, Lobide Maç ayarlarını seçen, Takımları oluşturup silen ve Oyuncuları Takımlara atayan Oyuncu. Odadan ayrılırsa Oda kapanır.
_Avoid_: Host, admin, yönetici, kurucu

**İzleyici** (`Spectator`):
Odada bulunan ama o Maçta hiçbir Takıma atanmamış Oyuncu. Maç sırasında Odaya katılan herkes Maç bitene kadar İzleyicidir.
_Avoid_: Seyirci, yedek

**Takım** (`Team`):
Aynı Sayı için birlikte yarışan Oyuncular grubu. Bir Maçta 2, 3 ya da 4 Takım olur. Bütün Takımların Oyuncu sayısı eşittir ve bir Takımda tek bir Oyuncu da olabilir.
_Avoid_: Grup, ekip, taraf

### Maç

**Maç** (`Match`):
Lobide seçilen Hedef Sayı ve Maç Süresiyle oynanan, art arda gelen Turların bütünü. Hedef Sayıya ilk ulaşan Takım ya da Maç Süresi bittiğinde en çok Sayısı olan Takım kazanır.
_Avoid_: Oyun, oturum, karşılaşma

**Hedef Sayı** (`TargetScore`):
Bir Takımın Maçı kazanmak için toplaması gereken Sayı miktarı.
_Avoid_: Skor limiti, bitiş skoru

**Maç Süresi** (`MatchDuration`):
Maçın en fazla ne kadar süreceği. Bittiğinde o anda süren Tur tamamlanır, ardından en çok Sayısı olan Takım kazanır.
_Avoid_: Zaman limiti, sayaç

**Final Turu** (`FinalRound`):
Maç Süresi bittiğinde en çok Sayıya sahip Takımlar berabereyse kazananı belirlemek için oynanan ek Tur. Yalnızca berabere kalan Takımlar oynar.
_Avoid_: Uzatma, tie-break, altın gol

### Yarış

**Tur** (`Round`):
Takımların tek bir Sayı için yarıştığı bölüm. Bir Takımın son Etabı tamamlandığında biter ve Sayıyı o Takım alır.
_Avoid_: Raund, el, bölüm, seviye

**Sayı** (`Point`):
Bir Turu ilk bitiren Takımın kazandığı ödül. Miktarı Turun ne kadar hızlı bitirildiğine göre artar. Bir Takımın Maç boyunca topladığı Sayıların toplamı da o Takımın Sayısı olarak anılır.
_Avoid_: Skor, puan, gol

**Etap** (`Leg`):
Bir Turun sıradaki aşaması. Her Takımdan o sırada bulunan bir Oyuncu Etabı oynar ve aynı Etapta bütün Takımlara aynı Mini Oyun gelir. Oyuncuların Etap sırası her Turda karıştırılır.
_Avoid_: Sıra, aşama, adım, challenge

**Devir** (`Handoff`):
Bir Oyuncu Etabını tamamladığında yarışın Takımındaki bir sonraki Oyuncuya geçmesi. Sıradaki Oyuncu bağlı değilse Devir olmaz ve aynı Oyuncu sonraki Etabı da oynar.
_Avoid_: Pas, transfer

**Mini Oyun** (`MiniGame`):
Bir Etapta oynanan kısa beceri oyunu, örneğin hızlı yazma ya da yazının rengine göre seçim yapma. Başarısız olunmaz, yalnızca daha yavaş tamamlanır. Oyunda belirli bir Mini Oyun havuzu vardır.
_Avoid_: Challenge, görev, bulmaca
