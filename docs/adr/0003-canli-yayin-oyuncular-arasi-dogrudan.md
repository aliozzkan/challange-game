---
status: accepted
---

# Canlı Yayın, Oda Sahibine uğramadan Oyuncudan Oyuncuya doğrudan gider

ADR 0001'e göre her Oyuncu yalnızca Oda Sahibine bağlanır. Canlı Yayında ise bu kurala bir istisna yapıldı: Etabı oynayan Oyuncu, Mini Oyun ekranının görüntüsünü onu izleyecek Takım arkadaşlarına ve İzleyicilere kendisi doğrudan gönderir. Yayın, Oda Sahibi üzerinden aktarılmaz. Bunun sebebi, aynı anda en fazla 4 yayının olabilmesi: bunları tek bir cihazın alıp Odadaki herkese dağıtması, o cihazın internetini ve işlemcisini, dolayısıyla Maçı yöneten ve belki o sırada kendisi de oynayan Oda Sahibinin oyununu zorlardı.

## Considered Options

- **Oda Sahibi üzerinden aktarma:** Bağlantı yapısı değişmez ve her Oyuncu zaten Oda Sahibine ulaşabildiği için yayın her ağda çalışır. Reddedildi: Yayınların bütün yükü Maçı yöneten cihaza biner.

## Consequences

- Oyuncular arasında yeni bağlantılar kurulur. Bazı ağlarda (sıkı NAT veya kurumsal güvenlik duvarı) bu bağlantı kurulamaz. Bu durumda yayın alanı, oynayanın Avatarını, Mini Oyunun adını ve ilerleme çubuğunu gösterir; hata mesajı çıkmaz.
- Yayının yükünü, oynayan Oyuncunun cihazı ve interneti taşır. Bu yüzden oynayanın oyununun akıcılığı yayının kalitesinden önce gelir.
