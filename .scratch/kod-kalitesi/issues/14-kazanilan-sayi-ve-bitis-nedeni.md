# Kazanılan Sayı ve Maçın bitiş nedeni Maç durumundan gelsin

Status: needs-triage
Blocked by: 11

## Neden

- "Turu kazanan 1 Sayı alır" kuralı ekranlarda yeniden yazılmış: `Match.ts:96` (`scores + 1 >= targetScore`),
  `Match.ts:407` (`scores[winner] - 1`), `Scoreboard.ts:99` (`'+1'` etiketi). GLOSSARY, Sayının ileride Tur
  süresine bağlanacağını söylüyor; o gün bu üç yer sessizce yanlış olur.
- Maç sonu ekranı "hükmen galibiyet"i `scores < target`'tan yeniden türetiyor (`Match.ts:668-677`); Recorder da
  bitiş nedenini `scores >= targetScore` ile yeniden hesaplıyor (`Recorder.ts:110`).
- Kararlar Oda Sahibinin `MatchState`'inde verilir (ADR 0001); ekranlar yalnızca gösterir.

## Yapılacaklar

- `MatchSnapshot`, Tur Sonunda kazanılan Sayıyı (ya da Tur öncesi skorları) ve Maç bittiyse bitiş nedenini
  (`target`, `forfeit`, `noTeams`…) taşır.
- `Match.ts`, `Scoreboard.ts` ve `Recorder.ts` bunları okur; kendi hesaplarını siler.

## Kural

CODING_STANDARDS: Tasarım 3, Anlaşılırlık 3. Smell: Katılık.

## Doğrulama

- `MatchState` testleri: snapshot kazanılan Sayıyı ve her bitiş nedenini taşır.
- Recorder testleri değişmeden geçer.
- Tarayıcıda botlarla: Tur Sonu animasyonu "+1" gösterir; Hedef Sayıyla ve rakip Takımın ayrılmasıyla biten iki Maç
  doğru başlığı gösterir.

Boyut: S–M
