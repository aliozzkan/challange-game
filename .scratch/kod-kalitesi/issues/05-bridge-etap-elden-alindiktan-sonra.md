# Mini Oyun, Etap elden alındıktan sonra hâlâ bitirilebiliyor

Status: needs-triage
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
