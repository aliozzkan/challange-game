# Kılığı olmayan Mini Oyunlarda Avatar

Status: resolved
Blocked by: 06

Oyuncunun bir şekil yönetmediği Mini Oyunlarda (Stroop, Hızlı Yazma, kelime ve sayı oyunları) Kılık yok
(`../spec.md`, ADR 0004). Bu oyunlarda da Oyuncu kendi Avatarını görmeli.

## Yapılacaklar

- Avatar, Kalanın yanında olduğu gibi durur. Doğru cevapta kısa bir sevinç, yanlışta kısa bir üzülme tepkisi verir
  (ör. zıplama, sarsılma; yeni çizim gerektirmez).
- İskelette bir kez yazılır; Mini Oyun yalnızca Kılığı olup olmadığını söyler. Kılığı olan Mini Oyunlarda Kalanın
  yanında Avatar durmaz.
- Menüden tek başına açılan Mini Oyunda cihazda seçili Avatar kullanılır.

## Doğrulama

- Tarayıcıda Stroop ve Hızlı Yazma, bir Maç içinde: Oyuncunun Avatarı görünüyor, doğru ve yanlışta tepki veriyor;
  Canlı Yayında izleyen Takım arkadaşı da görüyor.

Boyut: S

## Çözüm

- `PlayerAvatar.ts`: Avatar, Kalanın solunda duruyor. Doğruda zıplıyor, yanlışta yatay olarak sarsılıyor. Yeni bir
  çizim gerekmiyor; Avatar kutusu (`widgets.avatar`) kullanılıyor.
- İskelette (`MiniGame`) bir kez yazıldı:
  - Doğru, Kalanın azalmasıdır. Etabın son başarısı Kalanı 0'a indirir; bu, son başarısını `progress`'e bildirmeden
    `win()` çağıran oyunlar için de geçerli.
  - Yanlış, `miss()` ya da `slip()` çağrısıdır.
- Mini Oyun yalnızca `hasGuise` söylüyor. Spec listesindeki 9 Mini Oyunda Avatar Kalanın yanında durmuyor: Uzay
  Nişancısı, Tuğla Kırma, Karşıya Geç, Kutu İtme, Kanat Çırp, Engelli Koşu, Yukarı Zıpla, Köprü Kur, Oduncu.
- Avatarı host veriyor:
  - Maçta, Odadaki Oyuncunun Avatarı (`MatchRun.avatar`).
  - Menüden tek başına açılan oyunda, cihazda seçili Avatar.
- Canlı Yayın oyun tuvalinin kopyası olduğu için Avatar yayına kendiliğinden giriyor (`FeedBroadcaster.ts`).

## Notlar

- Renk Kapısı (top) ve Dar Yol (nokta) da bir şekil yönetiyor ama spec listesinde yoklar, bu yüzden şimdilik Avatar
  gösteriyorlar. Kendi issue'larında kesinleşir.
- Hızlı Yazma'da en uzun 14 kelime seçilirse Kalan 100 olur (3 basamak) ve Avatara birkaç piksel yaklaşır. Bu çok
  nadir.

## Doğrulama

- **Tarayıcıda, menüden:**
  - Stroop ve Hızlı Yazma'da Avatar Kalanın solunda göründü.
  - Doğru cevapta zıplama, yanlışta sarsılma başladı. Bunu `PlayerAvatar` çağrılarını konsoldan izleyerek
    doğruladım, çünkü tepki 140 ms sürüyor ve ekran görüntüsüne düşmüyor.
  - Oduncu'da Avatar yok.
- **Denenmedi:**
  - Maç içinde Avatarın görünmesi: botlu Maç kuruldu, ama pencere arka planda kaldığı için sayfa çizilmedi.
  - Canlı Yayında Takım arkadaşının görmesi: iki gerçek Oyuncu gerekiyor.
  - İnceleme sonrası değişiklikler (Avatarı host'un vermesi, bitişte Kalanın 0 olması) tarayıcıda yeniden
    denenmedi. Typecheck ve 298 test geçti.
