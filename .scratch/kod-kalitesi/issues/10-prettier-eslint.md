# Prettier ve ESLint kurulumu

Status: resolved
Blocked by: 01

Satır uzunluğu ve yatay hizalama gibi biçim kuralları elle denetlenince sürekli kaçar. İnceleme bu yüzden biçim
sorunlarını bulgu saymadı.

## Yapılacaklar

- Prettier: 4 boşluk, tek tırnak, `printWidth: 120`. Bütün kod tek bir commit'te biçimlenir (yalnızca biçim) ve
  bu commit `.git-blame-ignore-revs`'e eklenir.
- ESLint (typescript-eslint), CODING_STANDARDS'taki [kesin] kurallar için:
  - Sihirli sayılar: `@typescript-eslint/no-magic-numbers` (0, 1, -1, 2 hariç; sabit tanımları hariç). Mevcut
    ihlaller 27'de giderilene kadar `warn`.
  - Yoruma alınmış kod: `sonarjs/no-commented-code`.
  - Göreli import uzantısı: `import/extensions` (saf modüllerde `.ts`).
  - Bayrak argüman: `no-restricted-syntax` ile çağrıda `true`/`false` literal (yaklaşık; `warn`).
  - Kapanış parantezi yorumu: CI'da `}\s*//` için grep adımı.
- `npm run lint` 01'deki `check` işine eklenir.
- Ev işi: `package-lock.json` ve `pnpm-lock.yaml` ikisi de var → biri seçilir. `package.json` hâlâ şablonun
  meta bilgisini taşıyor ("A Phaser 3 TypeScript template…", şablonun repo ve yazar bilgisi) → projenin bilgisi.
- CODING_STANDARDS "Genel kurallar 1" ve "Kaynak kod yapısı 7–8" araçlara işaret edecek şekilde güncellenir.

## Kural

CODING_STANDARDS: Genel 1, Kaynak kod yapısı 7–8, Yorumlar 4–5, İsimler 5.

## Doğrulama

- `npm run lint` temiz (uyarılar hariç), biçim commit'inden sonra `tsc`, testler ve bir tarayıcı turu temiz.
- `git blame` biçim commit'ini göstermiyor.

Boyut: S (biçim commit'i büyük ama mekanik)

## Comments

### Çözüm

Commit'ler: `5e5e0ee` (npm ve package.json), `dc27cf3` (araçlar, import uzantıları, CI, CODING_STANDARDS),
`8167519` (yalnızca biçim), bunu `.git-blame-ignore-revs`'e ekleyen commit.

- **Kilit dosyası:** CI `npm ci` kullandığı için `package-lock.json` kaldı; `pnpm-lock.yaml` ve
  `pnpm-workspace.yaml` silindi. pnpm-workspace'teki tek ayar (esbuild'in kurulum betiğine izin) npm 11'in
  `allowScripts` alanına taşındı (`npm install-scripts approve/deny`): esbuild izinli, fsevents'in yerel derlemesi
  reddedildi (hazır ikilisi var). npm 11 bu alan olmadan betikleri engelleyip uyarıyordu; CI'daki npm 10 alanı
  okumaz, betikleri her zamanki gibi çalıştırır.
- **package.json:** ad `challange-race`, `private: true`, açıklama ve repo adresi (`git remote`) projenin.
  Şablonun sürümü (oyunun sürümü commit hash'i, `vite/version.mjs`), yazarı, `bugs`, `homepage`, `licenseUrl`
  alanları silindi. `license: MIT` kaldı: repodaki LICENSE dosyası MIT (şablonun telif satırıyla).
- **Prettier** (`.prettierrc.json`): `printWidth: 120`, `tabWidth: 4`, tek tırnak, `trailingComma: none`,
  `arrowParens: avoid`, `quoteProps: consistent`; package.json, YAML ve `.claude/*.json` 2 boşluk. Ayarlar mevcut
  stilden seçildi; `quoteProps: consistent` olmasaydı Worker'ın CORS başlık nesnesinde `'Vary'` tırnaksız kalırdı.
  `.prettierignore`: Markdown, `.scratch/`, `docs/`, `worker/src/panel.html`, `dist/`, `package-lock.json`,
  `worker/worker-configuration.d.ts`, `worker/.wrangler/` (`node_modules` Prettier'ın varsayılanı). index.html,
  bots.html ve JSON/YAML dosyaları biçimlendi.
- **Prettier'ın zorladığı, mevcut stilden farklar** (ayarı yok):
  - Fonksiyon adından sonraki boşluk kalktı: `foo ()` → `foo()` (tanım, metot, `constructor`, getter).
  - Hizalama boşlukları ve tek satıra sıkıştırılmış gövdeler (`{ a(); b(); }`) açıldı; uzun çağrılar argüman
    başına satıra bölündü; kısa diziler tek satıra toplandı ya da uzunlar öğe başına açıldı (`avatars.ts`'deki
    piksel çizimleri artık satır satır).
  - Karışık işleçlere öncelik parantezi eklendi (`a % b + c` → `(a % b) + c`, `x ? y : (a ?? b)`), çok satırlı
    `return`'e parantez; içinde kaçış gereken dizeler çift tırnağa geçti (`"BOŞLUK'a bas"`).
  - `if (x) return;` gibi tek satırlık `if`'ler olduğu gibi kalıyor (Kaynak kod yapısı 10'u Prettier denetlemiyor).
  - Prettier yorumları ve dizeleri sarmıyor: biçimden sonra 120'yi aşan 36 satır kaldı (yorumlar, test adları,
    SQL ve yardım metinleri, Feedback.ts'deki CSS dizesi, index.html'deki yorum). Bunlar biçim commit'ine
    girmedi; dokunuldukça kısaltılır.
- **ESLint** (`eslint.config.mjs`, ESLint 10 flat config, typescript-eslint ayrıştırıcısı; yalnızca bu issue'daki
  kurallar, `recommended` setleri açılmadı):
  - `@typescript-eslint/no-magic-numbers`: `warn`; 0, 1, -1, 2, enum, sayı tipi, `readonly` sınıf alanı ve tip
    indeksi hariç. Sabit tanımları kuralın varsayılanıyla hariç (değişken tanımına doğrudan atanan sayı). Bugün
    1270 uyarı; issue 27'de `error`'a çekilecek.
  - `sonarjs/no-commented-code`: `error`; bugün temiz (bilerek yoruma alınmış bir satırla yakaladığı denendi).
  - `import/extensions` (`always`, paketler hariç): `error`. eslint-plugin-import ESLint 10'u desteklemiyor
    (peer `eslint ≤ 9`); devamı eslint-plugin-import-x `import` adıyla kaydedildi, kural adı aynı. **Sapma:**
    issue "saf modüllerde" diyordu; kural her yerde. Saf modüllerin listesi yoldan çıkmıyor, liste tutmak eskirdi;
    Phaser sahnelerindeki 105 uzantısız göreli import'a `.ts` eklendi (Vite `allowImportingTsExtensions` ile
    zaten destekliyordu; Feedback.ts kullanıyordu).
  - Bayrak argüman: `no-restricted-syntax` ile çağrıda/`new`'de `true`/`false` literal, `warn` (49 uyarı; çoğu
    Phaser API'si: `setVisible(false)` gibi).
  - `reportUnusedDisableDirectives: error`.
- **Kapanış parantezi yorumu:** `npm run lint:braces`, satır başındaki `}` (ardından `)`, `;`, `,` olabilir)
  sonrası `//` yorumunu grep ile arar. Issue'daki `}\s*//` satır içi nesne değerlerindeki meşru yorumları da
  (`{ x: 1 }; // …`) yakalıyordu, desen satır başına bağlandı. Biçimlemeden önce sound.ts'teki `SOUNDS`
  girdilerinin satır sonu yorumları girdilerin üstüne taşındı; Prettier gövdeleri açınca `}, // BAŞLA!` gibi
  kapanış parantezi yorumuna dönüşüyorlardı.
- **Betikler:** `npm run lint` = `eslint .` + `prettier . --check` + `lint:braces`; `npm run format` biçimi
  uygular. deploy.yml'daki `check` işinde `npm ci`'den hemen sonra `npm run lint`; başlık yorumu güncellendi.
- ESLint 10 Node `^22.13` istiyor; `engines.node` `>=22.13` oldu (CI Node 22'nin son sürümünü kuruyor).
- **CODING_STANDARDS:** Genel kurallar 1 Prettier/ESLint ve `npm run format`/`lint`'e, Kaynak kod yapısı 7
  (Prettier kodu sarar, yorumu/dizeyi sarmaz) ve 8 (hizalamayı Prettier kaldırır) araçlara işaret ediyor.
- **`.git-blame-ignore-revs`:** biçim commit'inin tam hash'i. GitHub kendiliğinden okur; yerelde
  `git config blame.ignoreRevsFile .git-blame-ignore-revs` gerekir (dosyanın başında yazıyor; yerel git ayarına
  dokunulmadı).

### Doğrulama

- Biçim commit'i (`8167519`) mekanik: üst commit'in ağacına `prettier . --write` uygulanınca çıkan ağaç commit'in
  ağacıyla birebir aynı (`diff -r`).
- Davranış değişmedi:
  - 69 TS/JS/MJS dosyasında biçim öncesi ve sonrası TypeScript AST'si aynı (parantez düğümleri ve konumlar hariç;
    dize, şablon ve sayılar değerleriyle karşılaştırıldı) ve yorumların sırası ve metni aynı. Karşılaştırıcının
    bir `===` → `!==` değişikliğini ve silinen bir yorumu yakaladığı denendi.
  - `transpileModule` (`removeComments`) çıktısı, boşluk ve sondaki virgül normalize edilince 15 dosyada farklı;
    hepsi yalnızca parantez (Prettier'ın eklediği öncelik parantezleri, ok fonksiyonu parametresi) ya da dize
    tırnağı farkı; parantezler silinince 11'i birebir aynı, kalan 4'ünün farkı tırnak (AST'de değer aynı).
  - `vite build` (biçim öncesi ve sonrası, aynı sürüm dizesiyle): `dist/assets` altındaki JS paketleri bayt bayt
    aynı, yalnızca `dist/index.html`'in girintisi farklı.
  - tsconfig.json'un ayrıştırılmış hâli aynı.
- Biçimden sonra: `npm run typecheck` temiz, `npm test` 107/107, `npm run build-nolog` başarılı, `npm run lint`
  çıkış 0 (0 hata, 1319 uyarı: 1270 sihirli sayı, 49 bayrak argüman; Prettier temiz; brace grep temiz).
  `lint:braces`'ın `} // if` satırında 1 ile çıktığı denendi.
- `git blame --ignore-revs-file .git-blame-ignore-revs`: biçim commit'i 3209 eklenen satırdan 37'sinde hâlâ
  görünüyor; hepsi Prettier'ın yeni açtığı satırlar (çoğu tek başına `)`, `}`, `});`), git bunları önceki bir
  satıra eşleyemiyor. Diğer satırlar önceki commit'lere gidiyor (ör. Bot.ts'deki `constructor(` → `fcc005c`).
- Tarayıcı turu (biçimden sonra, `npm run dev-nolog`): Giriş ekranı açıldı; Mini Oyun Denemeleri → Menü; bir Mini
  Oyun (Dar Yol) açıldı, BOŞLUK ile başladı, süre sayıyor; ESC ile Menüye döndü; Girişte ad yazıp Enter ile Oda
  kuruldu (Lobi, Oda kodu ve link göründü), `leave()` ile çıkıldı. Bu yüklemede konsolda hata yok. Sekme arka
  planda olduğu için kareler `game.loop.step` ile sahte zamanla sürüldü; ekran görüntüleri bayattı, kontrol
  sahne durumundan yapıldı. Maç oynanmadı.
- Yapılamayan: CI'da `npm run lint` adımının gerçek bir çalıştırması görülmedi (push yok). İlk push'ta bakılmalı.

### Kapsam dışında görülenler

- `log.js` (şablonun anonim kullanım bildirimi) `npm run dev`/`build`'de package.json'daki adı `gryzor.co`'ya
  gönderiyor; ad artık `challange-race`. Issue 28 şablon kalıntısı olarak ele alıyor.
- README hâlâ şablonun README'si (İngilizce, şablon komutları).
- `npm audit` 6 açık bildiriyor (1 orta, 5 yüksek); bakılmadı.
