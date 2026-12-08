# Oda ve Maç durumunun test boşlukları

Status: resolved
Blocked by: 01

Online çekirdekteki her refactor'ın (13–17) güvenlik ağı.

## Neden

- `RoomState`'in yalnızca 2 testi var (Avatar). Takım ekleme/silme, `assign`, `startProblem`, Hedef Sayı sınırı,
  isim kırpma, dolu Oda testsiz.
- `MatchState`'te bağlantısı kopan takım arkadaşına Devir, Takımın elenmesi ve Hedef Sayıyla kazanma doğrudan
  test edilmiyor; yalnızca Recorder ve Feed testleri dolaylı olarak dokunuyor. `setProgress` sınırları ve geçersiz
  `legMs` testsiz.
- `Feed` testleri tekrarlanabilir değil: `RoomState.ts:86` `MatchState`'i `random` vermeden kuruyor; Etap sırası
  ve Mini Oyun seçimi her çalıştırmada değişiyor (`tests/Feed.test.ts:12-29`). `MatchState`'in `id`'si
  (`randomId()`) de verilemiyor.
- Testler iç yapıya uzanıyor: `Feed.test.ts:28-29,45,74-77` `state.match!.races.find(..)!.runner`,
  `state.match!.completeLeg`.
- Aynı fixture üç yerde: "Takımlar → `() => 0.999` ile `MatchState`" (`MatchState.test.ts:9-14`,
  `Recorder.test.ts:36-39`, `Reactions.test.ts:10-11`), aynı yorumla.
- `Recorder.test.ts:43` `start()` yardımcısı içinde bir assert saklı; hepsi ona bağlı ve hata yanlış testi gösterir.
- Birden çok davranışı doğrulayan testler: `MatchState.test.ts:16`, `RoomState.test.ts:22`, `Feed.test.ts:121`,
  `Recorder.test.ts:215`, `Reactions.test.ts:28`.

## Yapılacaklar

- `RoomState` bir `random` (ve `newId`) alır, `MatchState`'e geçirir.
- `tests/fixtures.ts`: `matchOf(teams, { target, offline })`, `roomWithTeams()`.
- Yukarıdaki eksik testler yazılır; çok davranışlı testler bölünür; `start()` içindeki assert kendi testine taşınır.
- Testler durumu `snapshot()`'tan okur; iç alanlara uzanan satırlar 13'te alanlar kapanınca tamamen kalkar
  (bu issue'da yalnızca okuma tarafı).

## Kural

CODING_STANDARDS: Testler 1, 4, 5; Tasarım 5; Kod kokuları 5.

## Doğrulama

`npm test` iki kez art arda aynı sonucu verir; yeni testler mevcut davranışı belgeler (hiçbir üretim kodu davranışı
değişmez, yalnızca `random`/`newId` parametreleri eklenir).

Boyut: M

## Comments

### Çözüm

- `MatchState.ts`: yeni `RandomSources = { random?, newId? }` tipi. Kurucunun son parametresi artık tek başına
  `random` değil bu nesne; varsayılanlar `Math.random` ve `randomId`, yani üretimde davranış aynı. Maçın `id`'si
  `newId()`'den gelir. Üretimde kurucuya `random` geçiren yer yoktu; yalnızca testler değişti.
- `RoomState.ts`: kurucuya dördüncü parametre olarak `RandomSources` eklendi. Odanın `id`'si `newId`'den gelir,
  aynı kaynaklar `startMatch`'te `MatchState`'e geçirilir. `Room.ts`'deki çağrı değişmedi.
- `tests/fixtures.ts`: `unshuffled()` (sabit `random`, sırayla `id1, id2, …`; sayaç her çağrıda yeni),
  `matchOf(teams, { target, offline, id })` (`{ match, online }` döner; `online` bağlantı kopmasını taklit etmek için
  değiştirilebilir küme), `roomWithTeams(teams, { spectators })`, `GAME_POOL`.
- Aynı fixture'ın kopyaları kalktı: `MatchState.test.ts`, `Recorder.test.ts`, `Reactions.test.ts` ve issue'da
  sayılmayan `legs.test.ts` (issue 07'de eklenmişti) `matchOf`'u kullanıyor; `Feed.test.ts` `roomWithTeams`'i.
  `Feed` testleri artık tekrarlanabilir (Etap sırası ve Mini Oyun seçimi sabit).
- Yeni testler:
  - `MatchState` (10 → 35): Tur Açılışından yalnızca bir kez yarış başlar, Mini Oyun seçimi, Devir, bağlantısı
    kopan takım arkadaşına Devir yapılmaması, Etabı oynayanın ayrılınca devralınması, Takımın elenmesi (yarışta ve
    Maç başında), elenmenin kalıcılığı, elenen Takımın Etap bitirememesi, tek Takım kalınca kazanma, kazanansız
    bitiş, Tur Sonu ve 1 Sayı, Hedef Sayıyla kazanma, yeni Tur, `setProgress` sınırları (0–1'e sınırlama, NaN,
    değişmeyen değer, yalnızca yarışta ve yalnızca oynayan, Devirde sıfırlanma), Etap Süresinin yuvarlanması ve
    geçersiz `legMs` (negatif, sonsuz, NaN).
  - `RoomState` (4 → 28): yeni Oyuncu İzleyici başlar, dolu Odaya katılınamaz, Oyuncu adının kırpılması, ayrılma,
    ilk Takımlar, boştaki ilk renkle Takım açma, Takım üst sınırı, Takım silinince Oyuncuların İzleyici olması,
    `assign` (Takıma, İzleyiciye, olmayan Takıma), Maç sürerken Takımların değişmemesi, Hedef Sayı sınırı ve Maçta
    değişmemesi, `startProblem`'in üç durumu ve `null`, `startMatch`'in engel varken ve Maç sürerken reddi, Maçın
    Odadaki bağlantıyı izlemesi, `endMatch`, kaynakların Maça geçirilmesi.
- Çok davranışlı testler bölündü: `MatchState` Tur Açılışı (3 test), `RoomState` Avatar değiştirme (3), `Feed`
  "yayın verilmez" (2), `Recorder` katılma/ayrılma/kapanış (4), `Reactions` iki testin ikisi de (3 + 2).
- `Recorder.test.ts`'deki `start()` içindeki assert kaldırıldı; "Tur Açılışının bitip yarışın başlaması kayıt
  üretmez" testi oldu. "Tur Süresi …" testindeki aynı assert de bu teste devredildi.
- Okuma tarafı: `Feed.test.ts`'deki `state.match!.races` okuması `snapshot()`'a geçti. Yazma çağrıları
  (`state.match!.beginRace/completeLeg/startRound`) 13'e kadar duruyor.

Kararlar ve sapmalar:

- `Recorder` testi Maçı `RoomState.startMatch` ile değil yine ayrı kuruyor (`matchOf`). Neden: "Hiç Takım kalmayınca
  biten Maç" senaryosu `RoomState` ile kurulamıyor (aşağıya bakın); `leave(...ids)` yardımcısı Oyuncuların
  bağlantısını birlikte koparır. Recorder'ın Oda nesnesi yalnızca katılma/ayrılma kayıtları için.
- `matchOf`'a issue'da olmayan bir `id` seçeneği eklendi: `legs.test.ts`'deki "önceki Maç / yeni Maç" testi iki
  farklı Maç kimliği istiyor, sabit sayaçla iki Maç da `id1` olurdu.
- `RoomState` kurucusu 4 parametreye çıktı (Fonksiyonlar 4 takdir). Sahip bilgisini nesneye toplamak `Room.ts`'i
  değiştirmeyi gerektiriyordu; o dosya bu issue'nun kapsamında değil. 13/17'de kurucu yeniden ele alınabilir.
- Mevcut "Etap sırasındaki ilk Oyuncu bağlı değilse …" testi eşit olmayan Takımlarla (3'e 2) kuruluydu; geçerli
  bir Maç olsun diye 3'e 3 yapıldı.
- `Feed.test.ts`'deki bot testi `new RoomState(...)`'i doğrudan kullanmaya devam ediyor: tek kişilik Takımlar ve
  tek Mini Oyunla zaten rastgelelikten bağımsız.

Kapsam dışında görülen:

- **"Hiç Takım kalmadı" (`no_team`) bitişi `RoomState` üzerinden fiilen oluşmuyor.** `RoomState.remove` her ayrılışta
  `playerLeft`'i hemen çağırdığı için iki Takımlı Maçta ilk Takım elendiği anda Maç `matchOver` olur ve kalan Takım
  kazanır (`last_team`); ikinci Takımın ayrılışı artık bir şey değiştirmez. `MatchState`'teki kazanansız dal ve
  Recorder'daki `no_team` kaydı yalnızca bağlantılar `playerLeft`'ten önce birlikte koparsa oluşur. Issue 14
  (bitiş nedeni) için not.

### Doğrulama

- Kırmızı → yeşil: `RandomSources` ilk `MatchState` ve `RoomState` testleriyle önce kırmızı ("this.random is not
  a function", kimlik/Mini Oyun eşleşmedi), sonra yeşil.
- Yeni testlerin gerçekten davranışı yakaladığını görmek için `MatchState.ts`'de geçici dört bozma denendi (Devirde
  bağlantı kontrolü, ilerleme sınırı, Hedef Sayı kontrolü, devralanın ilerlemesini sıfırlama); her birinde ilgili
  test kırmızı oldu, sonra dosya geri alındı.
- `npm test` iki kez art arda: ikisinde de 187 test, 187 geçti; süreler çıkarılınca iki çıktı birebir aynı
  (`diff` boş). Sayıya çalışma ağacındaki diğer ajanların testleri (ör. `panel.test.ts`) de dahil.
- `npm run typecheck` temiz, `npm run lint` çıkışı 0 (değişen dosyalarda yalnızca mevcut uyarı düzeyindeki
  `no-magic-numbers` uyarıları; sabit `random` değeri `KEEP_ORDER` olarak adlandırıldı).
- Tarayıcı doğrulaması gerekmedi: üretim davranışı değişmedi (varsayılan kaynaklar eski değerler).
