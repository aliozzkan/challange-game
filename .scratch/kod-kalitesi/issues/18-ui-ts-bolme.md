# ui.ts Phaser'sız ve Phaser'lı parçalara bölünsün

Status: needs-triage
Blocked by: -

Online sahnelerdeki karar mantığının test edilebilmesinin (19, 21) ön koşulu.

## Neden

- `ui.ts` Phaser import ediyor; renk ve süre biçimlendirme gibi saf yardımcıları (`teamColor`, `seconds`, palet)
  kullanan her modül de dolaylı olarak Phaser'a bağlanıyor ve `node --test` ile yüklenemiyor.
  Örnek: `Match.ts`'deki `legResultCard`/`roundEndCard` saf olmalarına rağmen test edilemiyor.
- Klasör bağımlılıkları iki yönlü: `picker/MiniGame.ts:10-11` `online/`'dan `COUNTDOWN_MS` ve `ui.ts` import ediyor;
  `online/Match.ts:19-20`, `Lobby.ts:9`, `FeedWindow.ts:14` `picker/`'dan import ediyor.
- `ui.ts`'in 8 bölüm ayırıcısı var (CODING_STANDARDS Yorumlar 11: dosya bölünmeli).
- `ui.ts` API'si: `scoreboardHeight` ve `BG` dışa açık ama kullanılmıyor; `savedAvatar()` adı okuma ama storage'a
  yazıyor; `text()` renk olarak string, `rect()`/`circle()` sayı alıyor; Feedback CSS'i palet hex'lerini tekrar ediyor.

## Yapılacaklar

- `src/game/ui/palette.ts` ve `src/game/ui/format.ts` (Phaser'sız), `src/game/ui/widgets.ts` (Phaser).
- `COUNTDOWN_MS` `MatchRun` üzerinden verilir; `picker/` `online/`'ı import etmez.
- Kullanılmayan dışa aktarımlar silinir; `savedAvatar` → `loadOrCreateAvatar` (ya da okuma/yazma ayrılır).

## Kural

CODING_STANDARDS: Tasarım 3, Nesneler 4–5, Yorumlar 11. Smell: Taşınamazlık.

## Doğrulama

- Bir test dosyası `palette.ts` ve `format.ts`'i import edebiliyor.
- `grep` ile `picker/` altında `online/` importu yok.
- Tarayıcıda bütün ekranlar (Giriş, Lobi, Maç, Menü, birkaç Mini Oyun) aynı görünüyor.

Boyut: M
