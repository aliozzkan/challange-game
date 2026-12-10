# Kılığı olmayan Mini Oyunlarda Avatar

Status: ready-for-agent
Blocked by: 06

Oyuncunun bir şekil yönetmediği Mini Oyunlarda (Stroop, Hızlı Yazma, kelime ve sayı oyunları) Kılık yok
(`../spec.md`, ADR 0004). Bu oyunlarda da Oyuncu kendi Avatarını görmeli.

## Yapılacaklar

- Avatar, Kalanın yanında olduğu gibi durur. Doğru cevapta kısa bir sevinç, yanlışta kısa bir üzülme tepkisi verir
  (ör. zıplama, sarsılma; yeni çizim gerektirmez).
- İskelette bir kez yazılır; Mini Oyun yalnızca Kılığı olup olmadığını söyler. Kılığı olan Mini Oyunlarda Kalanın
  yanında Avatar durmaz.
- Menüden tek başına açılan Mini Oyunda cihazda seçili Avatar kullanılır.

## Doğrulama

- Tarayıcıda Stroop ve Hızlı Yazma, bir Maç içinde: Oyuncunun Avatarı görünüyor, doğru ve yanlışta tepki veriyor;
  Canlı Yayında izleyen Takım arkadaşı da görüyor.

Boyut: S
