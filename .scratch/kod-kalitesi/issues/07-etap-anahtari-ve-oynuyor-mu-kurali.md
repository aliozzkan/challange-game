# Etap anahtarı ve "şu an oynuyor mu" kuralı tek yerde

Status: needs-triage
Blocked by: -

## Neden

- **Bot hatası (doğrulandı: koddan, yorum temizliğinden önce de vardı):** `src/bots/Bot.ts:27` Etap anahtarını
  `${round}:${teamId}:${leg}` olarak kuruyor; `match.id` içermiyor ve `finishedLegKey` hiç sıfırlanmıyor. Önceki
  Maç 1. Turda bittiyse yeni Maçın `1:takım:0` anahtarı eskisiyle aynı olur; bot o Etabı oynamaz, Takımı takılır.
- Kök neden kopyalama: Bot, `Match.ts:71,78-87`'deki `legToPlayNow` / `legToken`'ı kopyalamış ve kopya kaymış
  (orijinal `match.id` içeriyor ve elenmiş Takımları `!r.out` ile dışarıda bırakıyor).
- "Bu Oyuncu şu an bir Etap oynuyor mu?" kuralı dört yerde: `feed.isRunning` (`feed.ts:40-43`),
  `reactions.canReact` (`reactions.ts:24-27`, `!isRunning` ile aynı), `Match.ts:82`, `Bot.ts:95` (`!out` yok).
- Etap anahtarı `Match.ts:71` ve `:110`'da da ayrı ayrı yazılmış.
- `isAvatar` ve `isReaction` aynı "geçerli indeks" kontrolü.

## Yapılacaklar

- Saf bir modül (örneğin `online/legs.ts`): `legToken(match, race)`, `legToPlayNow(match, myId)`,
  `isRunning(match, playerId)`. `Match.ts`, `Bot.ts`, `feed.ts`, `reactions.ts` bunu kullanır.
- `canReact`, `isRunning`'i çağırır. `isAvatar`/`isReaction` tek bir `isIndexOf(list, value)` kullanır.
- Bot temizliği aynı PR'da (aynı dosya):
  - `bots/main.ts:28-29` `bot.detail`'ı `innerHTML` ile yazıyor; `detail` uzak eşten gelen oyun adını içeriyor →
    `textContent`.
  - `bots.html:26` `max="11"` sabit → `main.ts` `countInput.max = String(MAX_BOTS)`.
  - `bots/main.ts:20-23,50-51` varsayılanlar (`'3'`, `'12'`, `'0'`, `|| 1`) adlandırılmış sabit olur.
  - `Bot.status` / `detail` public yazılabilir alan → getter. `Bot.ts:64` dört iş yapan `onClosed` lambdası → metot.
  - `onRoomChanged` durum güncellemesi ile Etap başlatmayı karıştırıyor → `syncLeg()`.

## Kural

CODING_STANDARDS: Kod kokuları 5 (tekrar), Genel 4, Anlaşılırlık 3.

## Doğrulama

- Testler: `legToPlayNow` art arda iki Maçta aynı Tur/Etap numarasında doğru sonucu verir; elenmiş Takım; Devir.
- Elle: botlarla Hedef Sayısı 1 olan iki Maç art arda oynanır; ikinci Maçta botlar Etaplarını oynar.

Boyut: S
