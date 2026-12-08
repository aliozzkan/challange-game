# Mini Oyunlar 120 Hz ekranlarda yarı hızda çalışıyor

Status: needs-triage
Blocked by: -

## Neden

- `MiniGame.dt` (`picker/MiniGame.ts:~265`) Phaser'ın `loop.rawDelta`'sını kullanıyor. `a757e80` ile eklenen
  `fps: { limit: 60 }` sınırı varken Phaser `TimeStep.stepLimitFPS` çalıştırır: `rawDelta` son ekran karesinin
  aralığıdır, oyunun güncellemesi ise birkaç ekran karesinde bir çalışır. 120 Hz ProMotion ekranda güncelleme her
  2. karede gelir; `rawDelta` ~8,3 ms, gerçek adım ~16,7 ms'dir. 144 Hz'de oran ~1/3'tür.
  (Phaser kodu okunarak doğrulandı: `node_modules/phaser/src/core/TimeStep.js` `stepLimitFPS`.)
- Sonuç: `dt` kullanan Jumper, Runner, Flappy, Breakout, Crossing ve Shooter 120 Hz ekranda yarı hızda oynuyor.
  Etap Süresi duvar saatiyle ölçüldüğü için bu Oyuncular daha uzun Etap Süresi alıyor: cihazlar arası adaletsizlik.
- `onetap.ts:46,123,170,403` `Math.min(this.game.loop.delta, 50) / 1000` ile doğru süreyi hesaplıyor, ama
  temel sınıfı kullanmadığı için kod dört kez kopyalanmış.
- Modülde dört farklı saat var: `loop.delta`, `rawDelta`, `time.now` (Timing, Bridge, Anagram) ve geri sayımda
  `Date.now()` (`MiniGame.ts:163,198`).
- `dt`'nin `/** */` yorumu artık yanlış: "rawDelta: … kare hızı düşen bilgisayarda oyun ağır çekime girmesin".

## Yapılacaklar

- `dt`, `loop.delta`'yı adlandırılmış bir üst sınırla (`MAX_FRAME_MS = 50`) kullanır. Yorum gerçek nedeni anlatır:
  `fps.limit` varken `loop.delta` güncellemeye kadar biriken süredir.
- `onetap.ts`'deki dört kopya `this.dt`'yi kullanır.
- Geri sayım `Date.now()` yerine sahnenin saatini (`this.time.now`) kullanır; Mini Oyunlarda tek saat kalır.
- Saniye hesabı Phaser'sız saf bir fonksiyon olur (`frameSeconds(loopDelta)`) ve test edilir.

## Kural

CODING_STANDARDS: Genel 4 (kök neden), Anlaşılırlık 1 (tutarlılık), Yorumlar 6 (yanlış niyet yorumu).

## Doğrulama

- `frameSeconds` testleri: normal adım, üst sınır.
- Tarayıcıda 60 Hz ve 120 Hz ekranda (ya da Chrome DevTools > Rendering ile yenileme hızı değiştirilerek) Tower ve
  Flappy aynı sürede aynı mesafeyi alıyor. Ölçüm bu dosyanın sonuna yazılır.
- Bütün Mini Oyunlar açılıp oynanır; hareketin hızı 60 Hz'de değişmedi.

Boyut: S
