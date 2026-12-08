# Arcade Mini Oyunları: ortak geometri ve tek model/çizim düzeni

Status: resolved
Blocked by: 02, 23

## Neden

- Elle yazılmış çarpışma kontrolleri: breakout `:84, 96-97`, shooter `:72`, runner `:96-97`, flappy `:81-82`,
  jumper `:85`, crossing `:80`. Toleranslar (`+ 14`, `< 31`) okunamıyor ve ayarlanamıyor.
- Sınırlama (clamp) breakout `:76, 86`, shooter `:62`; basılı ok tuşundan yön hesabı breakout `:74`, jumper `:71`,
  shooter `:61`; oyun alanı sınırları `LEFT = 62 / RIGHT = 962 / TOP = 150` dört oyunda tekrar.
- Model/çizim ayrımı oyundan oyuna farklı: flappy, runner, jumper ve crossing durumu alanlarda tutup `render()`'da
  çiziyor; breakout ve shooter Phaser nesnelerini model olarak kullanıyor (`ball.x += …`); shooter oyun durumunu
  tipsiz `setData('home'/'row')` ile tutuyor (`:39-40, 50-51`).
- Flappy (`:69-94`) ve runner (`:81-109`) aynı kayan parkur mantığını yazıyor: kaydır, yalnızca sıradaki engeli
  denetle, çarpınca `RETRY_DISTANCE` geri sar, sağ kenarı geçince "geçildi" say.
- [kesin] Bayrak argüman: runner `render(false)` / `render(isDucking)` (`:67, 70, 108`).

## Yapılacaklar

- Saf `arcade/geometry.ts`: `overlaps(a, b)` (merkez + yarı boyut), `clamp`; ortak `FIELD` sınırları;
  `MiniGame.horizontalInput()`.
- Breakout ve shooter diğerleri gibi model alanları + `render()`.
- Saf `passedObstacle(...)` ve `retryScroll(...)`; daha fazla soyutlama yok (KISS).
- Runner'da `isDucking` alana; `render()` argümansız.

## Kural

CODING_STANDARDS: Anlaşılırlık 1, 3; Kod kokuları 5; Fonksiyonlar 6 [kesin].

## Doğrulama

- `overlaps` testleri (sınır durumu: değme = çarpma değil), `passedObstacle` testleri.
- Tarayıcıda altı arcade oyunu oynanır; çarpışma hissi değişmedi.

Boyut: M

## Comments

### Çözüm

- Saf `src/game/prototype/arcade/geometry.ts`: `FIELD` (`left 62`, `right 962`, `top 150`), `Box` (merkez + yarı
  boyut), `overlaps(a, b)` (kenarların değmesi çarpma değil: iki eksende de katı `<`), `clamp`,
  `passedObstacle(obstacle, player)` (engelin sağ kenarı oyuncunun sol kenarının katı solunda) ve
  `retryScroll(obstacleX, playerX, retryDistance)`. Kayan parkurun geri kalanı (yalnızca sıradaki engeli denetle,
  geç/çarp dalları) oyunlarda kaldı; daha fazla soyutlama yok.
- `MiniGame.horizontalInput()`: Breakout, Shooter ve Jumper'daki basılı ok tuşu hesabı.
- Breakout ve Shooter artık durumu alanlarda tutup `render()`'da çiziyor: Breakout `paddleX`, `ball`
  (`x, y, vx, vy`), tuğlalar `{ box, body }`; Shooter `shipX`, tipli `Target` (`home`, `row`, `box`, `body`;
  `setData('home'/'row')` kalktı) ve `Bullet`. Tuğla kırma (`breakBrick`) ve mermi (`fire`, `moveBullet`) ayrı
  metotlar; bitişte (`win`) diğer oyunlar gibi `render()` çağrılmadan dönülüyor.
- Flappy: kapının iki borusu saf `pipes(x, gapCenter)` ile kutu olarak kuruluyor; aynı kutular hem çizimde hem
  çarpışmada (`overlaps(bird, top) || overlaps(bird, bottom)`) ve geçişte (`passedObstacle(top, bird)`) kullanılıyor.
- Runner: oyuncu ve engel kutusu `overlaps` ile; `isDucking` alan, `render()` argümansız.
- Crossing: araç konumu `carBox(car)` ile modelden hesaplanıyor (çarpışma artık `car.body.x`'i okumuyor); çarpışma
  `overlaps(carBox, player)`.
- Jumper: `FIELD` ve `horizontalInput()`; iniş toleransı `LANDING_REACH = 14`.

Kararlar (çarpışma davranışı değişmedi; her karşılaştırma kod okunarak denetlendi):

- Eskiden bütün kutu çarpışmaları katı `<` idi, yani tek `overlaps` hepsine yetiyor; oyun başına tolerans
  gerekmedi. Toleranslar kutu boyutuna çevrildi: Shooter'ın `< 31` / `< 29`'u hedef (56×36) ve merminin (6×22)
  yarı boyutlarının toplamı; Breakout'taki `9` raketin yarı yüksekliği (`PADDLE_H = 18`); Crossing'deki `+ 18`
  oyuncunun çizilen 40'lık karesinden her yanda 2 piksel dar çarpışma kutusu (`PLAYER_HIT_HALF`).
- Crossing'deki "aynı şerit mi / kaldırımda mı" denetimi kutunun dikey boyutuna devredildi: şeritler 70 piksel
  aralıklı, araç yarı yüksekliği 22 + oyuncu 18 = 40 < 70, yani yalnızca aynı satırdaki araç değebilir; kaldırımda
  araç yok.
- Runner ve Flappy'de dikey denetim önceden kenar karşılaştırmasıydı (`head < bottom && feet > top`,
  `|y - boşluk| > GAP/2 - BIRD_R`); merkez + yarı boyuta çevrilince matematiksel olarak aynı, katılık da aynı.
  Sınıra yakın değerlerde iki yazımın kayan nokta işlemleri de kesin (büyüklükler 1024'ün altında, sabitler 0,5'in
  katı), yani sınırda bile aynı sonucu veriyor. Flappy'de tavan sınırlandığı ve yere çarpma ayrı denetlendiği için
  boruların dış kenarları (tavan, yer) sonucu değiştirmiyor.
- Runner'da eğilirken çizilen dikdörtgen 16 piksel geniş ama çarpışma genişliği ayaktaki gibi `PLAYER_W`; korundu
  ve yorumla yazıldı.
- Jumper'ın inişi kutu çarpışması değil (ayakların bu karede platformun üst yüzünü geçmesi), `overlaps`'a
  çevrilmedi; yalnızca `+ 14` adlandırıldı.
- `clamp(value, min, max)` eskisiyle aynı sırada (`Math.max(min, Math.min(max, value))`) hesaplıyor.
- `FIELD`'a alt sınır eklenmedi: Breakout (740/745) ve Flappy (720) farklı, ortak bir alt kenar yok.
- Diğer sihirli sayılar (renkler, dizilim, `- 110`, `1250`, `1.7` …) issue 27'ye bırakıldı.

Kapsam dışı görülenler (düzeltilmedi):

- Crossing'de başlangıç sütunu `6` iki yerde ve `colX` içinde tekrar (issue 27).

### Doğrulama

- HEAD'in temiz bir kopyasında (`git worktree`, yalnızca bu issue'nun değişiklikleri; ana çalışma ağacında başka
  ajanların yarım değişiklikleri vardı): `npm run typecheck` temiz, `npm test` 295/295, `npm run lint` 0 hata.
- Çarpışma eşdeğerliği her oyun için kod okunarak denetlendi (yukarıdaki kararlar).
- Kullanıcı kararıyla atlandı: `overlaps` ve `passedObstacle` testleri, tarayıcıda altı arcade oyununun oynanması.
