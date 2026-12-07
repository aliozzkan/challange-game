# Hızlı Yazma Mini Oyunu

Status: needs-triage

Ekrana rastgele ve birbirinden farklı 14 Türkçe kelime gelir ve Oyuncu bunları aynen yazar. Yanlış harf Oyuncuyu ilerletmez. Büyük ve küçük harf fark etmez; Türkçe kurala göre I harfi ı, İ harfi i sayılır.

## Kararlar

- Oyun yalnızca Türkçe klavyeli Oyuncular için. Kelimelerde ş, ğ, ı, ç, ö, ü harfleri bilerek kullanılıyor.
- Yanlış harfin ek bir cezası yok: ilerleyememek yeterince zaman kaybettiriyor.
- Bir oyunda 14 kelime yazılır (yaklaşık 80 harf). 10 kelime kısa geldi.
- Klavye Phaser'ın klavye sistemiyle değil, doğrudan tarayıcının `keydown` olayıyla dinlenmeli. Phaser aynı karede gelen birden fazla tuşu tekrar tekrar işliyor: denemede 10 hızlı tuş 46 kez işlendi. Bu kural bütün Mini Oyunlar için geçerli.

Prototip kodu: `prototype/hizli-yazma-mini-oyun` dalı, `src/game/prototype/typing/`.

## Comments
