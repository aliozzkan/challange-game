# Takımlar ve Maç

Status: resolved

Online katmanın ikinci adımı: Oda Sahibi Lobide Takımları kurar, Hedef Sayıyı seçer ve Maçı başlatır. Takımlar Turlarda Etap Etap Mini Oyun oynar; Hedef Sayıya ilk ulaşan Takım kazanır.

## Prototipten çıkan kararlar

Soru: Maç, Oda Sahibinin cihazında yönetilerek baştan sona oynanabilir mi?

Cevap: Evet. İki sekmeyle, 1'e 1 bir Maç baştan sona oynatıldı.

- Oda iki Takımla açılır; Oda Sahibi 4'e kadar çıkarabilir. Yeni gelen Oyuncu İzleyici olarak başlar. Maç sürerken Takımlar değiştirilemez.
- Bir Turdaki Etap sayısı, bir Takımdaki Oyuncu sayısına eşittir.
- Etabını bitiren Oyuncu bunu Oda Sahibine bildirir; Etabın geçerli olup olmadığına, Devre ve Sayıya Oda Sahibinin cihazı karar verir.
- Bir Takım Turu kazanınca diğer Takımlarda süren Mini Oyunlar kapanır.
- Mini Oyun Maç hakkında bir şey bilmez; yalnızca bittiğini haber verir. Böylece aynı Mini Oyun hem tek başına hem Maçta açılabiliyor.

## Geçici varsayılanlar

Bunlar tasarım kararı değil, prototipi çalıştırmak için seçilmiş değerler:

- Turu kazanan Takım her zaman 1 Sayı alır. Hıza göre artan Sayı yok.
- Tur Süresi, Maç Süresi ve Final Turu yok; Maç yalnızca Hedef Sayıyla biter.
- Hedef Sayı 1–20 arası seçilir, varsayılan 5.
- Mini Oyun başlamadan önce kuralın ekranda durduğu 3 saniyelik geri sayım var.
- Tur bitince sonraki Tur 4 saniye sonra başlar.
- Stroop ve Hızlı Yazma Maç havuzunda değil; ortak Mini Oyun iskeletine taşınmaları gerekiyor.

Prototip kodu: `prototype/oda-ve-lobi` dalı, `src/game/prototype/online/`.

## Açık

- Devir hiç çalıştırılmadı: Takımda birden fazla Oyuncu, yani en az 4 sekme gerekiyor.
- Maç sırasında kopan Oyuncunun Etabını Takım arkadaşının devralması denenmedi.
- 3 ve 4 Takımlı Maç ile Maç sırasında katılan İzleyici denenmedi.
- Bir Takımın bütün Oyuncuları koparsa ne olacağı tanımlı değil.
- Oda Sahibi Etap sonuçlarına güveniyor: Oyuncunun Mini Oyunu gerçekten bitirdiği doğrulanmıyor.

## Comments

- 2026-12-08 — Çözüldü: Takımlar, Maç, Tur, Etap ve Devir `main`'de (`MatchState.ts`). Kodda olanlar: Devir (`completeLeg`), kopan Oyuncunun Etabını bağlı Takım arkadaşının devralması (`playerLeft`), 4 Takıma kadar Maç (`MAX_TEAMS`), Stroop ve Hızlı Yazma'nın Maç havuzunda olması, yarış şeridi ve Etap içi ilerleme, bot Oyuncular (`bots.html`).
- "Oda Sahibi Etap sonuçlarına güveniyor" maddesi yeni issue gerektirmiyor: bu risk `docs/adr/0001-oda-sahibinin-cihazi-maci-yonetir.md` içinde bilerek kabul edilmiş.
- Kalan açık maddeler yeni issue'lara taşındı: `05-bos-kalan-takim.md`, `06-sayi-ve-sureler.md` ve `07-cok-oyunculu-deneme.md`.
