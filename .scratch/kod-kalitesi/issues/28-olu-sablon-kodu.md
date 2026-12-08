# Phaser şablonundan kalan ölü kod

Status: needs-triage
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
