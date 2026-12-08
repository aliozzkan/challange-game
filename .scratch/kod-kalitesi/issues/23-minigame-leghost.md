# MiniGame: tek başına oyun ile Maç Etabı ayrı nesneler olsun

Status: resolved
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

## Comments

### Çözüm

Dört commit (`628e01f`, `799c58f`, `89aa236`, `9fda26e`) ve küçük bir son düzenlemeyle bu notun commit'i:

1. **Host ayrımı ve kartlar.** `picker/LegHost.ts`: `LegHost` arayüzü (`onCreate`, `onUpdate`, `onProgress`,
   `onFinish(result)`), Mini Oyunun host'a verdiği `LegControls` (`startRun`, `stopRun`, `clearRun`) ve
   `MatchRun`/`Card`/`NextScene` tipleri. MiniGame `init`'te host'u seçer ve başka hiçbir yerde modu sormaz.
   - `StandaloneHost`: hazır kartı, BOŞLUK ile (yeniden) başlatma, ESC ile menü, "Bitti!" kartı. ESC ve BOŞLUK'u
     kendi `keydown` dinleyicisiyle alır.
   - `MatchLegHost`: yarış şeridinin altına yerleşme (`fitBelow`), geri sayım, not, her kare çıkış yoklaması,
     geri sayımsız açılıştaki BAŞLA!, sonuç kartı ve sahneden çıkış.
   - `LegCards`: altı parametreli `showCard` yerine `showRulesCard(prompt)`, `showCountdown(n)`,
     `showResultCard(card)`, `showNotice(card)`, `hide()`. Düzeni `bodySize > 28` ve büyük yazının uzunluğu yerine
     metodun kendisi seçiyor. Tek başına "Bitti!" kartı kurallar düzeninde olduğu için ayrıca `showPrompt`.
   - Saf `legStart.ts`: `LegCountdown` (geri sayımlı/sayımsız açılış kararları, BAŞLA!) ve `startsRun` (BOŞLUK,
     basılı tutma, bitişten sonraki 800 ms), `tests/legStart.test.ts`.
2. **Koşu durumu ve tick.** Koşunun başlangıcı, nesneleri ve yanlış sayısı `Run`'da; `startRun` her koşuyu yeni bir
   `Run` ile kurar. `track()` koşu başlamadan çağrılırsa hata verir. `tick()` yalnızca oyun aşamasında çalışır;
   kilitte de sürmesi gereken görüntü için `animate()` (Timing ibresi, Pins/LockDot dönüşü, Bridge çubuğu,
   ColorGate halkası ve düşen top). Tower, ColorGate ve altı arcade oyunundaki `playing` korumaları kalktı.
3. **DigitInput.** `buffer` ve `typeDigits` temel sınıftan çıktı; NumberMemory her sayı için yeni bir saf
   `DigitInput` kurar (`tests/DigitInput.test.ts`).
4. **Yanlışlar.** `miss(lockMs, onUnlock?)` (kilitli) ve `slip()` (kilitsiz); `mistakes`, `held` ve `phase` artık
   alt sınıflara açık değil (`isHeld(key)`). Kilit süreleri `LOCK_MS` (brief 300, short 400, medium 500, long 700);
   değerler değişmedi, Breakout'un 600'ü `BALL_LOST_LOCK_MS`, Stroop'un 1000'i zaten `WRONG_PENALTY_MS`. Bridge
   çubuğu kilit bitince `miss`'in geri çağırmasıyla kaldırıyor. Arrows ve Lumberjack'teki tekrar `preventDefault`
   silindi.

Kararlar ve sapmalar:

- **Match.ts'e dokunulmadı.** `MatchRun` arayüzü aynı; tipler `LegHost.ts`'e taşındı, MiniGame.ts onları yeniden
  dışa aktarıyor (Maç ekranı `import type { Card, MatchRun, MiniGame } from '../picker/MiniGame.ts'`).
- **Alt sınıfların kendi alanları.** Issue "koşu başına durum tek bir nesnede" diyor; temel sınıfın koşu durumu
  `Run`'a toplandı, ama 29 oyunun kendi alanlarını koşu nesnesine taşımak her oyunu yeniden yazmak demek (tur döngüsü
  25'te zaten ele alınacak). Bunun yerine "alanlarını `begin()`'de sıfırla, her nesneyi `track()`'ten geçir" kuralı
  `begin()`'in sözleşmesinde yazılı. `this.add` ile `track()`'siz nesne eklemek tiple engellenemiyor.
- **`slip()` hep aynı hafif sarsıntıyı verir.** Önceden Typing, Shooter ve Sokoban (R) yanlışı sarsıntısız sayıyor,
  NarrowPath biraz daha güçlü sarsıyordu (100 ms / 0,006); şimdi hepsi Anagram ve Reverse'deki gibi 80 ms / 0,004.
  Issue'nun "hata sayımı tutarsız" bulgusunun gereği olarak birleştirildi; istenmezse `slip()`'e sarsıntısız bir
  kardeş eklemek kolay.
- Bitişte süre yazısı artık iki modda da tam bitiş süresine ayarlanıyor (önceden Maçta son karedeki değer kalıyordu).
- NumberMemory'de doğru cevabın son rakamı ekrana yazılmadan sonraki sayıya geçiliyor; önceden yazılıyordu ama
  sonraki sayı aynı anda çizildiği için görünmüyordu.

Kapsam dışı görülenler (düzeltilmedi):

- **Menüden açılan Mini Oyun eski Maç verisini alabiliyor.** Phaser `scene.start(key)` veri verilmezse sahnenin
  önceki `settings.data`'sını korur (`Systems.start`: `if (data) settings.data = data`). Menu `scene.start(game.key)`
  çağırıyor; aynı sayfada bir Mini Oyun Maçta Etap olarak oynandıktan sonra Giriş → Menü'den açılırsa eski
  `{ match }` ile, yani Maç Etabı olarak açılır. Eski kodda da aynı (`init`'te `data.match ?? null`). Tarayıcıda
  sahte `MatchRun` ile açılan sahnede görüldü; gerçek Maçtan sonra elle tekrar üretilmedi. Düzeltme büyük
  olasılıkla `Menu.ts`'te `this.scene.start(game.key, {})`.
- Sahte zaman damgalarıyla `game.loop.stepLimitFPS` sürülünce sahne saatinin zamanlayıcıları (`delayedCall`) iki
  kat hızlı çalıştı (1000 ms'lik çağrı 517 ms'de); `game.loop.step` ile doğru. Gerçek 60 Hz ekranda olup olmadığı
  denenmedi; büyük olasılıkla tam 1/60 sn aralıklı sahte damgaların sınırda kalmasından.

### Doğrulama

- Saf kısımlar test-first yazıldı (kırmızı → yeşil): `tests/legStart.test.ts` (7), `tests/DigitInput.test.ts` (4).
- Son durum, HEAD + bu değişiklik temiz bir kopyada (başka ajanların commit'lenmemiş `Match.ts` değişikliği ana
  çalışma ağacında tip hatası veriyordu): `npm run typecheck` temiz, `npm test` 235/235, `npm run lint` 0 hata.
- Tarayıcı (HEAD kopyası, port 8123, ayrı Vite önbelleği, oyun döngüsü sahte zamanla `game.loop.step` ile
  sürüldü, `Date.now` da sahte saate bağlandı), adım adım:
  - Adım 1 (host ayrımı): tek başına Mash: hazır kartı ("BOŞLUK İLE BAŞLA"), ESC alt yazısı, BOŞLUK ile başlama,
    40 basışla "Bitti!" kartı (süre, yanlış), bitişten hemen sonraki BOŞLUK yok sayıldı, 800 ms sonra yeniden
    başladı, ESC → Menü. Sahte `MatchRun`la: geri sayımlı Etap (kart 3-2-1, not görünür, kamera şeridin altında,
    ESC yazısı yok, başlarken kart ve not kalkar), geri sayımsız Etap (kart yok, 200 ms sonra BAŞLA!), bitişte
    `done` bir kez, Devir kartı süre çubuğuyla 2500 ms + geçiş sonra sahne değişti; oynarken renk şeritli
    "Turu kaybettiniz" çıkışı (nesneler silindi, sonraki tuş Etabı bitirmedi), geri sayım sırasında kartsız çıkış.
  - Adım 2: kilitte Pins, LockDot, Timing ve ColorGate (halka, düşen top) hareket ediyor; Tower ve Runner duruyor.
  - Adım 3: NumberMemory'de yazma, Backspace, yanlış sayı (kilit, yeni sayı), üç doğru → "Bitti!", Yanlış: 1.
  - Adım 4: Bridge'de yetişmeyen köprü kilitte serili kaldı, kilit bitince kalktı; Anagram yanlış harfi kilitsiz
    saydı; Arrows ve Lumberjack'te ok tuşunun `preventDefault`'u temel sınıftan geliyor; Shooter `isHeld` ile
    kayıyor; Sokoban R sayıldı.
  - 29 Mini Oyundan 23'ü tek başına ve sahte `MatchRun`la (geri sayımlı) açılıp başlatıldı ve doğrudan `win()` ile
    bitirildi (yeniden başlatma, sonuç kartı, `done` bir kez, sahneden çıkış): hepsi geçti, konsolda hata yok.
    Son 6 oyunun turunda sekme kapandı (tarayıcı paneli başka işlerle paylaşılıyordu) ve sonra kullanıcı kararıyla
    tarayıcı doğrulaması bırakıldı.
- Kullanıcı kararıyla atlandı: kalan 6 Mini Oyunun taraması, her oyunun gerçek girdiyle oynanması, piksel
  karşılaştırması, botlarla gerçek Maçta (gerçek Devir kartı, Tur Sonu, Oda kapanması) deneme ve son düzenlemeden
  (`runningRun`) sonraki tarayıcı denemesi. Bunların yerine davranış eşdeğerliği kod okunarak denetlendi.

### Sonradan (kullanıcı kararı)

`slip()`'in getirdiği sarsıntı değişikliği geri alındı: kullanıcı oyun hissinin eskisi gibi kalmasını istedi.
`slip(shake?)` sarsıntıyı oyuna bırakıyor: Anagram ve Ters Yaz `SLIP_SHAKE.light` (80 ms / 0,004), Dar Yol
`SLIP_SHAKE.medium` (100 ms / 0,006); Hızlı Yazma, Uzay Nişancısı ve Kutu İtme (R) yine sarsmıyor. Yanlış sayımı tek
yolda kaldı.
