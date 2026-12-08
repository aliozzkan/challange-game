# Kod kalitesi: bütün kodun incelemesi ve refactor planı

`CODING_STANDARDS.md` yazıldıktan ve yorum temizliği yapıldıktan sonra (commit'ler `f6edada`, `d2f1569`, `e6fd1e4`,
`e75dab2`) bütün kod bu standarda göre incelendi. Bu belge bulguların özetini, önceliklendirmeyi ve issue'ların
sırasını anlatır. Her refactor `issues/` altında ayrı bir dosyadır ve tek bir PR ile kapanacak büyüklüktedir.
Satır numaraları `e75dab2` itibarıyladır.

## Nasıl incelendi

Kod altı modüle bölündü ve her biri ayrı bir ajanla, `CODING_STANDARDS.md`'ye göre okundu: online çekirdek ve ağ,
online sahneler, picker Mini Oyunları, arcade Mini Oyunları ve açılış, worker ve botlar, testler ve modüller arası
mimari. Biçim sorunları (satır uzunluğu, yatay hizalama) bulgu sayılmadı; onlar tek bir araç issue'sunda (10).

"BUG?" işaretli bulgular koddan çıkarıldı ama çalıştırılarak doğrulanmadı; issue'da önce doğrulanır. Doğrulananlar:

- **02:** Phaser'ın `TimeStep.stepLimitFPS` kodu okundu. `fps.limit` varken `loop.rawDelta` son ekran karesinin
  aralığı, `loop.delta` ise oyunun güncellemesine kadar biriken süredir. 120 Hz ekranda ilki ~8,3 ms, ikincisi
  ~16,7 ms'dir.
- **07:** Bot'un Etap anahtarındaki eksik `match.id` yorum temizliğinden önce de vardı (`79706b5`).

## Önceliklendirme

1. **Güvenlik ağı önce.** CI bugün deploy'dan önce ne tip denetimi ne test çalıştırıyor; testlerin kendisi de tip
   denetlenmiyor (01). Testi olmayan kod, önce saf bir modüle çıkarılıp test edilmeden refactor edilmez.
2. **Hatalar ikinci.** Oyuncuyu doğrudan etkileyen hatalar küçük ve bağımsız issue'lar (02–07). Özellikle 02:
   120 Hz ekranlarda altı Mini Oyun yarı hızda çalışıyor ve Etap Süresi duvar saatiyle ölçüldüğü için cihazlar
   arasında adaletsizlik yaratıyor.
3. **Sonra değişim sıklığı × koku ağırlığı.** Git geçmişinde en sık değişen dosyalar (`79706b5`'e kadar):

   | Dosya | Commit |
   |---|---|
   | online/Match.ts | 10 |
   | picker/MiniGame.ts | 9 |
   | online/Room.ts | 8 |
   | game/main.ts | 8 |
   | online/RoomState.ts, RaceStrip.ts, Lobby.ts | 6 |
   | online/MatchState.ts, Home.ts, picker/games.ts | 5 |

   Bu yüzden online çekirdek (11–17) ve `Match.ts` (18–21) Mini Oyunlardan (23–27) önce gelir.
4. **Adlandırma en son.** `prototype/` klasörünün taşınması bütün dosyalara dokunduğu için her şey bittikten sonra
   yapılır (29).

## Değişmeyecek kararlar

- **Sahne anahtarları korunur.** `'StroopPrototype'` gibi Mini Oyun anahtarları eşler arasında `match.games` ile
  gidip geliyor ve D1'de `legs.mini_game`, `minigame_votes` olarak saklanıyor (ADR 0002). Sınıf ya da klasör adı
  değişse de anahtar değişmez; değişmesi gerekirse ölçüm geçmişi için ayrı bir karar gerekir.
- **İzci kuralı sürer.** Bu planın dışındaki kodda kurallar yalnızca dokunulan yerde uygulanır.
- **Saf katman Phaser ve ağ kodu içermez** (ADR 0001). Yeni çıkarılan her kural modülü `node --test` ile
  yüklenebilmelidir: `phaser`, Phaser'lı `src/game/ui/` modülleri (`widgets.ts`, `art.ts`, `transitions.ts`)
  ya da `window` okuyan `display.ts` import edemez; `ui/palette.ts` ve `ui/format.ts` saftır.

## Sıra ve bağımlılıklar

Bir issue, `Blocked by:` satırındaki issue'ların hepsi kapanmadan başlamaz.

| Dalga | Issue'lar |
|---|---|
| Güvenlik ağı | 01 CI, 10 Prettier/ESLint (01'den sonra) |
| Hatalar | 02 Mini Oyun hızı, 03 ESC, 04 Tur Açılışı, 05 Bridge, 06 Oda bağlantısı, 07 Etap anahtarı |
| Ölçüm | 08 kayıt sözleşmesi, 09 panel |
| Online çekirdek | 11 test boşlukları, 12 ortak rastgelelik, 13 hibritler, 14 kazanılan Sayı, 15 Recorder, 16 Room.ts, 17 tipler |
| Online sahneler | 18 ui.ts, 19 Match kararları, 20 aşama zamanı, 21 Match görünümleri, 22 LiveFeed |
| Mini Oyunlar | 23 MiniGame, 24 oyun kuralları, 25 tur döngüsü ve kayıt, 26 arcade geometri, 27 sihirli sayılar |
| Temizlik | 28 ölü şablon kodu, 29 klasör adları |

## Bulguların özeti

- **Online çekirdek:** saf durum katmanı iyi ayrılmış ve testli, ama `MatchState`/`RoomState` dışarıya yazılabilir
  alanlar açıyor ve `Room.ts` hem ağ katmanı hem Maç akışının zamanlayıcısı. Recorder Etap Süresini yan kanaldan
  alıyor; bu, aynı doğrulamanın iki yerde yazılmasının kök nedeni.
- **Online sahneler:** `Match.ts` 751 satır, ~20 alan, 9 modül düzeyi global ile cihaz belleği tutuyor ve oyun
  kurallarını ("+1 Sayı", hükmen galibiyet) kendisi yeniden hesaplıyor. Hiç testi yok.
- **Mini Oyunlar:** `MiniGame` hem sahne çerçevesi hem Maç protokolü; ~10 yerde "Maçta mıyım?" diye dallanıyor.
  Tur döngüsü ~12 oyunda kopyalanmış, oyun kuralları sahnelere kilitli ve test edilemiyor.
- **Ölçüm:** kayıt biçimi 7 yerde elle yazılmış; bir alan kayarsa worker bütün paketi reddediyor, istemci hatayı
  yutuyor ve veri sessizce kayboluyor.
- **Testler ve araçlar:** testler hızlı ve domain dilinde, ama tip denetlenmiyor, `Feed` testleri rastgeleliğe
  bağlı ve CI deploy'dan önce hiçbir şey denetlemiyor.
