> Taşındı: SMY-14 (Multica)

# Boruları Çevir

Status: ready-for-human
Blocked by: 09

Fare için Kılavuzun üçüncü denemesi ve Kılığı olmayan ilk ayrıntılı Mini Oyun (`../spec.md`; Avatar tepkisi
`07-kiligi-olmayan-mini-oyunlarda-avatar.md`).

## Kılavuz

Öneri: fare tıklama simgesi, amaç "Boruları bağla".

Yapıldı (06): fare tıklama, "Boruları bağla".

## Kalan

Tamamlanacak boru ağı sayısı (bugün 2). Ağ başına tek sayı Kalanı yavaş düşürür; ayrıntıda ne sayılacağı burada
kararlaştırılır.

**Kalan, yolda yerine oturmamış parça sayısı.** İki bulmacanın toplamı alınıyor (`PipesPuzzle.misplaced`).

- Başlangıç değeri Etaba göre 7–10 arası; bir Etapta bütün Takımlar için aynı.
  - Düz bir yol parçası başlangıçta zaten doğru yönde olabildiği için 10'dan düşük başlayabiliyor.
- Yerine oturan bir parçayı yerinden çevirmek Kalanı bir artırıyor, yanlış olarak sayılıyor (`slip()`: Avatar
  sarsılır). Yarış şeridi de o kadar geri gidiyor.
- Dolgu parçaları Kalanı değiştirmiyor.
- Bu yüzden `Pipes` artık `RoundGame` değil: iki bulmaca baştan, aynı tur tohumlarıyla (`roundPart`) kuruluyor.
- GLOSSARY'deki Kalan tanımına "geri alınabilen işte artabilir" eklendi.

## Süre

Oyuncunun süresi ölçülecek; hedef ~25 sn.

Henüz ölçülmedi; kullanıcı kararıyla sabitlere dokunulmadı.

## Kılık

Kılık yok: Oyuncu bir şekil yönetmiyor. Avatar Kalanın yanında durur (07).



## Tasarım fikirleri

## Dokunmatik notu

## Doğrulama

- `npm test` 302/302 geçti, typecheck ve ESLint hatasız.
- Kılık sayfaları üretilip gözle kontrol edildi.
- Oynanış denemeleri ve süre ölçümü kullanıcıda.
