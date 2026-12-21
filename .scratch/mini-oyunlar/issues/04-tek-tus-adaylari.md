> Taşındı: SMY-12 (Multica)

# Tek ya da İki Tuşla Oynanan Yeni Mini Oyun Adayları

Status: ready-for-human

2013–2018 arasında mobilde tutan tek dokunuşluk oyunlardan esinlenen altı yeni Mini Oyun adayı. Altısı da seçim menüsünde oynanabilir prototip olarak duruyor (25–30); havuza girip girmeyecekleri, öncekiler gibi oynanarak karara bağlanacak.

Adaylar esin kaynağının kopyası değildir: yalnızca mekanik alınır, ad ve görünüm bize aittir. Aşağıdaki adlar öneridir.

Numaralar ilk fikir listesinin devamıdır (bkz. `03-mini-oyun-havuzu.md`).

## Adaylar

Mini Oyunda başarısız olunmaz, yalnızca daha yavaş tamamlanır. Esin kaynaklarının hepsi "yanınca biter" oyunu olduğu için her biri sabit bir hedefe ve yanlışta zaman kaybına çevrildi. Hedef sayıları ilk tahmindir.

| No | Önerilen ad | Esin kaynağı | Nasıl oynanır | Tuş | Yanlışta ne olur |
|----|-------------|--------------|---------------|-----|------------------|
| 25 | İğne Sapla | aa | Ortada dönen daireye alttan iğne fırlatılır. 8 iğne saplanınca biter. | BOŞLUK | Saplı bir iğneye çarpan iğne sayılmaz, kısa kilit. |
| 26 | Kilit Noktası | Pop the Lock | Dairenin çevresinde dönen çizgi noktanın üstüne gelince basılır. Her isabette yön değişir ve nokta yer değiştirir. 6 isabet. | BOŞLUK | Iska sayılmaz, kısa kilit. |
| 27 | Kule | Stack | Sağa sola kayan blok, alttakinin üstüne bırakılır. Taşan kısım kesilir, sonraki blok o kadar dar gelir. 8 blok. | BOŞLUK | Tamamen ıskalanan blok sayılmaz, kısa kilit. |
| 28 | Köprü Kur | Stick Hero | Tuş basılı tutuldukça çubuk uzar, bırakınca devrilip köprü olur. Boyu tutarsa karşı platforma geçilir. 5 platform. | BOŞLUK (basılı tut) | Kısa ya da uzun çubuk düşer, aynı boşluk yeniden denenir. |
| 29 | Oduncu | Timberman | Ağacın soluna ya da sağına geçip kesilir, her kesimde ağaç bir kat iner. Dalın geldiği tarafta durulmaz. 30 kesim. | SOL / SAĞ ok | Dalın altında kalınca kısa kilit. |
| 30 | Renk Kapısı | Color Switch | Top her basışta yukarı zıplar. Dönen halkanın yalnızca topla aynı renkteki diliminden geçilir. 4 halka. | BOŞLUK | Yanlış renge değen top halkanın altına geri düşer. |

## Açık

- **Kilit Noktası, 20 Tam Zamanında ile çakışıyor.** İkisi de "ibre bölgenin üstündeyken BOŞLUK" oyunu; fark, çizginin düz bir şeritte değil dairede dönmesi ve her isabette yön değiştirmesi. Yan yana oynanıp biri seçilmeli.
- **Oduncu, 19 Ok Dizisi'ne yakın.** İkisi de ok tuşuna hızlı karar verme oyunu. Oduncu'da yalnızca iki yön var ve ritim daha hızlı.
- **Altısı da "El becerisi ve zamanlama" grubunda.** Bu grupta zaten 7 oyun var; hepsi girerse 30 oyunun 13'ü aynı gruptan olur.
- **Kule'de daralma dengesi.** Başarısızlık olmadığı için kötü oynayan Oyuncunun bloğu çok daralır ve oyun onun için giderek zorlaşır. Bir alt genişlik sınırı gerekebilir.
- **Renk Kapısı prototiplemesi en zor olan.** Yer çekimi ve zıplama hissi ayar ister; diğer beşi mevcut Mini Oyun iskeletine doğrudan oturur.
- **Köprü Kur tuşu basılı tutmayı gerektiriyor.** İskelet yalnızca tuşa basılmasını dinliyor; prototip tuşun bırakılmasını kendi içinde dinliyor. Oyun seçilirse bu iskelete taşınmalı.
- Aynı Etapta bütün Takımlara aynı Mini Oyun geldiği için dönüş hızı, nokta yerleri, dal dizisi ve platform aralıkları Takımlar arasında aynı olmalı mı, yoksa rastgele mi kalmalı?

## Comments

Prototip kodu: `src/game/prototype/picker/onetap.ts`. Adaylar `games.ts` içinde `candidate` olarak işaretli: menüde görünürler ama Maçın Mini Oyun havuzuna girmezler. Kule'de blok 50 pikselden dar olmuyor. Hızlar ve hedef sayıları ilk tahmin; isabet, yanlış ve bitiş kuralları sınandı ama oyun hissi henüz oynanarak denenmedi.

- 2026-12-08 — Güncel durum: altı aday da havuza alındı, `candidate` işareti kaldırıldı ve hepsi Maça giriyor (`5fec04d`). Yukarıdaki "havuza girip girmeyecekleri oynanarak karara bağlanacak" cümlesi eskidi.
- Kapanan açık maddeler: **Köprü Kur**'un tuşu basılı tutma ihtiyacı çözüldü, iskelete `held` (basılı tuşlar) eklendi (`9dfa510`). **Kule**'nin alt genişlik sınırı var (50 piksel).
- Hâlâ açık:
  - **Kilit Noktası / Tam Zamanında** ve **Oduncu / Ok Dizisi** çakışmaları çözülmedi, dördü de havuzda. Yan yana oynayıp birini elemek ya da hepsini tutmak insan kararı.
  - Aynı Etapta bütün Takımlara aynı dizi/hız gelmesi sorusu: ortak `rnd` yardımcısı `Math.random` kullanıyor, yani şu an her Oyuncuya farklı geliyor.
  - Renk Kapısı'nın zıplama/yer çekimi hissi ve diğer hızlar oynanarak denenmedi.

- 2026-12-10 — Kararlar (bkz. `../spec.md`):
  - **Kilit Noktası / Tam Zamanında** ve **Oduncu / Ok Dizisi** çakışmaları eleme sebebi değil; "El becerisi"
    grubunun ağırlığı da değil. Bu dört oyun da diğerleri gibi yalnızca beğeniye göre kalır ya da elenir.
  - Aynı Etapta bütün Takımlara aynı dizi ve hız gelir (GLOSSARY: Etap); iş `05-etap-tohumu.md`.
  - Renk Kapısı ve diğer hızların oyun hissi, her Mini Oyunun kendi issue'sunda ayarlanır.
