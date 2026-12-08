# Mini Oyun, Etap elden alındıktan sonra hâlâ bitirilebiliyor

Status: resolved
Blocked by: -

## Neden

- BUG? (doğrulanmalı): Bridge (`onetap.ts:218-222, 262-277`) `keyup`'ı kendisi dinliyor ve bu dinleyici oynama
  aşamasına bağlı değil. Oyuncu BOŞLUK'u basılı tutarken başka bir Takım Turu bitirir ve `leave()` çalışır.
  Oyuncu tuşu bırakınca `release()` 250 ms sonra `win()` çağırır → `matchRun.done()` → `session.completeLeg()`,
  yani Etap çıkıştan sonra bitirilmiş olur; ya da `next()` ayrılmakta olan sahneye çizer.
- `miss()` (`MiniGame.ts:306-321`) `'finished'` aşamasını `'locked'`, kilit bitince de `'playing'` yapıyor.

## Yapılacaklar

- `win()` ve `miss()` aşama `playing` değilse hiçbir şey yapmaz.
- `MiniGame`'e `onKeyUp` kancası eklenir; Bridge kendi dinleyicisi yerine onu kullanır. Kanca da yalnızca
  `playing` aşamasında çağrılır.

## Kural

CODING_STANDARDS: Genel 4. Smell: Kırılganlık.

## Doğrulama

Elle: Maçta Bridge oynarken BOŞLUK basılı tut, bu sırada rakip Takım Turu bitirsin; tuşu bırak. Etap bitmiş
sayılmaz, konsolda hata yok. Tek başına Bridge normal oynanır.

Boyut: S

## Comments

### Çözüm

Doğrulama sonucu (düzeltmeden önce, tarayıcıda):

- Hata gerçek. Bridge'in kendi `keyup` dinleyicisi `leave()`'den sonra da `release()` çağırıyordu.
- Oda Sahibi tarafında zarar yok: geç gelen `legDone`'ı `MatchState.completeLeg` reddediyor (`phase !== 'racing'`).
  İki sekmeli Maçta Tur bittikten sonra gelen bitiş Sayıya yazılmadı. Kayıt da etkilenmiyor:
  `recorder.legTimeReported` yalnızca kabul edilen bitişte çağrılıyor. Geç `progress` de `setProgress` tarafından
  reddediliyor.
- Zarar Oyuncunun kendi cihazında:
  - Son platformda: `win()` → `matchRun.done()` çağrılıyor. Kaybeden Oyuncunun "TURU KAYBETTİNİZ" kartı, Takım
    renginde "TURU ALDINIZ!" kartıyla değişiyor. İkinci `showCard` eski süre çubuğunu siliyor ama tween'i sürüyor:
    konsolda `TypeError: Cannot read properties of null (reading 'setSize')`. `session.completeLeg`
    boşuna gönderiliyor, `finishedLeg` eski Etabın jetonu oluyor. Devir olmayan çok Etaplı Maçta `pendingNotice`
    da eski bir jetonla doluyor. İkisi de zararsız: sonraki Turun jetonu farklı, `playLeg` `pendingNotice`'i
    her seferinde sıfırlıyor.
  - Ara platformda: `next()` kapanmakta olan sahneye platformları yeniden çiziyor (kartın arkasında görünür)
    ve `reportProgress` gönderiliyor.
  - Köprü yetişmezse: `miss()` 'finished' → 'locked', 500 ms sonra 'playing' yapıyor; Yanlış sayısı artıyor,
    ekran sarsılıyor.
- Tuşu Etap elden gitmeden bırakıp 250 ms beklemenin içinde Etap elden giderse de `next()` aynı şekilde
  ayrılmakta olan sahneye çiziyordu.

Yapılanlar:

- `MiniGame.win()` ve `miss()` aşama `playing` değilse hiçbir şey yapmıyor.
- `MiniGame`'e `onKeyUp(key)` kancası eklendi; yalnızca `playing` aşamasında çağrılıyor. Bridge kendi `keyup`
  dinleyicisi yerine onu kullanıyor. Bridge'in kullanmadığı için kancaya `event` verilmedi.
- Bridge'in 250 ms'lik "köprüden geç" gecikmesi, bu sırada oyun aşamasından çıkıldıysa bir şey yapmıyor.
- `create()` içindeki yerel dinleyiciler `handleKeyDown/Up/Blur` oldu; `onKeyUp` kancasıyla karışmasın diye.

Kontrol edildi: `win()`/`miss()`'i oyun aşaması dışında çağıran başka yol yok. Fizikli oyunların `tick()`'leri
`playing` değilse dönüyor, `click()` ve `onKey` zaten yalnızca `playing`'de çalışıyor. Yani kilit sırasındaki
yanlışların yok sayılması bugünkü davranışı değiştirmiyor.

### Doğrulama

- Diğer ajanların değişiklikleri sayfayı yeniden yüklediği için HEAD'in bir kopyası ayrı bir Vite sunucusunda
  (port 8090, ayrı önbellek) çalıştırıldı. Sahneler `game.loop.step` ile sahte zamanla sürüldü.
- Sahte `MatchRun`la Bridge (tek sekme, deterministik): BOŞLUK basılıyken `exit()` kart döndürüyor, sonra
  `keyup`. Düzeltmeden önce: son platformda `done` çağrıldı, kart değişti, `setSize` TypeError; ara platformda
  4 nesne çizildi ve `progress 0.20` gitti; yetişmeyen köprüde 'finished' → 'locked' → 'playing'. Düzeltmeden
  sonra: üç durumda da `done` yok, kart "TURU KAYBETTINIZ" kalıyor, çizim yok, aşama 'finished', hata yok.
  250 ms gecikmesi içinde Etap elden gidince de çizim yok, `crossed` artmıyor.
- `finished` aşamasında doğrudan `miss()` ve `win()`: aşama, Yanlış sayısı ve bitiş anı değişmiyor.
- İki sekmeli gerçek Maç (iki Takım, tek Etap: Bridge): Oyuncu BOŞLUK basılıyken Oda Sahibi Turu bitirdi, sonra
  `keyup`. Düzeltmeden önce kart "TURU ALDINIZ!" oldu ve TypeError çıktı; düzeltmeden sonra kart "TURU
  KAYBETTİNİZ" kaldı, `done` çağrılmadı, konsolda hata yok. İki durumda da Oda Sahibinde Sayı {0:1, 1:0}
  kaldı ve 2. Turun Tur Açılışı başladı: geç bitiş Oda Sahibine sayılmadı.
- Tek başına Bridge: 5 platform geçilip "BİTTİ!" kartı çıkıyor. Yetişmeyen köprü 'locked', 500 ms sonra
  'playing'.
- `npx tsc --noEmit` temiz, `npm test` 51/51.
- Kapsam dışı: ilk 8090 sunucusu bir an ortak `node_modules/.vite` önbelleğini yeniden oluşturdu (lockfile
  farkı); sonra ayrı önbellekle yeniden başlatıldı. 8080 sunucusu bir kez bağımlılıkları yeniden derleyip
  sayfayı yenilemiş olabilir.
