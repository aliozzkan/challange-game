# Mini Oyunlar 120 Hz ekranlarda yarı hızda çalışıyor

Status: resolved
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

## Comments

### Çözüm

- Kare süresi saf `frameStepMs(now, previous)` ile hesaplanıyor (`picker/frameStep.ts`, testi `tests/frameStep.test.ts`):
  iki oyun güncellemesinin zaman damgası farkı, `MAX_FRAME_MS = 50` ile sınırlı. `MiniGame.update` her güncellemede
  bir kez hesaplar, `dt` onu döndürür.
- Planlanan `loop.delta` kullanılmadı: Phaser onu yumuşatıyor (`smoothDelta`), ilk yazarın "kare hızı düşünce ağır
  çekime girmesin" amacına ters düşerdi. Zaman damgası farkı hem yumuşatılmamış hem de kare sınırında doğru.
- `onetap.ts`'deki dört kopya `this.dt`'yi kullanıyor.
- Geri sayımdaki `Date.now()` bilerek bırakıldı: sahnenin saati (`this.time.now`) yalnızca sahnenin güncellemesinde
  yenileniyor, `create` sırasında bir önceki koşudan kalma (ya da açılıştaki) değeri gösteriyor. Geri sayım hem
  başlangıcını hem kontrolünü `Date.now()` ile yaptığı için kendi içinde tutarlı.

### Ölçüm

Tarayıcıda Phaser döngüsü durdurulup `stepLimitFPS` sahte zaman damgalarıyla sürüldü (Runner oynarken, 2 sn duvar
saati). Oyunun saati:

| Ekran | Eski (`rawDelta`) | Yeni |
|---|---|---|
| 60 Hz | 2,00 sn | 2,00 sn |
| 120 Hz | 1,02 sn | 1,99 sn |
| 144 Hz | 0,84 sn | 2,01 sn |
| 30 Hz | 1,97 sn | 1,98 sn |

29 Mini Oyunun hepsi 120 Hz benzetiminde açılıp başlatıldı; hata yok. Gerçek bir ProMotion ekranda elle deneme
yapılmadı.
