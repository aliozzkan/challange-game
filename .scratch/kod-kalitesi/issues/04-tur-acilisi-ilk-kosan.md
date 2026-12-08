# Tur Açılışı, Etap sırasındaki ilk Oyuncu ayrıldıysa gerçek ilk koşanı yanlış gösteriyor

Status: needs-triage
Blocked by: -

## Neden

- BUG? (doğrulanmalı): Tur Açılışı ekranında bant yazısı, kurallar ve vurgu `order.indexOf(me)`'den hesaplanıyor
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
