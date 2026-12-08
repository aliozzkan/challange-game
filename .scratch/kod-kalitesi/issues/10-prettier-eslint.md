# Prettier ve ESLint kurulumu

Status: needs-triage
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
