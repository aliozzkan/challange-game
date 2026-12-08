# Her An Açılabilen Geri Bildirim

Status: ready-for-agent
Blocked by: 01

Oyuncunun yarış dışında istediği anda serbest yazıyla Geri Bildirim (öneri, hata bildirimi) verebilmesi. Kararlar `../spec.md` içinde.

## Yapılacaklar

- "Geri Bildirim" düğmesi Ana sayfada, Lobide ve Maç sonu ekranında bulunur, yarış sırasında yoktur.
- Düğme serbest yazı alanı açar (en fazla 1.000 karakter). E-posta ya da isim alanı olmaz.
- Yazıyla birlikte otomatik olarak gidenler: anonim id, o anki Oda ve Maç (varsa), tarayıcı bilgisi (user agent, ekran boyutu), sürüm.
- Gönderim başarılı olunca kısa bir teşekkür gösterilir. Hata olursa Oyuncuya "gönderilemedi" denir; yazı kaybolmaz.

## Kabul

- Üç ekranın her birinden gönderilen yazı D1'deki `feedback` tablosunda `free` türüyle ve doğru Oda/Maç bilgisiyle görünüyor.

## Comments
