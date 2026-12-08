# MiniGame: tek başına oyun ile Maç Etabı ayrı nesneler olsun

Status: needs-triage
Blocked by: 02, 03, 05, 18

`MiniGame` ikinci en sık değişen dosya (9 commit) ve bütün Mini Oyunların temeli.

## Neden

- `MiniGame` hem Phaser sahne çerçevesi hem Maç protokolü: yaşam döngüsü, klavye, basılı tuşlar, zaman, ilerleme,
  üç tür kart, kamera yerleşimi, geri sayım, duyuru, çıkış yoklaması, sahne geçişi (`NextScene`, `leave`) ve bir
  rakam yazma yardımcısı. 18 alan.
- "Tek başına mı, Maçta mı?" ayrımı ~10 yerde `if (matchRun)` olarak tekrar ediyor
  (`MiniGame.ts:50-63, 76, 120, 133, 140, 161-167, 200, 228-230, 250, 298, 316`); `MatchRun.countdown` bayrağı 3
  yerde davranış değiştiriyor; `win()` moda göre iki farklı iş yapıyor.
- Alt sınıfların bilmesi gereken gizli sıra kuralları (`MiniGame.ts:99-105, 232-235, 268-276`):
  - sahne nesneleri yeniden kullanıldığı için her alt sınıf kendi alanlarını `begin()`'de sıfırlamak zorunda;
  - her nesne `track()`'ten geçmeli, yoksa `clear()` sızdırır;
  - `tick()` kilitliyken de çalışıyor; Tower ve ColorGate `playing`'i kontrol ediyor, Pins ve LockDot etmiyor;
  - NumberMemory temel sınıfın `buffer`'ını elle sıfırlıyor (`memory.ts:22`).
- Temel sınıf yalnızca bazı alt sınıfların işini taşıyor: `buffer` ve `typeDigits` (5 argüman) yalnızca
  NumberMemory için.
- `showCard` 6 parametre alıyor; `bodySize > 28` ve `color !== undefined` ile düzen seçiyor
  (`:172-184`, çağıranlar `:167, 200, 210, 320`).
- Hata sayımı tutarsız: bazı oyunlar `miss()`, bazıları `mistakes++` ve kendi sarsıntısı (`wordgames.ts:62-63,
  135-136`, `hands.ts:175-176`, `onetap.ts:270-272`, `shooter.ts:86`, `sokoban.ts:70`, `typing.ts:41`); kilit
  süreleri 300/400/500/700; Bridge'in `delayedCall(500)`'ü `miss(500)` ile elle eşleşmek zorunda; Arrows ve
  Lumberjack `preventDefault`'u temel sınıf zaten yaptığı hâlde tekrar çağırıyor (`hands.ts:55`, `onetap.ts:330`).

## Yapılacaklar

- `LegHost` arayüzü ve iki gerçekleştirmesi:
  - `StandaloneHost`: hazır kartı, BOŞLUK ile yeniden başlatma, ESC alt yazısı, sonuç kartı;
  - `MatchLegHost`: geri sayım, duyuru, çıkış yoklaması, `leave`.
  Temel sınıf yalnızca `host.onCreate()`, `host.onUpdate()`, `host.onFinish(ms)` çağırır; her Mini Oyun yalnızca oyun
  olur.
- `tick` yalnızca `playing`'de çalışır (gerekirse ayrı bir `animate` kancası). Koşu başına durum tek bir nesnede,
  `startRun`'da kurulur; nesne eklemenin tek yolu odur.
- `showRulesCard`, `showCountdown(n)`, `showResultCard(card)`.
- `DigitInput` yardımcısı NumberMemory'ye taşınır.
- Hata: `miss()` (kilitli) + `slip()` (kilitsiz); adlandırılmış kilit süreleri; `miss`'e bitiş geri çağırması;
  `mistakes` private.

## Kural

CODING_STANDARDS: Tasarım 2, Nesneler 3–8, Anlaşılırlık 1, 5; Fonksiyonlar 4, 6.

## Doğrulama

- Saf kısımların testleri (host seçimine göre kart/geri sayım kararları).
- Tarayıcıda iki modda elle, adım adım: tek başına (hazır kartı, BOŞLUK ile 800 ms sonra yeniden başlatma, ESC);
  Maçta (geri sayımlı ve geri sayımsız Etap, duyuru, Devir kartı, "Turu kaybettiniz" çıkışı). 29 Mini Oyunun hepsi
  açılır ve en az bir kez bitirilir.

Boyut: L
