# Görsel Dil ve Ses Temeli

Status: ready-for-agent
Blocked by: 01

Issue 01'de seçilen görsel dil Phaser'a aktarılır ve diğer bütün issue'ların kullanacağı ortak parçalar hazırlanır. Kararlar `../spec.md` içinde.

## Yapılacaklar

- Piksel fontun yüklenmesi ve kenarların keskin çizilmesi için gereken Phaser ayarı.
- Tek bir yerde tanımlanan palet: Takım renkleri (`TEAM_COLORS`) dahil.
- Ortak arayüz parçaları: piksel kutu çerçeve, düğme, başlık. Ekranlar bunları kullanır.
- Ses motoru: Web Audio ile kodla üretilen, yumuşak üçgen dalga, düşük seviye; her melodi en fazla yaklaşık 0,6 sn. Yalnızca şu sesler var: sıran geldi, geri sayım bip'i, BAŞLA, Tur kazanma, Tur kaybetme, zafer, mağlubiyet. Tıklama, Devir, Tepki ya da Etap Sonucu sesi **yok** (spec: ofis oyunu, az ses).
- Ses aç/kapa düğmesi her ekranın köşesinde durur. Ses varsayılan olarak açık, tercih cihazda hatırlanır.
- Giriş ve Lobi ekranları yeni dile geçirilir. Düzenleri aynı kalır, Avatar issue 03'te gelir.
- `MiniGame.ts` ortak iskeleti yeni dile geçirilir: hazır ekranı, geri sayım (sessiz), süre, ilerleme ve bitiş. Mini Oyunlar sessizdir. Her Mini Oyunun kendi çizimlerine dokunulmaz.
- Geri Bildirim penceresi (HTML) mümkün olduğunca aynı fontu ve paleti kullanır.

## Kabul

- Giriş, Lobi ve bir Mini Oyunun hazır ekranı ile geri sayımı yeni dilde görünüyor ve Türkçe karakterler doğru çiziliyor.
- Ses düğmesi çalışıyor ve sayfa yenilense de tercih korunuyor.

## Comments
