# Görsel Dil Prototipi (HTML)

Status: resolved

"Hafif retro arcade" ifadesini somutlaştırmak için atılabilir bir HTML sayfası hazırlanır. Sayfa oyunun koduna dokunmaz ve sahte veriyle çalışır. Amaç, issue 02'den önce görsel dili seçmek. Kararlar `../spec.md` içinde.

## Yapılacaklar

- 2–3 stil seçeneği, sekmelerle değiştirilebilir. Her seçenek farklı bir palet ve piksel font çifti kullanır. Fontların hepsi Türkçe karakterleri (ğ, ş, ı, İ, ç, ö, ü) eksiksiz göstermeli.
- Her seçenekte şu ekranlar, sahte bir 3 Takımlı Maçla:
  - Maç ekranı: kulvarlar ve Skor Tablosu
  - Tur Açılışı animasyonu: Takım satırları, Avatarlar, Mini Oyun adları, 3-2-1-BAŞLA
  - Tur Sonu ekranı: hem "TURU ALDINIZ!" hem "TURU KIRMIZI ALDI" hâli
  - Etap Sonucu kartı
  - Maç sonu: podyum ve Etap Kralı
  - Avatar havuzundan 6–8 örnek
  - Tepki ikonları ve uçuşma animasyonu
- Web Audio ile üretilen birkaç ses efekti örneği (geri sayım, Devir, Tur kazanma, Tur kaybetme, zafer), düğmeyle çalınır.

## Kabul

- Kullanıcı seçeneklerden birini (ya da bir karışımını) seçti. Seçilen palet, font ve ses karakteri bu dosyanın Comments bölümüne yazıldı.

## Comments

- 2026-12-08: Prototip hazır: `prototip-retro.html` (kökte, `bots.html` gibi yalnızca `npm run dev` ile açılır, yayın derlemesine girmez). Adres: `/prototip-retro.html?variant=A|B|C&sahne=…`
  - **A Neon Atari:** koyu zemin, parlayan neon renkler; başlıklar Jersey 20, gövde VT323; kare dalga sesler. Maç ekranında yatay kulvarlar ve sağda Skor Tablosu.
  - **B Şeker 16-bit:** mor zemin, yumuşak renkler, piksel köşeli kutular; Pixelify Sans; üçgen dalga sesler. Üstte Skor Tablosu kartları, altta karolu yol.
  - **C Kartuş Kutusu:** krem zemin, kalın siyah çizgili, çizgi roman gölgeli; başlıklar Tiny5, gövde Jersey 10; testere dalga sesler. Solda Skor Tablosu, sağda dikey kulvarlar.
  - **Font notu:** Press Start 2P (İ'yi küçük i gibi çiziyor) ile Silkscreen, Sixtyfour ve Workbench (Ğ, Ş, İ yok) Türkçe için elendi. Seçilen beş fontun hepsi ĞÜŞİÖÇ ğüşıöç karakterlerini çiziyor (tarayıcıda ölçüldü).
  - Seçim bekleniyor.
- 2026-12-08: **Görsel dil seçildi: C Kartuş Kutusu.** Krem zemin (#f2ead3), kalın siyah çizgiler ve çizgi roman gölgesi; başlıklarda Tiny5, gövdede Jersey 10; Takım renkleri #d7263d, #1b65d4, #1e9e4a. Maç ekranında solda Skor Tablosu, sağda yukarı tırmanan dikey kulvarlar.
  - **Ses:** Kullanıcı sesleri güzel buldu, ama "ofis oyunu" bağlamı için fazla buldu: bu kadar çok ses sıkar ve sesi kapattırır. Ses kararı yeniden açıldı (bkz. spec).
  - **Ses kararı (2026-12-08):** Yalnızca dört an: sıran geldi, Tur Açılışı geri sayımı ve BAŞLA, Tur Sonu, Maç sonu. Yumuşak üçgen dalga, düşük seviye, kısa melodiler, varsayılan açık. Sıran gelince sekme başlığı yanıp söner. Ayrıntılar spec'te.
- 2026-12-08: Prototipin kendisi ana dala girmedi. Bütün seçenekleriyle birlikte `prototip/arayuz-gorsel-dil` dalında duruyor (`prototip-retro.html`, açmak için o dala geçip `npm run dev` → `/prototip-retro.html`).
