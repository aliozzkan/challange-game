> Taşındı: SMY-10 (Multica)

# Uzay Nişancısı (pilot)

Status: ready-for-human
Blocked by: 06, 08

İlk ayrıntılı Mini Oyun. Kılavuz, Kalan ve Kılık birlikte ilk kez burada yapılır; şablon (`../spec.md`) burada
sınanır ve gerekirse düzeltilir. Uzay Nişancısının 12 Kılığı arkadaşlara oynatılmadan diğer Mini Oyunların Kılık
çizimine başlanmaz.

## Kılavuz

Öneri: ← → ve BOŞLUK simgeleri, amaç "Hepsini vur".

Yapıldı (06): ← → ve BOŞLUK, "Hepsini vur".

## Kalan

Vurulacak hedef sayısı (bugün 10).

Değişmedi: 10 hedef (`TARGETS_TO_HIT`).

## Süre

Oyuncunun süresi ölçülecek; hedef ~25 sn.

Henüz ölçülmedi; kullanıcı kararıyla sabitlere dokunulmadı.

## Kılık

Gemi. Üç fikir Ayı üzerinde çizilecek (ör. ayı başı biçiminde bir gemi, ayının kokpitte oturduğu bir roket, kulaklı
ve pençeli bir ayı-gemi). Oyuncu birini seçer, sonra 12 Avatar çizilir.

Ayı üzerinde üç fikir çizildi (`../kilik-fikirleri/ShooterPrototype.ts`): Ayı başı gemi, kokpitli roket,
pençeli ayı-gemi. **Fikir 1 (Ayı başı gemi) seçildi.**

- 12 Avatarın hepsi `guises.ts`'te çizili (16×10).
  - Ortak şekil Ayınınki; Ayının ayrı çizimi yok, ortak şekli kullanıyor.
  - Her gemide Avatarın kendi başı var: kulak, anten ya da şapka üstte, gözler pencere, altta iki motor alevi.
- Gemi genişliği çizimden geliyor (`SHIP_PIXEL = 5`, 80 px).
- Bekleyen: arkadaşlara oynatılması.

## Tasarım fikirleri

## Dokunmatik notu

## Doğrulama

- `npm test` 302/302 geçti, typecheck ve ESLint hatasız.
- Kılık sayfaları üretilip gözle kontrol edildi.
- Oynanış denemeleri ve süre ölçümü kullanıcıda.
