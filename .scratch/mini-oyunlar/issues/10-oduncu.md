> Taşındı: SMY-13 (Multica)

# Oduncu

Status: ready-for-human
Blocked by: 09

Klavye için Kılavuzun ikinci denemesi (`../spec.md`).

## Kılavuz

Öneri: ← → simgeleri, amaç "Ağacı kes".

Yapıldı (06): ← →, "Ağacı kes".

## Kalan

Kesim sayısı (bugün 30).

Değişmedi: 30 kesim (`CHOPS`).

## Süre

Oyuncunun süresi ölçülecek; hedef ~25 sn.

Henüz ölçülmedi; kullanıcı kararıyla sabitlere dokunulmadı.

## Kılık

Oduncu. Üç fikir Ayı üzerinde çizilecek; Oyuncu birini seçer, sonra 12 Avatar çizilir.

Ayı üzerinde üç fikir çizildi (`../kilik-fikirleri/Lumberjack.ts`): bereli Ayı baltası dik, kulaklı Ayı baltayı
öne uzatmış, kasklı tulumlu Ayı baltası aşağıda. **Fikir 2 seçildi.**

- Kullanıcı, Uzay Nişancısı arkadaşlara oynatılmadan bu çizime başlanmasına izin verdi.
- 12 Avatarın hepsi `guises.ts`'te çizili (14×16).
  - Baş Avatarınki; gövde ve balta ortak.
  - Mantarın gövdesi beyaz, sapı gibi.
- Oyunda sarı dikdörtgenin yerini aldı (56 px genişlik).
  - Kılık sağa, ağaca bakıyor; ağacın sağındayken aynalanıyor.
- Avatar artık Kalanın yanında durmuyor.

## Tasarım fikirleri

## Dokunmatik notu

## Doğrulama

- `npm test` 302/302 geçti, typecheck ve ESLint hatasız.
- Kılık sayfaları üretilip gözle kontrol edildi.
- Oynanış denemeleri ve süre ölçümü kullanıcıda.
