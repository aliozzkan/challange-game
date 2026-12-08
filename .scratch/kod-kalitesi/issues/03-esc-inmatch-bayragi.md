# ESC, Oda kapandıktan sonra Mini Oyun menüsünde çalışmıyor

Status: resolved
Blocked by: -

## Neden

- `src/game/main.ts:49-57`'deki global ESC dinleyicisi sahne anahtarlarını (`'Home'`, `'Lobby'`, `'Match'`, `'Menu'`)
  sabit olarak biliyor ve global `registry`'deki `'inMatch'` bayrağına bakıyor.
- BUG (doğrulandı): `Match.playLeg` bayrağı `true` yapar (`Match.ts:169,344`). Oda bir Etap sırasında kapanırsa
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

## Comments

### Çözüm

- `MiniGame` kendi klavye dinleyicisinde ESC'yi yakalar: Maçta değilse (`matchRun` yok) Menü'ye döner.
- `Menu` ESC'de Giriş'e döner; dinleyicisini sahne kapanınca kaldırır.
- `main.ts`'deki global dinleyici ve `'inMatch'` bayrağı (yazan üç yerle birlikte) silindi. Projede `registry`
  kullanan başka yer kalmadı.

### Doğrulama

Hata önce eski kodda tekrar üretildi: iki sekmeli Maçta Oyuncu Runner'da Etap oynarken Oda Sahibi Odadan çıktı.
Oyuncu Giriş'e düştü, bayrak `true` kaldı; Menü'de ve tek başına açılan Pins'te ESC hiçbir şey yapmadı.

Düzeltmeden sonra aynı tarayıcı düzeninde:
1. Menü'de ESC → Giriş.
2. Tek başına açılan Runner'da (hazır ekranı) ve Hızlı Yazma'da (oynarken) ESC → Menü.
3. Maçta Runner Etabı oynanırken ESC → hiçbir şey olmadı.
4. Etap sırasında Oda kapandı → Giriş ("Oda Sahibi ayrıldı, Oda kapandı.") → Menü'de ESC Giriş'e, Pins'te ESC
   Menü'ye döndü.

Konsolda hata yok. `tsc` temiz, testler geçiyor.
