# Etap anahtarı ve "şu an oynuyor mu" kuralı tek yerde

Status: resolved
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

## Comments

### Çözüm

- Yeni saf modül `src/game/prototype/online/legs.ts`: `legToken(match, race)`, `isRunning(match, playerId)`,
  `legToPlayNow(match, myId, lastFinished)`. Etap anahtarı Maç kimliğini içerir; `legToPlayNow` elenmiş Takımı
  dışarıda bırakır. `Match.ts` (iki `legToPlayNow` çağrısı, `stillMine`, Etap Sonucu kartının `continues` anahtarı),
  `Bot.ts`, `feed.ts` (`mayWatch`), `reactions.ts` (`canReact` artık `!isRunning`) bunu kullanıyor.
- Bot hatası: Bot artık kendi anahtarını kurmuyor, `legToPlayNow`'u kullanıyor; böylece `match.id` ve `!out` kopyada
  kaymıyor.
- `isAvatar` / `isReaction` → `avatars.ts`'deki `isIndexOf(list, value)`.
- Bot temizliği: `main.ts` tabloyu `textContent` ile yazıyor; `countInput.max = String(MAX_BOTS)` (`bots.html`'deki
  `max="11"` silindi); varsayılanlar `DEFAULT`, `MIN_BOTS`, `FALLBACK_SECONDS` sabitleri; `Bot.status` / `detail`
  getter; `onClosed` lambdası metot; `onRoomChanged` Tepkiyi ve `syncLeg()`'i çağırıyor, durum metni
  `waitingStatus()` modül fonksiyonunda.

Issue'dan sapmalar ve kararlar:

- `legToPlayNow` üçüncü bir `lastFinished` parametresi alıyor. "Az önce bitirdim, Oda Sahibinin onayı bekleniyor"
  kuralı hem Maç ekranında (`finishedLeg`) hem botta vardı; aynı yerde olsun diye modüle girdi. Hangi Etabın en son
  bitirildiğini tutmak çağıranın (cihaz belleği) işi olarak kaldı.
- `isRunning` `RoomSnapshot` yerine `MatchSnapshot | null` alıyor (yalnızca Maça bakıyor, `canReact` ile aynı tip).
  `feed.isRunning` silindi; çağıranlar (`LiveFeed.ts`, `FeedWindow.ts`) yalnızca import ve argüman olarak değişti.
- `isIndexOf` `avatars.ts`'de: `reactions.ts` zaten oradan `PixelArt` alıyor; yeni bir modül açmaya değmedi.
- Küçük davranış farkı (bot sayfası): bot Etabını bitirdikten sonra Oda Sahibinin onayına kadar gelen
  güncellemelerde durumu "Etabı bitirdi" yerine "Sırasını bekliyor" gösterebilir. Eskiden bu arada erken
  `return` ediliyordu; yalnızca geliştirme aracının durum metni.

### Doğrulama

- Test-first: `tests/legs.test.ts`. İlk test (art arda iki Maç, aynı Tur/Etap numarası) Bot'un eski anahtarı
  (`round:teamId:leg`) `legs.ts`'ye aynen çıkarılmışken kırmızıydı (`undefined !== 0`), `match.id` eklenince yeşil.
  Elenmiş Takım testi `!out` olmadan kırmızıydı. Diğerleri (yarış başlamadan, onay beklenirken, Devir, Devir
  olmadan aynı Oyuncu devam eder, `isRunning`) mevcut `Match.ts` davranışını sabitliyor. 8 test.
- `npm test`: 107/107 geçti (başka bir ajanın yeni testleri dahil). `tsc -p .` ve `tsc -p tests` temiz.
  `tsc -p worker` o an başka bir ajanın commit'lenmemiş dosyalarında (`src/shared/measure.ts`,
  `worker/src/records.ts`) TS5097 veriyordu; bu issue'nun dosyalarıyla ilgisi yok.
- Tarayıcı (bot sayfası, 2 bot, ayrı Takımlarda, Oda Sahibi İzleyici, Hedef Sayı 1):
  - Eski `Bot.ts` ile hata üretildi: 1. Maçı Bot 1 aldı; 2. Maçta Bot 1 Etabına hiç başlamadı (ilerleme %0), Maçı
    Bot 2 aldı; 3. Maçta iki bot da "Sırasını bekliyor"da kaldı, yarış 15 sn sonra hâlâ 1. Etapta, %0'daydı.
  - Yeni kodla art arda 4 Maç: dördü de bitti; Bot 1 1. ve 2. Maçı (aynı Tur/Etap numarasıyla) üst üste aldı,
    3. ve 4. Maçta da iki bot Etabını oynadı. Bot tablosu metin olarak doğru yazılıyor
    ("1. Etap · TypingPrototype · %29"), sayı alanının `max`'ı 11.
  - Oda Sahibi Takımdayken Maç ekranı sırası gelince Mini Oyunu (`StroopPrototype`) açtı; konsolda hata yok.
  - Not: paylaşılan geliştirme sunucusu başka bir ajanın dosya değişiklikleriyle sayfayı sürekli yeniden
    yüklediği için son doğrulama, çalışma ağacının (diğer ajanın dosyaları HEAD hâlinde) geçici bir kopyasında ayrı
    bir Vite sunucusuyla yapıldı; sonra kopya ve sunucu silindi.
- Kapsam dışı görülen: `Match.ts`'deki `stillMine` (`exit`) da "sıra hâlâ bende mi" sorusunu kendi yazıyor
  (`legToken` artık ortak, ama `!out` yok); `FeedWindow.ts`'deki `myTeamOut` hesabı da benzer bir tekrar. Issue 19
  (Match kararları) ya da 21'de ele alınabilir.
