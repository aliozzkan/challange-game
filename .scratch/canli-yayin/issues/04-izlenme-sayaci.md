# İzlenme sayacı

Status: ready-for-agent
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
