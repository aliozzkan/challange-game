# Mini Oyunlarda tur döngüsü ve oyun kaydı tek kaynaktan

Status: resolved
Blocked by: 23, 24

## Neden

- Tur döngüsü ~12 oyunda kopyalanmış: `begin() { round = 0; next() }`, `next() { clear(); progress(round, N) … }`,
  `if (++round >= N) win(); else next()` (`attention.ts:15-26, 40-47, 76-101`; `numbers.ts:26-47, 66-82`;
  `memory.ts:17-38`; `wordgames.ts:31-56, 81-100, 116-142`; `hands.ts:222-256`; `onetap.ts:225-276, 370-414`).
- [kesin] Tur sayısı N üç yerde yazılı: yardım metni ("6 kez."), `progress` ve kontrol. Sabiti olan oyunlarda
  (`PIN_TOTAL`, `CHOPS`, `GATES`…) bile yardım metni sayıyı elle yazıyor.
- Oyun kaydı üç kaynaklı: anahtar hem `games.ts`'de hem `super('OddOne', …)`'da yazılı (yazım hatası sessizce
  `scene.start`'ı bozar); ad ("Farklı Olanı Bul") ve başlık ("FARKLI OLANI BUL") ayrı ayrı yazılmış;
  `scene: new () => Scene` tipi MiniGame'i kaybettiği için `Match.ts:464` `as MiniGame` ile cast ediyor.

## Yapılacaklar

- `RoundGame` (temel sınıf ya da yardımcı): `rounds: number`, `showRound(i)`, `roundWon()` (son turda `win`, değilse
  sonraki tur). Yardım metni sabitten üretilir.
- Kayıt girdisi anahtarı, adı ve yardım metnini veri olarak taşır ve sahne kurucusuna verir; girdi tipi
  `new () => MiniGame`.

## Kural

CODING_STANDARDS: Kod kokuları 1, 5; İsimler 5 [kesin]; Anlaşılırlık 1.

## Doğrulama

- Testler: `roundWon()` tam N'de `win` çağırır; her `GAMES` anahtarı sahnesinin anahtarına eşit; yardım metnindeki
  sayı sabitle aynı.
- Tarayıcıda dönüştürülen her oyun bir kez bitirilir.

Boyut: M

## Comments

### Çözüm

İki commit: `13158b3` (RoundGame) ve `19c24a3` (oyun kaydı), ve bu notun commit'i.

1. **RoundGame** (`picker/RoundGame.ts`, MiniGame'in alt sınıfı): `rounds`, `showRound(round)` (önceki turun
   nesneleri silinmiş, ilerleme yazılmış olarak çağrılır), `roundWon()` (son turda `win`, değilse sonraki tur),
   `retryRound()` ve `prepareRounds()`. Sınır denetimi (`>=`) tek yerde. Dönüştürülen 12 oyun: Farklı Olanı Bul,
   Hedef Vur, Aynısını Seç, Sayıyı Aklında Tut, Hangisi Büyük?, Sırala, Karışık Harfler, Eksik Harf, Tersten Yaz,
   Boruları Çevir, Köprü Kur, Renk Kapısı. Köprü'de `nextSpan(crossed)` ve Renk Kapısı'nda dönüş hızı artık
   `showRound`'un tur sırasını kullanıyor.
2. **Oyun kaydı.** `MiniGameInfo = { key, name, help }` (MiniGame.ts). `GameEntry = MiniGameInfo & { no, scene: new
   (info: MiniGameInfo) => MiniGame }`; main.ts sahneleri `new game.scene(game)` ile kurup Phaser'a nesne olarak
   veriyor (Phaser sınıfı kendi kurarsa kurucuya SceneManager'ı verir, kimlik gelmez). 29 oyundaki yalnızca
   `super(...)` çağıran kurucular silindi. Başlık ayrıca yazılmıyor: her yerde `up()`'tan geçtiği için adın kendisi
   veriliyor.
3. **Yardım metni sabitten.** Kayıttaki yardım metinleri oyun modüllerinin sabitlerini kullanıyor (tur sabitleri ve
   `PIN_TOTAL`, `LOCK_HITS`, `TOWER_BLOCKS`, `BRIDGE_PLATFORMS`, `CHOPS`, Karışık Harfler'in `HINT_AFTER_MS`'i).
   Sabiti olmayan sayılara sabit eklendi: `MASH_PRESSES`, `ARROW_COUNT`, `TIMING_HITS`, `STROOP_TARGET_CORRECT`
   (StroopRules'un varsayılanı), `GATES_TO_PASS` (Kanat Çırp, `GAP_CENTERS.length`), `OBSTACLES_TO_PASS` (Engelli
   Koşu, `COURSE.length`); Dar Yol'un yardımında sayı yok ama koddaki üç `5` `CHECKPOINTS = CORNERS.length - 1` oldu.
   Kayıtta belirsiz kalacak adlar değişti: Tuğla Kırma `GOAL` → `BRICKS_TO_BREAK`, Karşıya Geç `GOAL` →
   `CROSSINGS_TO_WIN`, Uzay Nişancısı `TARGET_COUNT` → `TARGETS_TO_HIT`, Renk Kapısı `GATES` → `COLOR_GATE_RINGS`.
4. **Cast.** 21'den sonra `as MiniGame` cast'i `online/RoundIntroView.ts`'teydi (Tur Açılışı kuralları sahneyi
   `scene.get(key)` ile okuyordu). Artık `games.ts`'teki `gameHelp(key)` ile kayıttan okunuyor; MiniGame'in
   `gameHelp`'i private oldu. Match.ts'e dokunulmadı.

Kararlar ve sapmalar:

- **Sahne anahtarları, adlar ve yardım metinleri değişmedi.** Eski kaynaktan çıkarılan 29 (anahtar, ad, başlık,
  yardım) dörtlüsü yeni kayıtla karşılaştırıldı (Phaser yerine boş bir modülle yüklenerek): adlar ve yardım metinleri
  birebir aynı, `up(ad)` her oyunda eski başlığa eşit, her sahnenin anahtarı kayıttaki anahtar.
- **Yardım metni kayıtta, sayı oyunun sabitinde.** Kurallar menü ve Maç ekranının okuduğu katalogda bir arada
  dursun diye yardım metni kayda konuldu; oyun modülleri yalnızca sayı sabitlerini dışa açıyor. Sayıyı Aklında
  Tut'un "6 haneli" ve "2 saniye"si kodda sabit değil (`100000 + randomBelow(900000)`, `delayedCall(2000)`); issue
  27'nin (sahnelerdeki sayılar) işi olarak bırakıldı.
- **Hangi oyunlar RoundGame?** Issue'nun saydığı, her turda ekranı baştan kuran 12 oyun. Tam Zamanında, Kilit
  Noktası ve Kule de `++n >= N` sayıyor ama ekranlarını tur boyunca koruyorlar (ibre, halka, kule); RoundGame'in her
  turda `clear()`'ı onları yeniden kurdurur ve davranışı değiştirirdi. İğne Sapla, Oduncu, Tuşa Abanma, Ok Dizisi
  ve arcade oyunları sayaçlı, tursuz; onlarda yalnızca sayı sabite bağlandı.
- **`prepareRounds()`**: kelime oyunları turların kelimelerini koşu başında seçiyor. `begin()`'i ezip
  `super.begin()`'i doğru yerde çağırmayı hatırlamak yerine (mantıksal bağımlılık) ayrı kanca.
- **`retryRound()`**: Sayıyı Aklında Tut yanlıştan sonra aynı turu yeni sayıyla kuruyordu (`next()`); eşdeğeri
  ilerlemeyi de aynı değerle yeniden bildiriyor, davranış birebir.
- Karışık Harfler ve Tersten Yaz'da `if (position < length) return; …` yerine `if (position === length)
  roundWon()`; konum birer birer artıyor ve tur bitince sıfırlanıyor, sonuç aynı.
- Boruları Çevir'in iki kez yazılmış başlık yorumu teke indi; Aynısını Seç'te `draw` çağıranın altına alındı.

### Doğrulama

- HEAD'in temiz kopyasına (`git archive`, `worker/worker-configuration.d.ts` kopyalandı) yalnızca bu issue'nun
  dosyaları konularak her commit'ten önce: `npm run typecheck` temiz, `npm test` 295/295, `npm run lint` 0 hata
  (Prettier ve kapanış parantezi denetimi temiz). ESLint uyarıları aynı tabanda 1317 → 1305, yeni uyarı yok.
- Yukarıdaki kayıt karşılaştırması (29/29 aynı).
- Kod okunarak: 12 RoundGame oyununda tur başına yapılan işin sırası (sil, ilerleme, ekran) ve bitiş koşulu eskisiyle
  aynı; Köprü'deki gecikmeli `roundWon` hâlâ `playing` korumalı.
- Kullanıcı kararıyla atlandı: Doğrulama'daki testler (`roundWon()` tam N'de `win`, `GAMES` anahtarı = sahne
  anahtarı, yardım metnindeki sayı = sabit; yeni test yazılmadı) ve tarayıcıda dönüştürülen her oyunun bir kez
  bitirilmesi.
