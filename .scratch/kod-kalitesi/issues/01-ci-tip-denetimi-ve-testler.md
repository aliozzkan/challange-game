# CI'da tip denetimi ve testler

Status: resolved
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

## Comments

### Çözüm

- `package.json`: `typecheck` betiği (`tsc -p . && tsc -p tests && tsc -p worker`), `engines: { node: ">=22.7" }`,
  `@types/node` (^22, CI'daki Node sürümüyle aynı ana sürüm) devDependency. `package-lock.json` güncellendi;
  `pnpm-lock.yaml`'a dokunulmadı (issue 10).
- `tests/tsconfig.json`: kök ayarları genişletir, `types: ["node"]` ve `lib: ["ES2022"]` (DOM yok). Böylece testlerin
  yüklediği saf modüller `window`/`document` kullanırsa tip denetimi kırılır (ADR 0001).
- Kök `tsconfig.json`'a `types: []` eklendi. Eklenmeseydi `@types/node` kurulunca Node globalleri (`process`,
  `Buffer`, `require`) tarayıcı kodunda da tip denetiminden geçerdi.
- `Recorder.test.ts`: Oda artık `RoomState` ile kurulup `snapshot()` ile okunuyor; `online` kümesi yerine
  `room.add` / `room.remove`. Maç hâlâ testte `MatchState` ile kuruluyor, çünkü `RoomState.startMatch` `random`
  kaynağı almıyor ve Etap sırası sabitlenemiyor (issue 11/12 ele alabilir). Kayıtlar `MeasureRecord` ile okunuyor;
  asıl kayıt tipi 08'de.
- Saf modüllerdeki tek uzantısız göreli import `Recorder.ts`'deydi (`./RoomState`); `.ts` yapıldı. Diğer saf
  modüller (`MatchState`, `RoomState`, `feed`, `reactions`, `avatars`, `frameStep`, `StroopRules`, `TypingRules`)
  zaten uyuyordu.
- `deploy.yml`: `check` işi (`npm ci`, `worker/` içinde `wrangler types`, `npm run typecheck`, `npm test`).
  `build` `needs: check` ve `if: github.event_name != 'pull_request'`; `deploy` `build`'e bağlı olduğu için
  pull request'te ikisi de atlanır. Kararlar:
  - `wrangler` repoda bağımlılık değil (`worker/package.json` yok, README `npx wrangler` kullanıyor). Kök
    bağımlılığa eklemek her `npm ci`'ye workerd ikilisini (~100 MB) eklerdi; bunun yerine CI'da
    `npx --yes wrangler@4.171.1 types` ile sürüm sabitlendi (yereldeki `worker-configuration.d.ts`'yi üreten sürüm).
  - `concurrency: pages` workflow düzeyinden `deploy` işine taşındı. Workflow düzeyinde kalsaydı bir pull request
    çalışması aynı grupta bekleyen bir main yayınını iptal edebilirdi.
  - `pages: write` ve `id-token: write` izinleri yalnızca `deploy` işine verildi; workflow düzeyinde
    `contents: read` kaldı (pull request çalışmaları yazma izni almasın).
- `worker/README.md`'ye `npm run typecheck` notu eklendi.

### Doğrulama

- Yerelde: `npm run typecheck` temiz, `npm test` 41/41 geçti.
- CI'ın yerel benzeri: repo (`node_modules` ve `worker-configuration.d.ts` olmadan) boş bir klasöre kopyalandı,
  `check` işinin komutları aynı sırayla çalıştırıldı (`npm ci`, `wrangler@4.171.1 types`, `npm run typecheck`,
  `npm test`): hepsi yeşil; `npm run build-nolog` da geçti.
- Aynı kopyada bilerek bozuldu: test dosyasında tip hatası, `src` saf modülünde tip hatası, `worker/src`'de tip
  hatası → `npm run typecheck` her birinde çıkış kodu 2; kırık bir assert → `npm test` çıkış kodu 1.
- Workflow YAML'ı Ruby'nin YAML ayrıştırıcısıyla okundu; iş grafiği `check → build → deploy`. `actionlint` yerelde
  yok, çalıştırılmadı.
- Yapılamayan: GitHub'da gerçek bir pull request'le `check`'in kırmızı olup deploy'un atlandığı ve temiz dalda yeşil
  olduğu görülmedi (push yapılamıyor). İlk push/PR'da kontrol edilmeli.
