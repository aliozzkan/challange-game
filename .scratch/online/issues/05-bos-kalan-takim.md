# Bütün Oyuncuları Kopan Takım

Status: resolved

Bir Takımın bütün Oyuncuları kopunca ne olacağı tanımlı değil. Kodda `MatchState.playerLeft` yedek bulamayınca Etabın sahibini değiştirmiyor: yarış kopan Oyuncuda takılı kalıyor, Takım Turu hiçbir zaman bitirmiyor. (`02-takimlar-ve-mac.md` içindeki açık maddelerden taşındı.)

## Karar gerektiren

Seçenekler:

- Takım o Maçtan elenir, kalan Takımlar devam eder. Kalan tek Takım ise Maç biter mi?
- Takım Maçı kaybetmiş sayılır ve Maç biter.
- Takım beklenir, ama bir süre sınırıyla.

Karar verilince glossary'ye (Takım, Devir) ve `MatchState.ts` testine yansıtılır.

## Comments

- 2026-12-08 — Bot denemesiyle (bkz. `07-cok-oyunculu-deneme.md`) doğrulandı ve iki ek bulgu çıktı:
  - **Maç kilitleniyor.** Bütün Takımlar boşalınca (3 Takım × 2 Oyuncu, kopma ihtimali 0,4) Maç Tur 3'te, Kırmızı 2 Sayıdayken, bir daha ilerlemedi. Yarış şeridinde her Takımın Oyuncusu "(ayrıldı)" göründü. Bir Takımda bağlı Oyuncu kalmayınca o Takım Turu bir daha bitiremiyor; en az bir başka Takımda Oyuncu varsa Maç onlarla devam ediyor, hepsi boşalırsa duruyor.
  - **Oda Sahibinin çıkış yolu yok.** "LOBİYE DÖN" yalnızca `matchOver` aşamasında çıkıyor (`Match.ts`), kilitlenmiş bir Maçı bitirmek için tek yol ESC ile Odayı kapatmak. Oda Sahibine "Maçı bitir" düğmesi gerekiyor, bu kararın parçası.
  - Kopup dönen Oyuncu yeni kimlikle İzleyici olarak giriyor ve Takımına geri dönemiyor; Takıma yalnızca Lobide atanabiliyor. Karar verilirken "Takıma Maç sırasında geri dönüş" de düşünülmeli.

- 2026-12-08 — Karar: **Takım elenir.** Uygulandı (`MatchState.ts`, `Match.ts`, `RaceStrip.ts`; sözlükte Takım maddesi):
  - Bağlı hiçbir Oyuncusu kalmayan Takım elenir (`TeamRace.out`). Elenen Takım sonraki Turlarda yarışmaz, Sayısı tabloda kalır, geri dönmez; kulvarı soluk ve "(elendi)" yazılı çizilir.
  - Elenmeyen tek Takım kalırsa Maçı o kazanır; ekranda "Diğer Takımlar ayrıldığı için Maçı X Takımı kazandı!" yazar. Hiç Takım kalmazsa Maç kazananı olmadan biter ("bütün Takımlar Odadan ayrıldı"). Ben bu iki alt kuralı varsayılan olarak seçtim; karar farklıysa söyleyin.
  - Böylece Maç artık kilitlenmiyor ve Oda Sahibi her durumda "LOBİYE DÖN" düğmesine ulaşıyor; ayrı bir "Maçı bitir" düğmesi gerekmedi.
  - Doğrulama: `MatchState` için 9 senaryo geçici bir betikle denendi (devralma, tek Takım kalması, Tur arasındaki boşalma, elenenin geri dönmemesi, biten Maçın bozulmaması vb.); 3 Takım × 1 bot, %100 kopmayla gerçek akışta da denendi (Mavi ve Yeşil elendi, Kırmızı kazandı).
  - Yapılmadı: kopan Oyuncunun Maç sırasında kendi Takımına geri dönmesi (yukarıdaki üçüncü bulgu). Ayrı bir karar; gerekirse yeni issue olarak açılır. Repoda test altyapısı yok, senaryolar kalıcı teste dönüştürülmedi.
