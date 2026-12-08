# Arcade Mini Oyunları: ortak geometri ve tek model/çizim düzeni

Status: needs-triage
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
