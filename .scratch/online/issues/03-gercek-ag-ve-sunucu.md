> Taşındı: SMY-22 (Multica)

# Gerçek Ağda Deneme ve Sunucu Kararı

Status: ready-for-human

Online katman şu an yalnızca aynı bilgisayardaki sekmelerle denendi. Yayına çıkmadan önce gerçek ağda doğrulanmalı ve bağlantı altyapısı kararı verilmeli. (`01-oda-ve-lobi.md` içindeki açık maddelerden taşındı.)

## Yapılacaklar

- İki ayrı bilgisayarda, farklı ağlarda (ör. biri mobil hotspot) Oda kurup linkle katılmayı dene.
- 12 kişilik dolu Oda dene. Kodda 13. Oyuncunun reddi var (`MAX_PLAYERS`, "Oda dolu."), ama gerçek 12 bağlantıyla denenmedi.
- Nabız eşiğini ölç: sessizce kopan Oyuncu gerçekte ne kadar sürede listeden düşüyor? (Kodda 2 sn'de bir nabız, 8 sn sessizlik; `Room.ts`.)

## Karar gerektiren

- PeerJS'in ücretsiz ortak tanıştırıcı sunucusunun ve ücretsiz aktarma (TURN) sunucusunun süreklilik garantisi yok. Yayında kendi tanıştırıcı sunucumuza ve TURN'e geçilecek mi, geçilecekse nerede barındırılacak? (ADR 0001 küçük bir eşleştirme sunucusunun gerekeceğini zaten belirtiyor.)

## Comments

- 2026-12-08 — `07-cok-oyunculu-deneme.md` botların gerçek Mini Oyun açmadığını belirtti. Gerçek ağda ayrıca bir Oyuncuyla elle denenecek: Maç sırasında Mini Oyunun açılması (3 sn geri sayım), Tur'u başka Takım kazanınca oyunun hemen bırakılması (`MatchRun.exit`) ve Mini Oyunun ilerleme bildirimi.

- 2026-12-08 — ADR 0002 ile ölçüm için ücretsiz bir Cloudflare hesabı açılacak. Kendi tanıştırıcı sunucumuz gerekirse aynı hesapta Durable Objects ile kurulabilir (ücretsiz planda var: günde 100K istek, yalnızca SQLite depolama).
