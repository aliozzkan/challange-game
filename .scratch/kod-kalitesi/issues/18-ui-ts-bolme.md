# ui.ts Phaser'sız ve Phaser'lı parçalara bölünsün

Status: resolved
Blocked by: -

Online sahnelerdeki karar mantığının test edilebilmesinin (19, 21) ön koşulu.

## Neden

- `ui.ts` Phaser import ediyor; renk ve süre biçimlendirme gibi saf yardımcıları (`teamColor`, `seconds`, palet)
  kullanan her modül de dolaylı olarak Phaser'a bağlanıyor ve `node --test` ile yüklenemiyor.
  Örnek: `Match.ts`'deki `legResultCard`/`roundEndCard` saf olmalarına rağmen test edilemiyor.
- Klasör bağımlılıkları iki yönlü: `picker/MiniGame.ts:10-11` `online/`'dan `COUNTDOWN_MS` ve `ui.ts` import ediyor;
  `online/Match.ts:19-20`, `Lobby.ts:9`, `FeedWindow.ts:14` `picker/`'dan import ediyor.
- `ui.ts`'in 8 bölüm ayırıcısı var (CODING_STANDARDS Yorumlar 11: dosya bölünmeli).
- `ui.ts` API'si: `scoreboardHeight` ve `BG` dışa açık ama kullanılmıyor; `savedAvatar()` adı okuma ama storage'a
  yazıyor; `text()` renk olarak string, `rect()`/`circle()` sayı alıyor; Feedback CSS'i palet hex'lerini tekrar ediyor.

## Yapılacaklar

- `src/game/ui/palette.ts` ve `src/game/ui/format.ts` (Phaser'sız), `src/game/ui/widgets.ts` (Phaser).
- `COUNTDOWN_MS` `MatchRun` üzerinden verilir; `picker/` `online/`'ı import etmez.
- Kullanılmayan dışa aktarımlar silinir; `savedAvatar` → `loadOrCreateAvatar` (ya da okuma/yazma ayrılır).

## Kural

CODING_STANDARDS: Tasarım 3, Nesneler 4–5, Yorumlar 11. Smell: Taşınamazlık.

## Doğrulama

- Bir test dosyası `palette.ts` ve `format.ts`'i import edebiliyor.
- `grep` ile `picker/` altında `online/` importu yok.
- Tarayıcıda bütün ekranlar (Giriş, Lobi, Maç, Menü, birkaç Mini Oyun) aynı görünüyor.

Boyut: M

## Comments

### Çözüm

- `online/ui.ts` silindi; içeriği `src/game/ui/` altında beş dosyaya taşındı (kod satırları değişmedi):
  - `palette.ts` (Phaser'sız): renkler, `hex`, `teamColor`, fontlar (`HEAD`, `BODY`).
  - `format.ts` (Phaser'sız): `up`, `seconds`.
  - `widgets.ts` (Phaser): `label`, `timeBar`, kutu, düğme, Avatar, madalya, ses düğmesi, Tepki çubuğu, `Spot`.
  - `transitions.ts` (Phaser): `FADE_MS`, `enterScene`, `leaveScene`, `isLeaving`, `slideIn`.
  - `art.ts` (Phaser): piksel dokular (`prepareArt`, taç, göz).
  Sapma: issue üç dosya diyordu. Geçişler ve dokular ayrı dosyalara alındı; tek `widgets.ts`'te bölüm ayırıcıları
  (Yorumlar 11) yerinde kalacaktı. Hiçbir dosyada bölüm ayırıcısı yok.
- Bu cihazın Avatarı (`localStorage`) arayüz değil, cihaz belleği olduğu için `online/deviceAvatar.ts`'e taşındı;
  `savedAvatar` → `loadOrCreateAvatar`, `saveAvatar` aynı.
- `MatchRun.countdown: boolean` → `MatchRun.countdownMs: number` (0: geri sayım yok, Turun ilk Etabı). `Match.ts`
  `COUNTDOWN_MS`'i verir; `MiniGame.ts` `online/`'ı artık import etmiyor (`picker/` → `online/` importu kalmadı).
- Kullanılmayan dışa aktarımlar silindi: `BG` (hiç kullanılmıyordu), `Scoreboard.scoreboardHeight`. `TEAM_COLORS`
  modül içine alındı (yalnızca `teamColor` kullanıyor).
- Feedback CSS'i palet hex'lerini ve font adlarını `palette.ts`'ten alıyor. Seçili yıldızın altın sarısı için
  `GOLD` (0xe4a400) adlandırıldı; birincilik madalyası da onu kullanıyor. Dokunulan, 120'yi aşan CSS satırları
  sarıldı.
- `spec.md`'deki "saf katman ... `ui.ts` import edemez" kuralı yeni dosya adlarıyla güncellendi.
- Kapsam dışı bırakılanlar (bilerek):
  - `label()`/`ButtonOptions` renk olarak string, `drawBox`/`rect()` sayı alıyor. Birleştirmek ~60 çağrı yerini
    değiştirir ve "Yapılacaklar"da yoktu; Match görünümleri (21) ve MiniGame (23) issue'larında ele alınabilir.
  - `widgets.ts`/`art.ts` hâlâ `online/avatars.ts`, `reactions.ts`, `sound.ts`'i import ediyor (`ui/` → `online/`).
    Klasör düzeni issue 29'da.
  - Taç ve göz piksel verisindeki renkler (`'#1b1b1b'` gibi) ve geçişteki karartma rengi (27, 27, 27) paletle aynı
    değerleri tekrar ediyor; dokunulmadı.

### Doğrulama

- `tests/format.test.ts`: `palette.ts` ve `format.ts`'i `node --test` ile yüklüyor (Etap Süresi biçimi, Türkçe
  büyük harf, Takım renkleri, İzleyici rengi, hex). Önce kırmızı (modül yok), sonra yeşil.
- `grep -rn "online/" src/game/prototype/picker/` boş.
- `npm run typecheck` temiz, `npm test` 196/196, `npm run lint` 0 hata (yeni uyarılar yalnızca taşınan kodun
  mevcut sihirli sayı uyarıları; dosya başına toplamlar taşınmadan önceki `ui.ts` ile aynı).
- Tarayıcı: diğer ajanların değişiklikleri sayfayı yenilemesin diye HEAD'in bir kopyası (8091) ile HEAD + bu
  değişikliğin bir kopyası (8092) ayrı Vite önbellekleriyle çalıştırıldı. Panel arka planda kaldığı için
  (requestAnimationFrame çalışmıyordu) oyun döngüsü sahte zamanla elle sürüldü ve görüntüler
  `renderer.snapshot` ile alınıp piksel piksel karşılaştırıldı:
  - Giriş, Menü, 8 Mini Oyunun hazır ekranı ve oynanış ekranı (Farklı Olanı Bul, Hangisi Büyük, Ok Dizisi, Stroop,
    Köprü Kur, Hızlı Yazma, Sırala; rastgelelik sabitlendi): piksel farkı 0. Kanat Çırp'ın oynanış ekranında
    yalnızca fizik ilerlemesi farklı (ilk karenin süresi), borular ve arayüz aynı.
  - Lobi: fark yalnızca Oda kodu ve bağlantı (port farkı) bölgelerinde.
  - Geri Bildirim penceresi: bütün öğelerin hesaplanan stilleri (renk, zemin, çerçeve, gölge, font) aynı.
  - Madalyalar, taç, göz, süre çubuğu, pasif düğme: piksel farkı 0.
  - Maçta geri sayımsız açılış (`countdownMs: 0`, BAŞLA!): piksel farkı 0.
  - Botlarla iki Turluk Maç (Tur Açılışı, yarış, Canlı Yayın penceresi, Devirden sonra geri sayımlı Mini Oyun,
    Tur Sonu, Maç sonu/Etap Kralı): iki kopyada ekran ekran gözle karşılaştırıldı, aynı. Botların zamanlaması
    rastgele olduğu için bu ekranlar piksel olarak karşılaştırılamadı.

