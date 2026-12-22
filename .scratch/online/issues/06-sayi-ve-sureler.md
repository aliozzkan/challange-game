> Taşındı: SMY-24 (Multica)

# Hıza Göre Sayı, Maç Süresi ve Final Turu

Status: ready-for-human

`GLOSSARY.md` Maçı Hedef Sayı **ve Maç Süresi** ile tanımlıyor, Sayıyı "Turun ne kadar hızlı bitirildiğine göre artan" bir ödül olarak veriyor ve beraberlikte Final Turu öngörüyor. Kod bunların hiçbirini yapmıyor (`MatchState.ts` başlık notu): Turu kazanan her zaman 1 Sayı alır, Maç yalnızca Hedef Sayıyla biter. (`02-takimlar-ve-mac.md` içindeki geçici varsayılanlardan taşındı.)

## Karar gerektiren

- ~~Sayı hızla nasıl artacak?~~ **Ertelendi:** hıza göre Sayı yapılmayacak (karar S1, SMY-24); Turu ilk bitiren Takım 1 Sayı kazanır. Ölçüm verisi gelince ayrı issue olarak yeniden ele alınacak.
- Maç Süresi Lobide seçilecek mi, hangi aralıkta?
- Berabere kalan Takımlar için Final Turu kuralları.

Kararlar verilince uygulama net bir görevdir ve `ready-for-agent` yapılabilir.

## Comments

- 2026-12-08 — Hıza göre Sayı formülüne karar verirken gerçek Tur Süresi dağılımı işe yarar: `.scratch/olcumleme/` Tur ve Etap Sürelerini kaydedecek.
