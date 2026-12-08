# Çok Oyunculu Maç Denemesi (Devir, Kopma, 3–4 Takım, İzleyici)

Status: resolved

Kodda var ama hiç uçtan uca denenmedi. Bot Oyuncular (`bots.html`, `npm run dev`) bunu tek kişiyle denemek için yazıldı. (`02-takimlar-ve-mac.md` içindeki açık maddelerden taşındı.)

## Denenecekler

- Takımında birden fazla Oyuncu olan Maçta Devir: sıradaki Oyuncu bağlıysa yarış ona geçiyor mu, bağlı değilse aynı Oyuncu mu devam ediyor?
- Maç sırasında Etabı oynayan Oyuncu kopunca bağlı Takım arkadaşı Etabı baştan devralıyor mu (`playerLeft`)? Botların "Etap ortasında kop" seçeneğiyle.
- 3 ve 4 Takımlı Maç, yarış şeridinde her Takım için bir kulvar.
- Maç sırasında Odaya yeni Oyuncu girince İzleyici olarak başlıyor mu ve Maçı bozuyor mu?
- Tur bitince diğer Takımlarda süren Mini Oyunların kapanması.

Bulunan hatalar yeni issue olarak yazılır. Bütün Oyuncuları kopan Takım ayrı konu: `05-bos-kalan-takim.md`.

## Comments

## Sonuç (2026-12-08)

Yerel `npm run dev` sunucusunda, Oda Sahibi bir tarayıcı sekmesinde (İzleyici, Takımsız), botlar ikinci sekmede `bots.html` ile. Bağlantı PeerJS'in ortak ücretsiz sunucusu üzerinden. Üç deneme yapıldı:

| Deneme | Kurulum | Sonuç |
|---|---|---|
| 1 | 2 Takım × 2 Oyuncu, Hedef Sayı 5, kopma yok | **Geçti.** 8 Tur oynandı, Kırmızı 5–3 kazandı, "LOBİYE DÖN" ile Lobiye dönüldü ve Takımlar yerinde kaldı. Her Turda ilk Etabı bitiren Oyuncudan sonra Takım arkadaşına Devir oldu (bot günlüğünde Etap 1 bitişi ile Etap 2 başlangıcı aynı saniyede). Tur'u bir Takım kazanınca diğerinin süren Etabı bırakıldı (botlar "Sırasını bekliyor"a döndü). |
| 2 | 3 Takım × 2 Oyuncu, Hedef Sayı 3, kopma ihtimali 0,4 | **Kısmen geçti.** 3 kulvarlı yarış şeridi doğru çizildi. Etabın ortasında kopan Oyuncunun Etabını bağlı Takım arkadaşı baştan devraldı (Yeşil: Bot 6 koptu, Bot 5 aynı saniye başladı). Maç sırasında kopup dönen Oyuncular İzleyici olarak girdi ve Maçı bozmadı. Ama bütün botlar koptuğunda hiçbir Takımda bağlı Oyuncu kalmadı ve Maç **Tur 3'te kilitlendi** (bkz. `05-bos-kalan-takim.md`). |
| 3 | 4 Takım × 1 Oyuncu, Hedef Sayı 3, kopma yok | **Geçti.** 4 kulvar çizildi, tek Oyunculu Takımda (tek Etap) Devir gerekmeden Tur'lar kapandı; dört Tur boyunca farklı Takımlar kazandı. Maçın sonuna kadar beklenmedi. |

Kapanan açık maddeler: Devir, kopan Oyuncunun Etabının devralınması, 3 ve 4 Takım, Maç sırasında katılan İzleyici.

Bu deneme **neyi kapsamıyor**: Botlar gerçek Mini Oyun açmaz, yalnızca süre sayıp Etabı bitirir. Yani Mini Oyunun Maçta açılıp kapanması (`MatchRun.exit`: Turu başka Takım kazanınca oyunun hemen bırakılması), geri sayım ve gerçek Oyuncudan gelen ilerleme bu denemede sınanmadı. Bu kısım gerçek bir Oyuncuyla elle denenmeli; `03-gercek-ag-ve-sunucu.md` içine eklendi.

Bulunan hata: `05-bos-kalan-takim.md` içine yazıldı.
