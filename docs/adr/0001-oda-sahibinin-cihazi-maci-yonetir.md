---
status: accepted
---

# Maçı Oda Sahibinin cihazı yönetir (host modeli)

Maçın otoritesi ayrı bir oyun sunucusu değil, Oda Sahibinin tarayıcısıdır: Etap sonuçlarına, Turun kim tarafından kaç saniyede bitirildiğine ve Sayılara Oda Sahibinin cihazı karar verir, diğer Oyuncular ona bağlanır. Haxball'daki gibi oyun sunucusu barındırma maliyeti olmasın diye bu yol seçildi. Oda Sahibi ayrılınca Odanın kapanması da bu modelin doğal sonucudur.

## Considered Options

- **Sunucu otoritesi** (herkes ortak bir oyun sunucusuna bağlanır, Oda Sahibi yalnızca yetkili bir Oyuncudur): bütün Oyunculara eşit gecikme ve hileye karşı daha iyi koruma sağlar. Sunucu barındırma gerektirdiği için reddedildi.

## Consequences

- Sayı miktarı Tur süresine bağlı olduğundan, Oda Sahibinin sıfır gecikmesi ona küçük bir hız avantajı verir ve Oda Sahibi isterse sonuçları değiştirebilir. Bu risk bilerek kabul edildi.
- Oyuncuların Oda Sahibine doğrudan bağlanabilmesi, açık Odaların listelenmesi ve Oda linklerinin çalışması için yine de küçük bir eşleştirme sunucusu gerekir. Bu sunucu Maçı yönetmez.
