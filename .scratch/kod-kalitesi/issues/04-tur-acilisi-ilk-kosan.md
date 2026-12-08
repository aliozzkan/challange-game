# Tur Açılışı, Etap sırasındaki ilk Oyuncu ayrıldıysa gerçek ilk koşanı yanlış gösteriyor

Status: resolved
Blocked by: -

## Neden

- BUG (doğrulandı): Tur Açılışı ekranında bant yazısı, kurallar ve vurgu `order.indexOf(me)`'den hesaplanıyor
  (`Match.ts:471-476`, `:514`). `MatchState` ise ilk Etabı `firstConnected(order)` ile seçiyor
  (`MatchState.ts:138`); Maçtan ayrılan Oyuncular sonraki Turlarda da `order`'da kalıyor.
- `order[0]` ayrıldıysa gerçekten ilk koşacak Oyuncu "Sen 2. Etaptasın" görür ve kuralları görmez. Mini Oyunu da
  geri sayımı atlar, çünkü `raceStart.runners` onu içeriyor.
- `:473` yarış yokken `match.games[-1]` okuyor.

## Yapılacaklar

- Bant yazısı ve "ilk koşan ben miyim" kararı saf bir fonksiyon olur: `introBand(match, myId)`. Kaynağı
  `race.runner === myId`'dir. Fonksiyon `ui.ts`'i import etmez (bkz. spec: saf katman).
- Fonksiyon test edilir: normal Tur; `order[0]` ayrılmış; İzleyici; yarışı olmayan Oyuncu.
- `Match.ts` bu fonksiyonu kullanır.

## Kural

CODING_STANDARDS: Genel 4, Tasarım 3.

## Doğrulama

- Testler.
- Tarayıcıda botlarla: 2 kişilik bir Takımda ilk Oyuncuyu (bot) 1. Turdan sonra durdur; 2. Turun Açılışında diğer
  Oyuncu "1. Etap" ve kuralları görür, Mini Oyunu geri sayımla başlar.

Boyut: S

## Comments

### Çözüm

- `firstLegOf(races, playerId)` (`MatchState.ts`): Oyuncunun bu Turdaki ilk Etabı; İzleyici ya da elenmiş Takımın
  Oyuncusuysa `null`. Koşan Oyuncuysa (`runner`) yarışın Etabı, değilse Etap sırasındaki yeri. Issue'da önerilen
  `introBand(match, myId)` yerine yalnızca karar saf fonksiyona alındı; bant yazısı `Match.ts`'te kaldı, çünkü metin
  ekranın işi ve tek satır.
- `buildRoundIntro` bant yazısını, Mini Oyun adını ve kuralları bu fonksiyondan alıyor. `match.games[-1]` okuması da
  gitti.
- Mini Oyunun geri sayımı (`raceStart.runners`) zaten `runner`'a bakıyordu; dokunulmadı. Artık kuralları Açılışta
  gören Oyuncuyla geri sayımı atlanan Oyuncu aynı.
- Bırakılan: Açılıştaki tabloda Oyuncunun Avatarı yine Etap sırasındaki sütununda zıplıyor (ilk Oyuncu ayrıldıysa
  ikinci sütunda). Tablo sırayı gösteriyor, ayrılan Oyuncu soluk ve "(ayrıldı)" yazılı; yanıltıcı değil.

### Doğrulama

- Testler (`MatchState.test.ts`): normal Tur; sıradaki ilk Oyuncu bağlı değil (ikinci Oyuncu 0. Etap, üçüncü 2. Etap);
  İzleyici; elenmiş Takımın Oyuncusu.
- Tarayıcıda dört sekmeli Maç (2'ye 2), Mini Oyunlar İğne Sapla ve Engelli Koşu. Barış ilk Turda Odadan çıktı.
  Sırası "(ayrıldı), Ayşe" olan Turların Açılışında Ayşe "İLK ETAP SENDE: İĞNE SAPLA" bandını ve İğne Sapla'nın
  kurallarını gördü; İğne Sapla ikinci bir geri sayım olmadan açıldı. Eski kod aynı durumda "SEN 2. ETAPTASIN:
  ENGELLİ KOŞU" der, kural göstermez, oyunu yine geri sayımsız açardı.
