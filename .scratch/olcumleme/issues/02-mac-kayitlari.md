# Oda Sahibinin Oda, Maç, Tur ve Etap Kayıtlarını Göndermesi

Status: resolved
Blocked by: 01

Oda Sahibinin cihazı olayları olur olmaz Worker'a gönderir (ADR 0001, ADR 0002). Kararlar `../spec.md` içinde.

## Yapılacaklar

- **Anonim cihaz kimliği:**
  - İlk açılışta rastgele üretilir ve tarayıcıda saklanır.
  - Saklama mümkün değilse (gizli pencere) her oturumda yeni bir id üretilir.
  - Oyuncular Odaya katılırken anonim id'lerini Oda Sahibine bildirir.
- **Gönderim ancak şu koşullar sağlanırsa yapılır:** Yayın derlemesi (`import.meta.env.PROD`) ve tanımlı bir Worker adresi. Geliştirme ortamında hiçbir şey gönderilmez.
- **Gönderim Oyunu asla bozmaz.** Hata olursa sessizce düşer. Sekme kapanırken `sendBeacon` / `keepalive` kullanılır.
- **Oda kayıtları:** Oda kuruldu, Oyuncu katıldı, Oyuncu ayrıldı, Oda kapandı.
- **Maç kayıtları:**
  - Maç başladı: Takımlar ve Oyuncuları, Hedef Sayı, bot içeriyor mu.
  - Maç bitti: Bitiş nedeni ve kazanan. Bitiş kaydı hiç gelmeyen Maç sorgularda "yarım kaldı" sayılır.
- **Tur kayıtları:** Tur bitti, ile birlikte Tur Süresi, kazanan Takım ve Sayı.
- **Etap kayıtları:**
  - Etap bitti: Oyuncu, Mini Oyun, Etap Süresi (geri sayım hariç) ve sonuç.
  - Tur başka Takımca bitirilince kesilen Etaplar ve Oyuncu kopunca kesilen Etaplar da kaydedilir. Bu kayıtlar o ana kadarki süreyi ve ilerlemeyi içerir.
- **Bot tespiti:** Bot Oyuncuların (`src/bots`) kendilerini tanıtması gerekiyorsa katılma mesajına bir işaret eklenir.
- **Sürüm:** Derleme sırasında eklenir (ör. commit kısa hash'i).

## Kabul

- Yayın derlemesiyle (ya da Worker adresi verilmiş bir `vite preview` ile) oynanan 2 Takımlı bir Maçta D1'de şunlar görünüyor:
  - Oda, Maç, her Tur ve her Etap kaydı.
  - Kesilen Etaplar `round_over` sonucuyla.
- `npm run dev` ile hiçbir istek gitmiyor.

## Comments

- 2026-12-08 — Uygulandı.
  - Kayıt üretici `Recorder.ts`: Odanın art arda gelen hâllerinden kayıtları çıkaran saf bir modül, `tests/Recorder.test.ts` ile 8 testi var.
  - Gönderim `Measure.ts`: Anonim cihaz kimliği, sürüm, gönderimin yalnızca yayında olması, sekme kapanırken `sendBeacon`.
  - Bağlantı `Room.ts`: Katılma mesajı anonim kimliği ve bot işaretini taşır.
  - **Karar (kullanıcıyla):** Etap Süresini Oyuncunun cihazı ölçer (`MiniGame` → `done(legMs)` → `legDone` mesajı); kaydı Oda Sahibi gönderir. Kesilen Etaplarda süre, Oda Sahibinin saatinden geri sayım düşülerek tahmin edilir.
  - **Worker değişikliği:** `match_started.teams` artık `[{ team, players }]` biçiminde, çünkü Takım id'leri ardışık olmayabilir (Mavi silinince 0 ve 2 kalır). **Worker yeniden yayınlanmadan oyun yayınlanırsa Maç başlangıç kayıtları reddedilir.**
  - Yayın derlemesi, yerel `wrangler dev` Worker'ına bağlanarak bot Maçıyla uçtan uca denendi. Oda, Oyuncular, Maç (`has_bots=1`, Takımlar 0 ve 2), iki Tur, kesilen Etaplar ve Oda kapanışı D1'e doğru düştü. `npm run dev` ile hiçbir istek gitmiyor; kayıtlar konsola yazılıyor.
  - Denenmeyen: Gerçek bir Oyuncunun oynadığı Etabın bildirdiği süre. Botlar süre bildirmiyor, bu yollar yalnızca kodda ve testte sınandı.
