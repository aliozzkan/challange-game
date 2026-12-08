# Phaser şablonundan kalan ölü kod

Status: resolved
Blocked by: 03

## Neden

- `src/game/scenes/Game.ts` hiçbir yerden başlatılmıyor (`'Game'` anahtarı için arama sonuç vermiyor); şablondan kalmış.
  `public/assets/bg.png` ve `logo.png` yalnızca onun için var. `main.ts:1,39` onu `Game as MainGame` adıyla kaydediyor;
  bu ad Phaser'ın `Game`'iyle karışıyor.
- `main.ts:44` `StartGame` bir fonksiyon ama `PascalCase` (Genel 1).
- `package.json` (10'da) ve `log.js` şablon kalıntıları.

## Karar gerekiyor

Yorum denetiminde şablondan kalan iki yorumun (`main.ts:11-12` doküman bağlantısı, `log.js:31`) şimdilik kalmasına
karar verilmişti. `main.ts`'deki bağlantı bu ölü kodun kaydıyla aynı yerde; ölü kod silinirse o yorum da gider.
`log.js` (geliştirme sunucusunun şablon log betiği) ayrı bir karar. Triage'da hangisinin silineceği yazılır.

## Yapılacaklar

- `Game.ts`, iki görsel ve kaydı silinir.
- `StartGame` → `startGame`.

## Kural

CODING_STANDARDS: Kod kokuları 4, Genel 1.

## Doğrulama

`npm run build` ve tarayıcıda açılış; bütün sahneler açılıyor.

Boyut: S

## Comments

### Karar (kullanıcı)

- `src/game/main.ts`'teki Phaser GameConfig doküman bağlantısı yorumu ölü kodla ilgili değil, kalır.
- `log.js`'e dokunulmaz.
- `package.json` meta bilgisi issue 10'un işi; burada dokunulmadı.
- Yapılacak: `Game.ts`, yalnızca onun kullandığı görseller ve kaydı silinir; `StartGame` → `startGame`.

### Çözüm

- `src/game/scenes/Game.ts` silindi (klasör boşaldı). `main.ts`'ten `Game as MainGame` importu ve sahne listesindeki
  kaydı kaldırıldı.
- `public/assets/bg.png` ve `public/assets/logo.png` silindi (`public/assets/` boşaldı). Silmeden önce grep ile
  doğrulandı: `src/`, `index.html`, `public/style.css` ve diğer `public/` dosyalarında, Vite yapılandırmasında başka
  kullanım yok. Tek başka geçiş, şablonun `README.md`'sindeki genel Vite/Phaser örnekleri;
  README kapsam dışı, değiştirilmedi.
- `StartGame` → `startGame` (`src/game/main.ts`, tek çağıran `src/main.ts`).

### Doğrulama

- `npx tsc --noEmit`: hatasız.
- `npm run build-nolog`: başarılı.
- Tarayıcı (geliştirme sunucusu): kayıtlı sahne listesinde `Game` yok, sahne anahtarları değişmedi; Giriş ekranı
  (`Home`) açıldı, `Menu`'ye ve oradan bir Mini Oyuna (`StroopPrototype`) geçildi, ekran doğru çizildi. Konsolda hata
  yok.

### Sonradan: log.js de silindi

Issue 10'da `package.json`'daki paket adı şablonun `template-vite-ts`'inden `challange-race`'e geçince `log.js`'in
`npm run dev`/`build`'de `gryzor.co`'ya gönderdiği ad projenin adı oldu. Kullanıcı bunun üzerine `log.js`'in
silinmesine karar verdi. `dev` ve `build` artık doğrudan Vite'ı çalıştırıyor; aynı işi yapan `dev-nolog` ve
`build-nolog` betikleri kalktı (`.claude/launch.json`, CI ve README güncellendi). README'nin "About log.js" bölümü de
silindi.
