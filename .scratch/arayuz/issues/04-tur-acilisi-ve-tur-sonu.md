# Tur Açılışı ve Tur Sonu

Status: resolved
Blocked by: 02, 03

Turlar arasında herkesin gördüğü iki an eklenir. Önce Turu kimin aldığını duyuran Tur Sonu, ardından yeni Turun Etap sırasını tanıtan Tur Açılışı. Kararlar `../spec.md` içinde.

## Yapılacaklar

- **Maç akışı:** Maçta Tur Açılışı için yeni bir aşama eklenir (bugün yalnızca `racing`, `roundOver`, `matchOver` var).
  - Bu aşamaya hem Maçın ilk Turundan önce hem her yeni Turdan önce girilir.
  - Tur Süresi bu aşama bitince başlar.
  - Aşamanın süresini Oda Sahibinin cihazı yönetir (ADR 0001).
- **Tur Açılışı** (yaklaşık 5 sn, atlanamaz, İzleyiciler dahil herkese gösterilir):
  - Her Takım bir satırda: Avatarlar Etap sırasıyla dizilir ve her birinin altında o Etabın Mini Oyunu yazar.
  - Kişiye özel bir vurgu: "Sen 2. Etaptasın: Hızlı Yazma".
  - Sonunda sesli 3-2-1-BAŞLA.
  - Final Turu gelince (issue `../../online/issues/06-sayi-ve-sureler.md`) yalnızca o Turu oynayan Takımlar gösterilir.
- **Tur Sonu** (yaklaşık 5 sn, bugünkü `ROUND_PAUSE_MS` yerine):
  - Mini Oyunun ortasındaki Oyuncunun ekranına önce kısa bir "Tur bitti" kaplaması gelir. Bugünkü sessiz `exit()` yerine bu çıkar, ardından Tur Sonu ekranına geçilir.
  - Kazanan Takımın renginde büyük bir yazı, kişiye özel: "TURU ALDINIZ!" ya da "TURU KIRMIZI ALDI".
  - Son Etabı bitiren Oyuncunun Avatarı öne çıkar.
  - Kazanılan Sayı animasyonla Skor Tablosuna eklenir.
  - Kazanan Takımda kısa bir zafer melodisi, diğer Takımlarda kısa bir kayıp melodisi çalar. İzleyicilerde ses çalmaz.
- **Sıran geldi:** Oyuncunun Etabı başlayınca (Mini Oyun açılınca) kısa bir "sıran geldi" sesi çalar. Sekme arka plandaysa başlığı "▶ SIRAN GELDİ!" diye yanıp söner, Oyuncu sekmeye dönünce normale döner. Başlık uyarısı ses kapalıyken de çalışır.
- Turu bitiren Etap aynı zamanda Maçı da bitirdiyse Tur Sonu yerine doğrudan Maç sonu (issue 07) gelir.

## Kabul

- 2 Takımlı bir Maçta Tur bitince Mini Oyunun ortasındaki Oyuncu da Tur Sonunu görüyor, ardından herkes aynı anda Tur Açılışına ve yarışa geçiyor.
- Ölçüm kayıtlarındaki Tur Süresi Tur Açılışını içermiyor.
- Sekmesi arka planda olan Oyuncunun sırası gelince sekme başlığı yanıp sönüyor; sekmeye dönünce duruyor.

## Comments

- 2026-12-08 — Uygulandı.
  - Maçta yeni `roundIntro` aşaması (`MatchState.beginRace`). Oda Sahibi `ROUND_INTRO_MS` (5 sn) sonra yarışı başlatır, Tur Sonu `ROUND_END_MS` (5 sn) sürer; `ROUND_PAUSE_MS` kalktı.
  - Ölçüm: Tur Süresi ve Turun ilk Etapları Tur Açılışı bitince başlar (`Recorder`, testli).
  - Mini Oyunun ortasındaki Oyuncuya önce "TUR BİTTİ! / TURU MAVİ ALDI" kartı (1,2 sn), sonra Tur Sonu.
  - Tur Sonu: kazananın renginde kayan bant, son Etabı bitirenin Avatarı ve süresi, +1 ile güncellenen ve sırası animasyonla değişen Skor Tablosu, kazanma/kaybetme melodisi (İzleyicide sessiz).
  - Sıran geldi: sekme gizliyken başlık yanıp söner (ses kapalıyken de). Uyarı, Phaser'ın döngüsüne değil ağ olayına bağlı, çünkü sekme gizliyken Phaser durur. Turun ilk Etabında ayrı "sıran geldi" sesi çalmaz, BAŞLA sesi yeterli.
  - Tarayıcıda denendi: 2 ve 3 Takımlı bot Maçları, Tur Açılışı geri sayımı, "Tur bitti" kartı, Tur Sonu, sekme başlığı uyarısı.
