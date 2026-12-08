# ESC, Oda kapandıktan sonra Mini Oyun menüsünde çalışmıyor

Status: needs-triage
Blocked by: -

## Neden

- `src/game/main.ts:49-57`'deki global ESC dinleyicisi sahne anahtarlarını (`'Home'`, `'Lobby'`, `'Match'`, `'Menu'`)
  sabit olarak biliyor ve global `registry`'deki `'inMatch'` bayrağına bakıyor.
- BUG? (doğrulanmalı): `Match.playLeg` bayrağı `true` yapar (`Match.ts:169,344`). Oda bir Etap sırasında kapanırsa
  `MatchRun.exit()` doğrudan Giriş ekranına gider (`Match.ts:331`); `Home.ts:32` bayrağı sıfırlamaz. Oyuncu Giriş →
  "Mini oyun denemeleri" ile Menü'ye geçerse ESC ne Menü'de ne de tek başına açılan oyunlarda çalışır.
- `MiniGame` Maçta olup olmadığını `matchRun` ile zaten biliyor; bayrak aynı bilginin ikinci kopyası.

## Yapılacaklar

- ESC davranışı sahnelere taşınır: `MiniGame` (Maçta değilse → Menü), `Menu` (→ Giriş).
- `main.ts`'deki global dinleyici ve `'inMatch'` bayrağı silinir; bayrağı yazan yerler de (`Lobby.ts:59`,
  `Match.ts:169,344`).

## Kural

CODING_STANDARDS: Tasarım 6 (Demeter), Nesneler 7. Smell: Kırılganlık.

## Doğrulama

Elle, adım adım:
1. Menü'de ESC → Giriş.
2. Tek başına açılan bir Mini Oyunda ESC → Menü.
3. Maçta Etap oynarken ESC → hiçbir şey olmaz.
4. Etap oynarken Odayı kapat (Oda Sahibi sekmesini kapat) → Giriş → Mini oyun denemeleri → ESC Menü'den Giriş'e
   döner.

Boyut: S
