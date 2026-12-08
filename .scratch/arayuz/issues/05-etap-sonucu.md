# Etap Sonucu

Status: resolved
Blocked by: 02

Etabını bitiren Oyuncu, aynı Etabı oynayan rakiplerine göre kaçıncı olduğunu görür. Bu, Oyuncuya Takımdan bağımsız kişisel bir kazanma ya da kaybetme anı verir. Kararlar `../spec.md` içinde.

## Yapılacaklar

- **Hesaplama:**
  - Sıralama Etap Süresine göre yapılır, karşılaştırılan Oyuncular aynı Turun aynı Etabını tamamlamış diğer Takımlardandır.
  - Kesilmiş Etaplar sıralamaya girmez.
  - Etap Süresini Oyuncunun kendi cihazı ölçer. Bu bugün de böyle (`completeLeg(legMs)`, ADR 0002 ve eki).
  - Sırayı Oda Sahibi hesaplar ve herkese yayar.
- **Kart** (Etap bitince Mini Oyun ekranında yaklaşık 2,5 sn, bugünkü anında `Match`'e dönüşün yerine):
  - Etap Süresi, o anki sıra ("şimdilik 1.") ve Devrin kime geçtiği ("Devir → Ayşe"). Ses çalmaz.
  - Etabı henüz hiçbir rakip tamamlamadıysa kart "şimdilik 1." ya da Tur bittiyse "Rakipler bu Etaba yetişemedi" yazar.
- **Devir olmadıysa** (sıradaki Oyuncu bağlı değilse) aynı Oyuncu sonraki Etabı da oynar. Bu durumda kart sonraki Mini Oyunun 3 sn'lik geri sayımının üstünde gösterilir, Takıma ek bekleme getirmez.
- **Rozet:** Maç ekranında (ve yarış şeridinde, yer varsa) o Etabın yanında 🥇/🥈/🥉 rozeti kalır. Rakipler bitirdikçe güncellenir. Rakipsiz kalan Etapta rozet çıkmaz.
- Etap Sonuçları Maç boyunca saklanır, çünkü issue 07'deki Etap Kralı bunlardan hesaplanır.

## Kabul

- 2 Takımlı bir Maçta iki Oyuncu aynı Etabı bitirince daha kısa sürede bitiren 🥇 alıyor. Sonra bitiren Oyuncunun ilk "şimdilik 1." kartı Maç ekranında 🥈 rozetine dönüşüyor.
- Devir olmadığında Takımın yarışı Etap Sonucu kartı yüzünden gecikmiyor.

## Comments

- 2026-12-08 — Uygulandı.
  - Sıra `legStanding` ile, Oda Sahibinin yaydığı Etaplardan (`MatchSnapshot.legs`) hesaplanır. Etap Süresi bilinmeyen Etap sıralamaya girmez. Testler: `tests/MatchState.test.ts`.
  - Kart Mini Oyun ekranında 2,5 sn: süre, "Şimdilik N.", "Devir → Ad". Turu bitiren Etapta 1,5 sn ve "Rakipler bu Etaba yetişemedi".
  - Devir olmadıysa kart beklemeden sonraki Mini Oyunun geri sayımında küçük bir not olarak çıkar.
  - Rozetler Maç ekranındaki Takım sütunlarında (yalnızca rakipli Etaplarda 1., 2., 3. için madalya; rakipsiz Etapta rozet yok). Yarış şeridinde yer olmadığı için rozet yok.
  - Botlar artık Etap Süresi bildiriyor.
  - Tarayıcıda denendi: kart ve 4 Takımlı panoda rozetler. Devir olmadığındaki not yalnızca kodda; görüntüsü denenmedi.
