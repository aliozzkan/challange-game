# Oda ve Lobi

Status: needs-triage

Online katmanın ilk adımı: bir Oyuncu adını yazıp Oda kurar ve link alır, diğerleri linkle girer, herkes Lobide aynı Oyuncu listesini görür. Takım, Maç ve Mini Oyun bu adımda yok.

## Prototipten çıkan kararlar

Soru: Sunucu kurmadan, tarayıcılar birbirine doğrudan bağlanarak Oda ve Lobi çalışır mı?

Cevap: Evet. İki sekmeyle denendi: Oda kurma, linkle katılma, Oyuncunun ayrılması, Oda Sahibi ayrılınca Odanın kapanması ve olmayan Odaya girme durumu çalışıyor.

- Bağlantı için PeerJS kütüphanesi ve onun ücretsiz ortak tanıştırıcı sunucusu kullanılıyor. Yayında kendi sunucumuza geçmek gerekir: ortak sunucunun süreklilik garantisi yok.
- Odaya yalnızca linkle giriliyor (`?oda=kod`). Herkese açık Oda listesi kendi sunucumuzu gerektirdiği için sonraya bırakıldı.
- Odanın durumunu yalnızca Oda Sahibinin cihazı tutar ve her değişiklikte bütün Oyunculara yollar; diğer Oyuncular geleni gösterir.
- Oda ve Maç mantığı Phaser'ın dışında durmalı. Tarayıcı arka plandaki sekmede Phaser'ın döngüsünü durduruyor; mantık Phaser'da olursa Oda Sahibi sekme değiştirdiğinde Maç herkes için takılır. Ağ mesajları arka planda da işleniyor.

Prototip kodu: `prototype/oda-ve-lobi` dalı, `src/game/prototype/online/`.

## Açık

- İki ayrı bilgisayar ve farklı ağlar arasında denenmedi.
- 12 kişilik dolu Oda ve 13. Oyuncunun reddedilmesi denenmedi.
- PeerJS varsayılan olarak ücretsiz bir aktarma (TURN) sunucusu kullanıyor; yayında buna güvenilemez.
- Oda şifresi, Oda adı ve herkese açık Oda listesi yok.
- Bağlantısı sessizce kopan Oyuncunun ne kadar sürede listeden düştüğü ölçülmedi.

## Comments
