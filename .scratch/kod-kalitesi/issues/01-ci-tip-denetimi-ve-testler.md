# CI'da tip denetimi ve testler

Status: needs-triage
Blocked by: -

Bütün refactor planının güvenlik ağı. Bugün hiçbir şey deploy'dan önce denetlenmiyor.

## Neden

- `.github/workflows/deploy.yml:27-28` yalnızca `npm ci` ve `vite build` çalıştırıyor. Vite tip denetlemez;
  `npm test` ve worker'ın `tsc`'si hiç çalışmıyor; `pull_request` tetikleyicisi yok.
- Testler tip denetlenmiyor: `tsconfig.json:28-30` yalnızca `src`'yi kapsıyor. `tsc` testlerde 6 hata veriyor:
  `tests/Recorder.test.ts:21,25` `RoomSnapshot`'ı `avatar` olmadan elle kuruyor, `:158` `{ type: string }` üzerinde
  `.result` / `.reason` okuyor.
- Göreli importlar tutarsız: saf modüller `.ts` uzantısıyla import ediyor (`RoomState.ts:4-5`), diğerleri etmiyor
  (`Recorder.ts:5`, `Room.ts`). Node bugün yalnızca uzantısız import tip importu olduğu için çalışıyor; saf bir
  modüle uzantısız ilk değer importu eklendiğinde `npm test` kırılır.

## Yapılacaklar

- `tests/tsconfig.json` (`@types/node` ile) ve `package.json`'a `typecheck` betiği: `tsc -p .`, `tsc -p tests`,
  `tsc -p worker`.
- Recorder testindeki elle kurulmuş snapshot'lar `RoomState.snapshot()` ile kurulur; kayıt alanları tipli okunur
  (tip 08'de gelecek; o zamana kadar dar bir yardımcı tip yeterli).
- Saf modüllerdeki bütün göreli importlar `.ts` uzantılı olur.
- `deploy.yml`'a `check` işi: `npm ci`, `npm run typecheck` (worker için önce `wrangler types`), `npm test`.
  `build` bu işe bağlı (`needs`). Aynı iş `pull_request`'te de çalışır.
- `package.json`'a `engines: { node: ">=22.7" }` (testler `--experimental-transform-types` kullanıyor).

## Kural

CODING_STANDARDS: Testler 2, 5; Genel 4. Smell: Kırılganlık.

## Doğrulama

- Bilerek bozulmuş bir tip ve bilerek kırılmış bir test içeren bir PR'da `check` işi kırmızı olur, deploy çalışmaz.
- Temiz dalda `check` yeşil.

Boyut: S
