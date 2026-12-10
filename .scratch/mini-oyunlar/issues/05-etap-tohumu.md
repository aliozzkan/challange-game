# Etap tohumu: aynı Etapta bütün Takımlara aynı dizi

Status: resolved

Aynı Etapta bütün Takımlar aynı soru ve engel dizisini görür (GLOSSARY: Etap; `../spec.md`). Bugün her Oyuncu kendi
rastgele dizisini alıyor: Oduncu'da dal sırası, Hızlı Yazma'da kelimeler, Hedef Vur'da hedef yerleri Takımdan Takıma
farklı. Bir Takımın Etabı rakibinkinden kolay gelebiliyor ve Etap Sonucu aynı işi karşılaştırmıyor.

## Bugünkü durum

- Kural modülleri rastgeleliği zaten dışarıdan alıyor (`src/game/random.ts` `Random`; ör. `StroopRules`,
  `TypingRules`, `OneTapRules`, `HandsRules`, `AttentionRules`, `NumbersRules`), ama sahneler hepsini varsayılan
  `Math.random` ile kuruyor (ör. `Stroop.ts:30` `new StroopRules()`).
- `onetap.ts:126` ve `onetap.ts:362` doğrudan `Math.random` çağırıyor.
- Etabın Mini Oyunları `MatchState` içinde seçiliyor (`MatchState.ts:202`); Etaba özgü bir tohum yok.

## Yapılacaklar

- Maç durumu her Etap için bir tohum üretir ve Maç durumuyla bütün Oyunculara gider (Oda Sahibi karar verir,
  ADR 0001).
- Tohumdan beslenen saf bir rastgelelik kaynağı (`random.ts`'te, ör. küçük bir PRNG). `MatchRun` Mini Oyuna bu
  kaynağı verir; menüden tek başına açılan Mini Oyun `Math.random` kullanmaya devam eder.
- Bütün sahneler kural modüllerini bu kaynakla kurar; doğrudan `Math.random` çağrıları kalkar. Arcade Mini
  Oyunlarında da rastgelelik (engel yerleri, hızlar) aynı kaynaktan gelir.
- Dikkat: kaynak yalnızca dizi için kullanılır. Oyuncunun girdisine bağlı olarak farklı sayıda `random()` çağrılırsa
  dizi Takımlar arasında kayar; dizi Etap başında üretilmeli ya da çağrı sayısı girdiden bağımsız olmalı.

## Doğrulama

- Birim: aynı tohum aynı diziyi, farklı tohum farklı diziyi verir (`random.ts`).
- Birim: aynı Etabın tohumu bütün Takımlar için aynı, sonraki Etabınki farklı (`legs.ts`).
- Bağlantı (sahneler, `MatchRun`) tip denetimiyle; tarayıcıda menüden birkaç Mini Oyun açılır, konsolda hata yok.

Boyut: M

## Comments

### Çözüm (2026-12-10)

- `random.ts`: `Seed` tipi, `seededRandom` (mulberry32) ve `seedFrom` (FNV-1a).
- **Sapma:** Tohum ağdan gönderilmiyor. `legs.ts` `legSeed` onu her cihazda `Maç kimliği:Tur:Etap`'tan türetiyor;
  Takım tohuma girmiyor. Maç kimliğini Oda Sahibi verdiği için karar yine onda (ADR 0001) ve Maç durumuna yeni alan
  eklenmedi. `currentLeg` Etabın tohumunu `LegToPlay.seed` ile veriyor, `LegLauncher` bunu `MatchRun.seed` ile
  Mini Oyuna geçiriyor.
- `MiniGame.random`: koşunun kaynağı; Maçta Etap tohumundan, menüde her koşuda yeni bir tohumdan gelir.
  **Sapma:** Issue "menüden açılan Mini Oyun `Math.random` kullanmaya devam eder" diyordu; menü de tohumlu kaynağı
  kullanıyor ama tohumu her koşuda `Math.random`'la seçiliyor. Oyuncu için sonuç aynı, tek bir yol kalıyor.
  `RoundGame` her tura ayrı bir dizi verir (`randomFor`): Sayıyı Aklında Tut'ta yanlıştan sonra yeni sayı
  çekilse de sonraki turlar Takımlar arasında kaymaz. Tur içermeyen Mini Oyunlar yalnızca ilerledikçe çeker.
- Bütün sahneler kural modüllerine ve `randomBelow`/`pick`/`shuffle` çağrılarına `this.random` veriyor;
  `onetap.ts`'teki iki `Math.random` kalktı. Arcade Mini Oyunlarında rastgelelik yok, değişmedi.
- İnceleme sonrası: `StroopRules` ve `TypingRules` kurucularındaki tek değerli parametreler kaldırıldı, yalnızca
  `random` alıyorlar.

### Doğrulama

- `tests/random.test.ts` ve `tests/legs.test.ts`'e birer test; `npm test` 297/297, `npm run typecheck` ve
  `npm run lint` temiz.
- Tarayıcıda menüden Hızlı Yazma, Karşıya Geç ve Sırala açılıp başlatıldı; konsolda hata yok. İki Takımın aynı
  diziyi gördüğü tarayıcıda ayrıca denenmedi; `legs.ts` testi ve tip denetimi kapsıyor.

### İkinci inceleme (yorumlar ve standartlar)

- `randomBelow`, `pick`, `shuffle` ve kural modüllerinde `random` artık zorunlu: unutulan bir kaynak hata vermeden
  eşitliği bozmasın, tip denetimi yakalasın. Bot, Oda kodu ve cihaz Avatarı bilerek `Math.random` veriyor.
- Tek sabit: `UINT32_RANGE`. Etap kuralını tekrar eden yorumlar yalnızca `legSeed`'de bırakıldı.
