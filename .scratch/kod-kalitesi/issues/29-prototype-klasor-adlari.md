# prototype/ klasörü ve PROTOTİP adlandırması

Status: needs-triage
Blocked by: 21, 23, 25, 26, 27

Bütün dosyalara dokunduğu için en son yapılır.

## Neden

- Bütün kod `src/game/prototype/` altında, ama her şey Maçlarda oynanıyor (`games.ts:57` `MATCH_GAMES = GAMES`).
  Klasör adı yanıltıcı.
- Yanlış yorumlar: yedi arcade dosyasının başlığındaki "oyun seçilirse … ayrı bir Rules dosyasına ayrılır" ve
  `MiniGame.ts:5-6`'daki "24 oyunu … eleyeceğimiz" artık doğru değil.
- CODING_STANDARDS `// PROTOTİP: …` başlığını resmîleştiriyor (Yorumlar 11).
- Sınıf adları `ShooterPrototype`, `StroopPrototype`…

## Yapılacaklar

- `src/game/{online,minigames}` gibi bir yapıya taşıma (yalnızca taşıma, ayrı commit).
- Sınıf adlarından `Prototype` kalkar. **Sahne anahtarları değişmez:** `match.games` ile eşler arasında gidiyor ve
  D1'de `legs.mini_game`, `minigame_votes` olarak saklanıyor (ADR 0002). Anahtar sınıf adından ayrı bir sabit olur.
- Dosya başlıkları güncellenir; CODING_STANDARDS Yorumlar 11 "dosya başlığı" olarak yeniden yazılır.

## Kural

CODING_STANDARDS: İsimler 1, Yorumlar (yanlış yorum).

## Doğrulama

`tsc`, testler, build; tarayıcıda bir Maç; Recorder testlerindeki Mini Oyun anahtarları değişmedi.

Boyut: M
