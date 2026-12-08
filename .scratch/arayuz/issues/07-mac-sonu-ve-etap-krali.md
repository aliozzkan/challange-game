# Maç Sonu Ekranı ve Etap Kralı

Status: ready-for-agent
Blocked by: 03, 05

Maç bittiğinde her Oyuncu kazanıp kazanmadığını açıkça hisseder ve Maçın Etap Kralı ilan edilir. Kararlar `../spec.md` içinde.

## Yapılacaklar

- Kişiye özel büyük yazı: kazanan Takımda "ZAFER!", diğer Takımlarda "MAĞLUBİYET", İzleyicilerde "KAZANAN: KIRMIZI". Kazananda zafer, kaybedende mağlubiyet melodisi; İzleyicide ses yok.
- Kazanan Takımın Avatarlarıyla bir podyum ve nihai Skor Tablosu.
- Bugünkü özel bitiş durumları da kişiye özel gösterilir: "Diğer Takımlar ayrıldı" ve "Bütün Takımlar ayrıldı".
- **Etap Kralı:**
  - Maç boyunca en çok Etap Sonucu birinciliği alan Oyuncu, yanında birincilik sayısı.
  - Yalnızca en az bir rakip Takımın da tamamladığı Etaplar birincilik sayılır.
  - Berabere kalanların hepsi Etap Kralıdır.
  - Hiç birincilik yoksa Etap Kralı gösterilmez.
  - Oda Sahibi hesaplar ve herkese yayar.
- Maç sonu Geri Bildirim penceresi kutlamadan yaklaşık 4 saniye sonra açılır. Bugün hemen açılıyor (`Match.ts`).
- "LOBİYE DÖN" düğmesi yeni dile geçirilir.

## Kabul

- Kazanan Takımdaki Oyuncu "ZAFER!", kaybeden Takımdaki Oyuncu "MAĞLUBİYET" görüyor.
- İki Oyuncu eşit birincilikteyse ikisi birden Etap Kralı olarak gösteriliyor.
- Geri Bildirim penceresi kutlamanın üstüne hemen binmiyor.

## Comments
