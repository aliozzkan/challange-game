# Recorder: Etap Süresi Maç durumundan okunsun, observe bölünsün

Status: resolved
Blocked by: 08, 13, 14

## Neden

- Recorder Etap Süresini yan kanaldan alıyor: `Room.ts:191-192` `legTimeReported`'ı `completeLeg`'den sonra ve
  `broadcast()`'tan önce çağırmak zorunda (gizli sıra kuralı). Aynı `legMs` doğrulamasının iki yerde yazılmasının
  (`Room.ts:192`, `MatchState.ts:176`) kök nedeni bu. `MatchSnapshot.legs` doğrulanmış `ms`'i zaten taşıyor ve
  Tur Sonunda o Turun Etapları hâlâ orada.
- `observe` (`Recorder.ts:50-115`) katılma/ayrılma, Maç başlangıcı, Tur başlangıcı, Etap değişimi, Tur Sonu ve
  Maç Sonunu tek fonksiyonda yapıyor.
- `legEnded` (`:127`) 8 konumsal argüman alıyor; `result: string` davranış seçiyor (`'completed' && reported`).
- Bot bilgisi iki yerde: `Room.ts:120`'deki `bots` kümesi ve `Player.bot`; Recorder `isBot`'u bağlamdan alıyor.
- `MeasureRecord` tipsiz (08'de tiplenir).

## Yapılacaklar

- Recorder Etap Süresini `match.legs`'ten okur; `legTimeReported`, `reported` haritası ve `Room.ts`'deki çağrı ve
  ikinci doğrulama silinir.
- `observe`, olay türü başına küçük metotlara bölünür; `legEnded` bir nesne alır.
- Bitiş nedeni 14'teki snapshot alanından gelir.
- `isBot` snapshot'tan okunur; `RecorderContext`'ten çıkar.
- Kayıtlar 08'deki sözleşme tipleriyle üretilir.

## Kural

CODING_STANDARDS: Anlaşılırlık 5, Fonksiyonlar 2, 4; Nesneler 8. Smell: Gereksiz tekrar.

## Doğrulama

Recorder testleri (kayıtların içeriği değişmeden) ve 08'deki sözleşme testi geçer.

Boyut: M

## Comments

### Çözüm

- **Etap Süresi Maç durumundan:** Recorder tamamlanan Etabın süresini `match.legs`'teki `LegRecord.ms`'ten (aynı Etap
  ve Takım) okuyor. `legTimeReported`, `reported` haritası, `Room.ts`'teki çağrı ve ikinci `legMs` doğrulaması
  silindi; `legDone` artık yalnızca `if (state.completeLeg(playerId, legMs)) broadcast();`. Doğrulama tek yerde
  (`MatchState.completeLeg`). `MatchSnapshot.legs` sözleşmesine "Tur Sonunda da o Turunkileri taşır: Recorder Etap
  Süresini buradan okur" uyarısı eklendi (snapshot'tan Turun Etapları erken silinirse ölçüm saat tahminine düşer).
- **`observe` bölündü:** `observe` yalnızca dağıtıyor (Oyuncu değişiklikleri, Lobi, yeni Maç, aynı Maçta değişiklik).
  Metotlar: `playerChanges`, `matchStarted`, `matchChanges`, `startRound`, `legChanges` → `legCompleted` /
  `legDisconnected` (ortak `handOver`: Devir ya da devralma, geri sayımlı yeni Etap), `roundEnd`; saf yardımcılar
  `startsRound`, `hasBots`, `matchEnded`. Aynı Maçın iki hâli `MatchStep = { before, match, now }` olarak geçiyor
  (aksi hâlde `legDisconnected` 5 argüman alırdı).
- **`legEnded` nesne alıyor:** `legEnded(end: LegEnd, now)`. `result` artık davranış seçmiyor: ölçülen süre
  (`measuredMs`) yalnızca `legCompleted` tarafından veriliyor; yoksa Oda Sahibinin saatinden tahmin.
- **Bitiş nedeni** snapshot'taki `endReason`'dan (14'te zaten öyleydi; `!` kaldırıldı, `matchEnded` nedeni argüman
  olarak alıyor).
- **Bot bilgisi snapshot'tan:** `hasBots`, Takımların Etap sırasındaki Oyuncuların `Player.bot`'una bakıyor;
  `RecorderContext.isBot` ve `Room.ts`'teki `bots` kümesi silindi. Bot bilgisi artık yalnızca `RoomState`'te.
- **Kayıt tipleri:** `matchStarted`/`matchEnded` `RecordOf<...>` dönüyor, `legEnded` `satisfies RecordOf<'leg_ended'>`.
- **Karar: `devices` haritası kaldı.** Cihaz kimliği ölçüme ait ve snapshot her değişiklikte bütün Oyunculara
  yayılıyor; onu snapshot'a koymak anonim cihaz kimliklerini herkese dağıtırdı. CODING_STANDARDS Tasarım 5'in
  örneğiyle de uyumlu (`deviceOf` bağlamdan).
- **Davranış korundu:** Devirde `running`'den silip yeniden ekleme sırası (Map sırası Tur Sonundaki "kesildi"
  kayıtlarının sırasını belirliyor) aynı tutuldu.

### Doğrulama

- Test-first: `Recorder.test.ts`'te Etap Süresi artık `match.completeLeg('p1', 5800)` ile veriliyor (önce kırmızı:
  9000 tahmin edildi; sonra yeşil). Bot testi bağlam yerine `room.add(..., bot)` ile kuruluyor. Beklenen kayıt
  içeriklerinin hiçbiri değişmedi; her çıktı hâlâ `parseRecord` sözleşme testinden geçiyor. 16/16.
- HEAD (799c58f) + yalnızca bu issue'nun 4 dosyası ayrı bir worktree'de: `npm run typecheck` temiz, `npm test`
  231/231, `npm run lint` 0. Commit öncesi güncel çalışma ağacında Recorder/MatchState/RoomState/measure testleri
  144/144, `npx tsc --noEmit -p .` temiz.
- Tarayıcı (aynı worktree, 8115 portu, ayrı Vite önbelleği): Oda Sahibi + 3 bot, 2'ye 2, Hedef Sayı 2. Botlar
  `bots.html` ayrı sekmesinde panel gizliyken zamanlayıcı kısıtlamasıyla nabızları kesilip düştü (Tur Açılışında;
  `match_ended last_team` doğru yazıldı). Sonra botlar Oda Sahibinin sekmesinde `Bot` sınıfıyla çalıştırıldı ve
  Maç 3 Turda bitti (1-2, `target_reached`). Kayıtlar: `match_started` `hasBots: 1`, tamamlanan Etaplarda Oyuncunun
  bildirdiği süre (Oda Sahibinin `completeLeg(4321)`'i 4321, botlarınki kendi ölçtükleri), "kesildi" Etaplarında saat
  tahmini, her Turda `round_ended` (`points: 1`), `match_ended`. Geliştirmede `parseRecord` uyarısı çıkmadı.
