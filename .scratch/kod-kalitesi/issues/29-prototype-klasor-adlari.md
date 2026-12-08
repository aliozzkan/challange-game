# prototype/ klasörü ve PROTOTİP adlandırması

Status: resolved
Blocked by: 21, 23, 25, 26, 27

Bütün dosyalara dokunduğu için en son yapılır.

## Neden

- Bütün kod `src/game/prototype/` altında, ama her şey Maçlarda oynanıyor (`games.ts:57` `MATCH_GAMES = GAMES`).
  Klasör adı yanıltıcı.
- Yanlış yorumlar: yedi arcade dosyasının başlığındaki "oyun seçilirse … ayrı bir Rules dosyasına ayrılır" ve
  `MiniGame.ts:5-6`'daki "24 oyunu … eleyeceğimiz" artık doğru değil.
- CODING_STANDARDS `// PROTOTİP: …` başlığını resmîleştiriyor (Yorumlar 11).
- Sınıf adları `ShooterPrototype`, `StroopPrototype`…

## Yapılacaklar

- `src/game/{online,minigames}` gibi bir yapıya taşıma (yalnızca taşıma, ayrı commit).
- Sınıf adlarından `Prototype` kalkar. **Sahne anahtarları değişmez:** `match.games` ile eşler arasında gidiyor ve
  D1'de `legs.mini_game`, `minigame_votes` olarak saklanıyor (ADR 0002). Anahtar sınıf adından ayrı bir sabit olur.
- Dosya başlıkları güncellenir; CODING_STANDARDS Yorumlar 11 "dosya başlığı" olarak yeniden yazılır.

## Kural

CODING_STANDARDS: İsimler 1, Yorumlar (yanlış yorum).

## Doğrulama

`tsc`, testler, build; tarayıcıda bir Maç; Recorder testlerindeki Mini Oyun anahtarları değişmedi.

Boyut: M

## Comments

### Çözüm

Üç commit: `4714c6d` (taşıma), `ac6da03` (sınıf adları) ve bu notun commit'i (yorumlar).

1. **Yalnızca taşıma** (`git mv`; içerikte yalnızca göreli import yolları ve Prettier'ın kısalan import satırlarını
   birleştirmesi). Bütün 80 dosya git'te yeniden adlandırma olarak görünüyor; `git log --follow` izliyor.
   ```
   src/game/online/                 ← prototype/online/ (olduğu gibi)
   src/game/minigames/              ← picker/ çerçevesi: MiniGame, RoundGame, LegHost, MatchLegHost,
                                      StandaloneHost, LegCards, DigitInput, Menu, games, colors, frameStep, legStart
   src/game/minigames/attention/    ← picker/attention.ts, AttentionRules.ts
   src/game/minigames/hands/        ← picker/hands.ts, HandsRules.ts
   src/game/minigames/memory/       ← picker/memory.ts
   src/game/minigames/numbers/      ← picker/numbers.ts, NumbersRules.ts
   src/game/minigames/onetap/       ← picker/onetap.ts, OneTapRules.ts
   src/game/minigames/wordgames/    ← picker/wordgames.ts
   src/game/minigames/arcade/       ← arcade/geometry.ts
   src/game/minigames/<oyun>/       ← breakout, crossing, flappy, jumper, runner, shooter, sokoban, stroop, typing
   ```
   Yolu değişen dışarıdakiler: `src/game/main.ts`, `src/game/ui/{art,widgets}.ts`, `src/bots/{Bot,main}.ts` ve 22
   test dosyası. `vite/`, `index.html`, `bots.html`, eslint config, `package.json`, README ve `docs/`'ta eski yol yoktu.
2. **Sınıf adları:** `ShooterPrototype` → `Shooter`, `BreakoutPrototype` → `Breakout`, `CrossingPrototype` →
   `Crossing`, `SokobanPrototype` → `Sokoban`, `FlappyPrototype` → `Flappy`, `RunnerPrototype` → `Runner`,
   `JumperPrototype` → `Jumper`, `StroopPrototype` → `Stroop`, `TypingPrototype` → `Typing` (sınıf ve dosya).
   Anahtar zaten 25'ten beri sınıf adından ayrı bir veri (`GAMES[].key`, sahneler `new game.scene(game)` ile
   kuruluyor); 'StroopPrototype' gibi dizeler değişmedi.
3. **Yorumlar:** 70 dosyanın başlığındaki `PROTOTİP:` öneki kalktı (`src/shared/` dahil). Yanlış cümleler: beş arcade
   oyunundaki "oyun seçilirse … ayrı bir Rules dosyasına ayrılır" yerine bugünkü düzen (durum alanlarda, `render()`
   çizer, ortak geometri `arcade/geometry.ts`'te; 26'nın düzeni); `MiniGame.ts`'teki "deneme" ve "24 oyunu …
   eleyeceğimiz" notu silindi; `games.ts` başlığı "Denenecek … listesi" yerine kaydın kimin tarafından okunduğu;
   "İlk iki prototip" yorumu silindi; `onetap.ts`'te "adayları" kalktı; `Menu.ts` artık Giriş ekranındaki "Mini oyun
   denemeleri" menüsü olarak anlatılıyor. Öneki kalkınca 120'yi aşan iki başlık (Jumper, Runner) ve `Feedback.ts`'in
   122 karakterlik başlık satırı sarıldı. CODING_STANDARDS Yorumlar 11 "Dosya başlığı kalabilir" oldu: rol ve katman
   (saf / sahne-görünüm / ağ), gerekiyorsa ADR ya da kural modülü; başlık da yorumdur, modül değişince güncellenir;
   bölüm ayırıcısı kuralı korundu.

Kararlar:

- **Anahtarların neden `Prototype` ile bittiği** `GameEntry`'nin `/** */` sözleşmesine yazıldı (anahtar eşler arasında
  ve D1'de; değiştirilmez). Eski "İlk iki prototip" yorumunun yerine geçen uyarı bu.
- **picker oyun modülleri kendi klasörlerinde** (`attention/`, `hands/` …): arcade ve Stroop/Typing'in
  `<oyun>/<Oyun>.ts` + `<Oyun>Rules.ts` düzeniyle tutarlı; `minigames/` kökünde yalnızca çerçeve kalıyor. Bir
  yan kazanç: oyun dosyalarının derinliği değişmediği için `../../display.ts` gibi importları aynı kaldı.
- Arcade oyunları `arcade/` altına toplanmadı: brief'teki `minigames/<oyun>/` düzeni ve `games.ts`'teki gruplama
  yorumu yeterli; `arcade/` yalnızca ortak geometriyi taşıyor.
- `.scratch/` altındaki issue ve spec dosyalarındaki eski yollar geçmiş kayıt olarak bırakıldı; `GLOSSARY.md` ve
  `CLAUDE.md`'ye dokunulmadı.

### Doğrulama

- Her commit'ten önce değişen dosyalara `npx prettier --write`, `npm run typecheck` temiz, `npm test` 295/295,
  `npm run lint` 0 hata; son adımda `npm run build` başarılı.
- Sahne anahtarları: `git diff 4714c6d^ | grep -E "^[-+].*'[A-Za-z]+Prototype'"` boş; `super('…')` ya da
  `scene.start('…')` içeren değişmiş satır yok; `games.ts`'teki 29 `key:` satırı taşımadan önceki hâliyle birebir
  aynı; `tests/measure.test.ts` ve `tests/panel.test.ts`'teki (Recorder/panel) 'StroopPrototype' anahtarları aynı.
- `git log --follow -- src/game/minigames/stroop/Stroop.ts` taşımadan önceki commit'lere ulaşıyor.
- Kullanıcı kararıyla atlandı: tarayıcıda bir Maç.
