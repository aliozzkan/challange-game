# Kazanılan Sayı ve Maçın bitiş nedeni Maç durumundan gelsin

Status: resolved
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

## Comments

### Çözüm

- `MatchSnapshot` iki alan kazandı: `roundPoints` (Turu alan Takımın o Turda kazandığı Sayı; Turu alan Takım yoksa 0)
  ve `endReason` (`MatchEndReason | null`; Maç sürerken null). `MatchState` içinde `roundWinner` alanı
  `roundWin: { teamId, points }` oldu; Turu alan Takım ile kazandığı Sayı birlikte atanıp birlikte sıfırlanır.
- "Turu kazanan 1 Sayı alır" kuralı tek yerde: `MatchState.ts`'de `ROUND_POINTS` ve dışa açık
  `winsMatchWithRound(match, teamId)` ("Takım bu Turu alırsa Hedef Sayıya ulaşır mı"). Oda Sahibinin `winRound`
  kararı da Oyuncunun cihazındaki Etap Sonucu kartı (`Match.ts` `legResultCard`) da bunu çağırır. Kart, Oda
  Sahibinin kararını beklemeden gösterildiği için snapshot alanı ona yetmiyordu; bu yüzden alan yerine fonksiyon.
- `Scoreboard.ts`: `before`/`winner`/`delay` seçenekleri yerine tek `roundPointsAfter` (ms). Turdan önceki Sayıları
  ve "+N" etiketini `match.roundWinner`/`match.roundPoints`'ten kendisi çıkarır. `Match.ts` `drawBoard` artık
  `scores[winner] - 1` hesaplamıyor.
- `Match.ts` Maç sonu açıklaması `endReason`'a bakıyor (`target_reached` / `last_team`; diğer hâl "Bütün Takımlar
  Odadan ayrıldı"); `scores < targetScore` ile hükmen galibiyet türetmesi silindi.
- `Recorder.ts`: `round_ended.points` = `match.roundPoints`; `match_ended` "bu hâlde `endReason` null'dan dolu hâle
  geçti" koşuluyla ve `reason: match.endReason` ile yazılır; `scores >= targetScore` hesabı silindi.
- Karar: bitiş nedeninin tipi olarak ölçüm sözleşmesindeki `MatchEndReason` (`src/shared/measure.ts`) kullanıldı;
  yeni bir ad kümesi (`target`/`forfeit`/`noTeams`) açılmadı. Değerler D1'de saklanan değerlerle aynı, Recorder
  eşleme yapmadan kopyalıyor; Tur Süresi/Final Turu gelince `time_up`/`final_round` da tipte hazır. Bedeli:
  `MatchState` saf `shared/measure.ts`'e tip düzeyinde bağlandı.
- Kapsam dışı bırakılan (issue 19'a ait): `Match.ts`'deki `roundEndCard`, `cue()` ses seçimi ve `stage()` hâlâ
  "Turu alan Takım yok" (`roundWinner === null`) üzerinden "Takımlar ayrıldı" sonucuna varıyor. Davranış doğru,
  ama `endReason` okunarak yazılabilir; 19'daki `matchOverSummary`/`MatchScreenMemory` işinde ele alınmalı.

#### Issue 11 bulgusu: `no_team` (Hiç Takım kalmadı)

`RoomState.remove` her ayrılışta `match.playerLeft`'i hemen çağırıyor ve bağlantıyı Odadaki Oyuncu listesinden
okuyor. Bu yüzden Oda üzerinden ilk Takım elendiği anda Maç `last_team` ile biter, kalan Takım kazanır; `no_team`
yalnızca `MatchState` doğrudan kullanılıp birden çok bağlantı `playerLeft` çağrılmadan önce koparsa oluşur
(MatchState ve Recorder testleri bunu böyle kuruyor). Oda Sahibi ayrılırsa Oda kapanır, Maç sonu kaydı yazılmaz.
Davranış değiştirilmedi: kazanansız dal `MatchState`'in kendi sözleşmesinin parçası (çağıranın sırasına güvenmeden
"kimsenin bitiremeyeceği Turda sonsuza kadar bekleme" korumasını sağlıyor) ve onu kaldırmak ya da Odada
ayrılışları toplu işlemek bir ürün kararı. `endReason: 'no_team'` snapshot'ta bu dal için var, Maç sonu ekranı
"Bütün Takımlar Odadan ayrıldı." gösterir. Karar verilirse: ya dal kalır (bugünkü hâl), ya da Oda aynı anda kopan
bağlantıları toplu bildirerek bu sonucu gerçekten üretir.

### Doğrulama

- Test-first (kırmızı → yeşil), `tests/MatchState.test.ts`'e 7 test: Tur Sonunda kazanılan Sayı (1), Turu alan Takım
  yokken 0, Maç sürerken bitiş nedeni yok, `target_reached`, `last_team`, `no_team`, `winsMatchWithRound` (Hedef
  Sayıya bir Tur kalan Takım için true, diğeri için false).
- `tests/Recorder.test.ts` değiştirilmeden geçti (16/16).
- `npm test`: 232/232 (çalışma ağacında, diğer ajanların değişiklikleriyle); yalnızca bu issue'nun değişiklikleri
  uygulanmış HEAD kopyasında `npx tsc --noEmit` temiz, `npm test` 203/203. `npx prettier --check` kendi dosyalarımda
  temiz.
- Tarayıcı (HEAD + bu issue, ayrı Vite önbelleğiyle 8093 portunda; üç sekme: Oda Sahibi, rakip Oyuncu, İzleyici;
  Etaplar `session.completeLeg` ile bitirildi, arka plandaki sekmeler `game.loop.step` ile sahte zamanla sürüldü):
  - Hedef Sayı 2 ile Maç: Final Turunun Tur Sonunda Skor Tablosu önce eski Sayıyla (1/2) çizildi, sonra "2/2" ve "+1"
    etiketiyle güncellendi; Maç sonu (İzleyici) "KAZANAN: KIRMIZI" / "KIRMIZI TAKIMI 2 SAYIYA İLK ULAŞTI.".
  - İkinci Maçta rakip Oyuncu Tur Açılışında Odadan ayrıldı: snapshot `endReason: 'last_team'`, `roundPoints: 0`;
    Oda Sahibi "ZAFER!" / "DİĞER TAKIMLAR AYRILDI: MAÇ SİZİN!", İzleyici "KAZANAN: KIRMIZI" / "DİĞER TAKIMLAR
    AYRILDI: MAÇI KIRMIZI ALDI." gördü.
  - Botlar (`/bots.html`) kullanılmadı; aynı akış sekmelerle elle sürüldü. Etap Sonucu kartındaki "Maçı aldınız!"
    tahmini tarayıcıda gözle görülmedi (yalnızca `winsMatchWithRound` testiyle doğrulandı).
