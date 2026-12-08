# Ara çubuğu ve 3-2-1, Oda Sahibinin saatine göre işlesin

Status: resolved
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

## Comments

### Çözüm

**BUG doğrulandı (kodu okuyarak).** `Match.startBreak` çubuğun bitişini `Date.now() + süre` ile, `buildRoundIntro` 3-2-1'i
`this.later(ROUND_INTRO_MS - count * 1000)` ile görünümün bu cihazda kurulduğu andan zamanlıyordu; snapshot'ta ve
mesajda aşamanın ne zaman biteceği yoktu. Tur Sonu sırasında Mini Oyundan dönen Oyuncu (kart + sahne geçişi sonra)
tam 10 sn'lik çubuk görüyor, Lobiden ya da ağ gecikmesiyle açılan Tur Açılışının 3-2-1'i Oda Sahibinin yarışı
başlatmasından geç bitiyordu.

- **`MatchClock.sync(now)` kalan süreyi döner.** Zamanlayıcıyı kuran yer bitişi de bildiği için süre burada:
  aşamanın zamanlayıcısı kurulurken `phaseEndsAt = now + süre` saklanır, `sync` süren Tur Açılışının ya da Tur
  Sonunun bitmesine kalan süreyi (başka aşamada `null`) döner. Ayrı bir `phaseMsLeft()` yerine `sync`'in dönüşü
  seçildi: "önce sync çağrılmış olmalı" sırası (Anlaşılırlık 5) tek metotta.
- **Room.ts `broadcast`** önce `clock.sync(now)`, sonra `{ type: 'state', room, phaseMsLeft }` yollar (eskiden `sync`
  en sondaydı; zamanlayıcı `setTimeout` olduğu için sıranın başka etkisi yok). `now` bir kez okunur, Recorder da onu
  alır.
- **Karar: `phaseMsLeft` `MatchSnapshot`'a değil `state` mesajına kondu.** Değer gönderildiği ana görelidir; Odanın
  durumunda (`session.room`) kalsaydı sonradan okuyan için bayat ve yanıltıcı olurdu. Ayrıca `MatchState`/`RoomState`
  zamanı bilmiyor (ADR 0001) ve aynı anda 12 onlarda çalışıyordu. Alan mesaj gelince `phaseEndsAt(phaseMsLeft, now)`
  ile bu cihazın saatine çevrilir: yeni `RoomSession.phaseEndsAt` (epoch ms, başka aşamada `null`). Oda Sahibinde aynı
  çevirme `broadcast`'te yapılır. Fark yalnızca mesajın yoldaki süresi kadar.
- **`MatchScreenMemory.breakEndsAt(match, stage, phaseEndsAt)`**: çubuğun bitişi. Tur Sonu: `phaseEndsAt +
  ROUND_INTRO_MS`; Tur Açılışı: `phaseEndsAt`; Final Turu: Oda Sahibi saymadığı için bu cihazda ilk gösterildiği andan
  (`stage` ile aynı kaynak). Match.ts `drawBreak` bitişi her karede buradan alıyor; `breakEnds` alanı kalktı. Çubuğun
  toplam süresi ve Tur Sonu → Tur Açılışı sürekliliği (`followsRoundEnd`) değişmedi.
- **3-2-1** `session.phaseEndsAt`'ten zamanlanıyor; vakti geçmiş sayı gösterilmiyor (Tur Açılışına 2,5 sn kala açılan
  görünümde 3 yok, 2 ve 1 Oda Sahibininkiyle aynı anda).

### Doğrulama

- HEAD + yalnızca bu issue'nun değişiklikleriyle ayrı bir worktree'de: `npm run typecheck` temiz, `npm test` 295/295,
  `npm run lint` 0 hata.
- Mevcut testler yeni API'ye uyarlandı: `tests/MatchClock.test.ts` `sync()` → `sync(Date.now())`,
  `tests/messages.test.ts` durum mesajında `phaseMsLeft`.
- Issue'daki `MatchState` testi ve tarayıcıda iki pencereyle karşılaştırma kullanıcı kararıyla atlandı (yeni test ve
  tarayıcı yok). Eşdeğerlik ve düzeltme kodu okuyarak denetlendi.

