# İzlenme sayacı

Status: resolved
Blocked by: 02

Oynayan Oyuncu, Takım arkadaşlarının ve İzleyicilerin kendisine baktığını bilir. Tepkilerle birlikte bu "herkes bana bakıyor" hissini verir. Kararlar `../spec.md` içinde.

## Yapılacaklar

- Yarış şeridinde (`RaceStrip`) küçük bir "👁 N" göstergesi bulunur. Göz, Kartuş Kutusu dilinde piksel bir ikondur.
- N, o an bu Oyuncunun yayınını gerçekten alan kişi sayısıdır (02'den gelir). Kimin izlediği gösterilmez.
- N = 0 olduğunda gösterge görünmez.
- Gösterge oyunun alanına girmez ve şeritteki Tepki ikonlarının yerini kapatmaz.
- Sayı değişince ses çalmaz ve dikkat dağıtan bir animasyon olmaz.

## Kabul

- İki Takım arkadaşı izlerken oynayanın şeridinde "👁 2" görünüyor. Biri yayını kapatınca "👁 1" oluyor.
- Kimse izlemiyorsa gösterge görünmüyor.

## Comments

- 2026-12-08 — Uygulandı.
  - **Gösterge:** `RaceStrip`'te, "Bitiş"in sağında piksel bir göz (`ui.ts`, `EYE`) ve sayı.
    - Sayı `session.feed.viewers` değeridir, yani bağlantısı gerçekten kurulmuş izleyenler: Takım arkadaşları ve İzleyiciler. Kimin izlediği gösterilmez.
    - 0 iken görünmez.
    - Sayı değişince yalnızca yazı değişir. Ses ve animasyon yok.
  - **Yerleşim:** Gelen Tepkilerin şeritte uçuştuğu alan 10 piksel sağa kaydırıldı ve adlandırıldı (`REACTIONS_X`, `REACTIONS_SPREAD`). Böylece iki haneli sayı da (en çok 11) Tepkilerin yerine girmiyor. Gösterge oyunun alanına girmez.
  - **Tarayıcıda denendi:** Kırmızı: Ali + Veli, Mavi: 2 bot, İzleyici: Ayşe. Veli oynarken:
    - Ali ve Ayşe izliyorken şeritte 👁 2 vardı (`../ekranlar/11`, `12`).
    - Ali kapatınca 👁 1 oldu (`13`).
    - Ayşe de kapatınca gösterge kayboldu (`14`).
    - Ali yeniden açınca 👁 1 geri geldi.
  - **Denenmeyenler:**
    - Tepki uçarken göstergeyle yan yana ekran görüntüsü alınamadı. Çakışmama durumu konumlardan hesaplandı.
    - Ekran görüntülerinden sonra gösterge 850'den 840'a, Tepki alanı 900'den 910'a kaydırıldı. Bu son hâl tarayıcıda ayrıca görülmedi.
