# Mini Oyunlarda tur döngüsü ve oyun kaydı tek kaynaktan

Status: needs-triage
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
