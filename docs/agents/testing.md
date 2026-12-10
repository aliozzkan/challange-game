# Test ve doğrulama

Testler az, hızlı ve basit tutulur. Doğrulama, işin kendisinden uzun sürmez.

## Önce: neyi doğrulayacağını yaz

İşe başlamadan issue'nun `## Doğrulama` bölümüne en fazla üç madde yazılır: neyin bozulması kabul edilemez ve hangi
yoldan bakılacak (birim testi, tip denetimi, tarayıcı). Listede olmayan şey test edilmez.

## Birim testi

- Yalnızca yeni ya da değişen **saf kural** için yazılır (Phaser'sız, ağsız modüller; ADR 0001).
- Bir kural için bir test. Kenar durumlar yalnızca kuralın kendisi bir kenar durumsa test edilir.
- Mevcut test dosyasına eklenir; yeni dosya yalnızca yeni bir modül için açılır.
- Sahne, ağ ve Phaser'a bağlanan kod için test yazılmaz: bağlantıyı tip denetimi yakalar.

## Tarayıcı

- Yalnızca ekranda görünen ya da yalnızca oynanınca görülen bir değişiklikte bakılır.
- Tek senaryo: değişen Mini Oyun menüden açılır ve bir kez oynanır. Maç gerekiyorsa `bots.html` ile tek Maç.
- Bakılan iki şey: beklenen davranış görünüyor mu, konsolda hata var mı.
- Ekran görüntüsü yalnızca görsel bir değişiklikte alınır.

## Komutlar

- Çalışırken tek dosya: `node --experimental-transform-types --no-warnings --test tests/<dosya>.test.ts`
- Çalışırken: `npm run typecheck`
- Sonda bir kez: `npm test` ve `npm run lint`
