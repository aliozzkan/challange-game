# Canlı Yayın: kural feed.ts'e, sınıf izleyen ve yayınlayan olarak ayrılsın

Status: resolved
Blocked by: 18

## Neden

- `LiveFeed.ts:106-113` saf ve testsiz bir kural taşıyor: İzleyiciye lider Takım seçim olarak sabitlenir ve bu seçim
  her Maçta sıfırlanır. Test edilmiş `feed.ts` dururken kural ağ sınıfının içinde.
- `LiveFeed` iki sınıf bir arada (izleyen ve yayınlayan taraf, bölüm ayırıcılarla ayrılmış); 13 alan; `target` ve
  `viewers` dışarıdan yazılabilir.
- `FeedWindow.update` (`:88-105`) satır içinde bir görünüm modeli kuruyor.
- Türkçe tanımlayıcı: `devir` (Genel 1: tanımlayıcılar İngilizce).

## Yapılacaklar

- Kural `feed.ts`'e taşınır ve test edilir. Saf `feedView(room, myId, feed)` da `feed.ts`'e.
- `LiveFeed` → `FeedViewer` + `FeedBroadcaster` (ortak bağlantı yardımcısıyla); alanlar kapanır.
- `devir` → `handover`.

## Kural

CODING_STANDARDS: Nesneler 1, 5–6; Tasarım 3; Genel 1.

## Doğrulama

- `feed.ts` testleri: İzleyicinin Takım seçimi, Maç başında sıfırlanma, Devirde başlık ve Etap.
- Tarayıcıda iki gerçek pencere + botlar: yayın açılıyor, Devirde geçiyor, İzleyici Takım değiştirebiliyor, izlenme
  sayacı doğru.

Boyut: M–L

## Comments

### Çözüm

- **Kural `feed.ts`'te:** İzleyicinin Takım seçimi `FeedChoice` sınıfına taşındı (saf, ağsız): Canlı Yayın kapalı mı,
  İzleyicinin seçtiği Takım ve seçimin hangi Maç için yapıldığı. `follow(room, me)` kimi izleyeceğini döner ve seçimi
  Odaya uydurur: Maç değişince seçim sıfırlanır, Takım seçmemiş İzleyici o an izlediği lideri seçimi olarak sabitler.
  Davranış birebir korundu (Canlı Yayını kapalıyken lider sabitlenmez; açtığı andaki lider sabitlenir).
- **`feedView(room, me, feed)` `feed.ts`'te:** `FeedWindow.update`'teki satır içi görünüm modeli saf fonksiyon oldu.
  `FeedView` (teamId, runner, gameKey, live, stream, teams, progress) döner; Devirde, yeni görüntü gelene kadar eski
  oynayanı, bitirdiği Etabın Mini Oyununu ve dolu ilerleme çubuğunu verir. `gameName` Phaser'lı `games.ts`'te olduğu
  için görünüm modeli Mini Oyunun sahne anahtarını (`gameKey`) taşır; adı `FeedWindow` çevirir. `feed` argümanı
  `WatchState` (`target`, `streamFrom`) tipindedir; `LiveFeed` bu tipe yapısal olarak uyar.
- **`LiveFeed` bölündü:** `FeedViewer.ts` (izleyen taraf: istek, yeniden deneme, Devirde eski görüntüyü tutma,
  kapatma tercihinin cihazda saklanması) ve `FeedBroadcaster.ts` (oynayan taraf: tuval kopyası, istekleri toplama,
  izin verilenlere görüntü, izlenme sayısı). Ortak bağlantı yardımcısı `feedLink.ts`: `FeedLink` bağlamı (peer,
  me, room), `FEED_MARK`, `isFeedConnection`, `WATCH`, `LINGER_MS`. İki sınıfın da açık yazılabilir alanı yok:
  `target` ve `viewers` yalnızca okunur getter; bildirim geri çağrıları yapıcıdan verilir (DI). `FeedViewer` 5,
  `FeedBroadcaster` 6 alan tutar (ağ bağlamı ve geri çağrı dahil değil). Tuvalin kopyalanması `captureCanvas`
  fonksiyonuna çıktı.
- **Karar: `LiveFeed` ince bir cephe olarak kaldı.** `RoomSession.feed`, `Room.ts`, `Match.ts` ve `RaceStrip.ts`
  aynı API'yi (`target`, `stream`, `streamFrom`, `off`, `setOff`, `chooseTeam`, `viewers`, `startFeed`, `update`,
  `close`, `onChange`, `onViewers`) kullanmaya devam ediyor; cephe çağrıları iki sınıfa iletiyor. Gerekçe: aynı anda
  `Room.ts` (16) ve `Match.ts` (14) üzerinde çalışan ajanlar vardı; çağıranlara dokunmadan bölmek çakışmayı önledi.
  `onChange`/`onViewers` cephede `RoomSession.onChange` ile tutarlı olarak atanabilir geri çağrı olarak kaldı.
  İleride `RoomSession` doğrudan `viewer`/`broadcaster` açarsa cephe kaldırılabilir.
- `devir` → `handover`; Devirde eski görüntüyü tutma `keepUntilReplaced` metoduna, `LINGER_MS + 1000`
  `PREVIOUS_KEPT_MS` sabitine çıktı.
- **Issue 17'nin `hangUp` maddesi burada yapıldı:** `hangUp(viewer, only?)` bayrak argümanı iki metoda ayrıldı:
  `hangUp(viewer)` koşulsuz keser, `callEnded(viewer, call)` yalnızca kapanan görüntü hâlâ o izleyicinin güncel
  görüntüsüyse keser (yerine yenisi açılmış eski görüntünün kapanması yenisini kesmesin).

### Doğrulama

- `tests/Feed.test.ts`'e 8 test eklendi (21 test geçiyor): İzleyicinin lideri sabitlemesi ve lider değişse de aynı
  Takımda kalması, seçimin yeni Maçta sıfırlanması, Canlı Yayını kapalı İzleyicinin açtığı andaki lideri izlemesi;
  `feedView` için izlenen Oyuncu/Mini Oyun/ilerleme, Devirde başlık ve Etap (eski oynayan, bitirdiği Etap, ilerleme 1),
  yeni görüntü gelince sıradaki Etap, İzleyicinin Takım düğmeleri, yarış dışında pencere yok. Kural testleri
  mutasyonla denendi (sıfırlama ya da sabitleme koşulu bozulunca ilgili test kırılıyor).
- `npm test`: 295/295 geçti. `npm run lint`'in parçaları kendi dosyalarımda: ESLint 0 hata (yalnızca mevcut türden
  uyarılar), Prettier temiz, `lint:braces` temiz. `npm run typecheck`: kendi dosyalarımda hata yok; commit anında
  çalışma ağacında başka ajanların commit'lenmemiş dosyalarından (`Match.ts`, `MatchScreenMemory.ts`,
  `MiniGame`/`MatchLegHost` zinciri) gelen hatalar vardı.
- Tarayıcı (HEAD kopyası + bu değişiklikler, ayrı port, tek sekmede iframe'lerle 3 Oyuncu + 2 bot; `hangUp`
  bölünmesinden önceki hâl): yayın açılıyor (Takım arkadaşı ve İzleyici görüntü akışını alıyor; pencerede video
  nesnesi görünür, başlık "Ali · Karışık Harfler", İzleyicide Takım düğmeleri var, Takım üyesinde yok; ekran
  görüntüsünde video alanı siyahtı, panel gizli olduğu için kare çizilip çizilmediği anlaşılamadı); izlenme sayacı 2;
  İzleyici bot Takımına geçince yedek görünüm ve bağlantı yok, oynayanın sayacı 2 → 1, geri dönünce görüntü yeniden
  geliyor ve sayaç 2; 2. Turda lider Mavi olmasına rağmen İzleyici 1. Turda sabitlediği Kırmızıda kaldı ve 2. Turun
  yeni oynayanının görüntüsünü aldı. **Devir tarayıcıda doğrulanamadı** (yalnızca testlerle): denemeler sırasında
  panel başka ajanların sekmeleri yüzünden gizlendi, Oyuncular nabız zaman aşımıyla düştü ve panel kapandı; ardından
  kullanıcı kararıyla tarayıcı doğrulaması atlandı. `hangUp` bölünmesinden sonra tarayıcı turu da kullanıcı kararıyla
  atlandı.

### Sonradan (kod incelemesi)

İnce `LiveFeed` cephesi kaldırıldı (`071eee7`): bırakılma nedeni (Room.ts ve Match.ts'te aynı anda çalışan ajanlar)
artık yoktu. `RoomSession` `feedViewer` ve `feedBroadcaster`'ı doğrudan açıyor; dışarıdan atanan `onChange` /
`onViewers` yerine `subscribe(listener)` var. Not: `GLOSSARY.md`'deki "Canlı Yayın (`LiveFeed`)" kod adı güncellenmeli
(dosyada kullanıcının commit'lenmemiş değişikliği olduğu için dokunulmadı).
