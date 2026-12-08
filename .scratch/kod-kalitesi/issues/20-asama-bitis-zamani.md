# Ara çubuğu ve 3-2-1, Oda Sahibinin saatine göre işlesin

Status: needs-triage
Blocked by: 13, 19

## Neden

- BUG? (doğrulanmalı): ara çubuğu ve 3-2-1 geri sayımı, görünümün yerel olarak açıldığı andan zamanlanıyor
  (`Match.ts:418-432`, `:523`). Snapshot'ta aşamanın ne zaman biteceği yok.
- Tur Sonu sırasında Mini Oyundan dönen bir Oyuncu, ~1,5 sn geçmiş olmasına rağmen (`ROUND_END_CARD_MS` + geçişler)
  tam 10 sn'lik çubuk görür; çubuk Tur Açılışında sıçrar. 3-2-1 de geçiş süresi + ağ gecikmesi kadar geride kalır.

## Yapılacaklar

- Oda Sahibi snapshot'ta aşamanın kalan süresini (`phaseMsLeft`) gönderir; alıcı bunu kendi saatine çevirir.
- `MatchScreenMemory` (19) ve ara çubuğu bunu kullanır.

## Kural

CODING_STANDARDS: Genel 4.

## Doğrulama

- `MatchState` testi: her aşamada `phaseMsLeft` doğru.
- Tarayıcıda: Tur Sonunda Mini Oyundan dönen Oyuncunun çubuğu Oda Sahibininkiyle aynı noktada (iki pencere yan yana).

Boyut: M
