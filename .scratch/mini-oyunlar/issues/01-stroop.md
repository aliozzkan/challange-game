# Stroop Mini Oyunu

Status: needs-triage

Ekranda bir renk adı, başka bir renkle yazılır. Üstteki talimata göre Oyuncu ya YAZIYI (kelimenin anlamını) ya da RENGİ (boyandığı rengi) seçer. Renkler: kırmızı, mavi, yeşil, sarı. Cevap tıklayarak ya da 1–4 tuşlarıyla verilir.

## Prototipten çıkan karar

Soru: Stroop bir Etap için doğru uzunlukta ve keyifli mi?

Cevap: Evet, şu ayarlarla tam kıvamında:

- 6 doğru cevapla biter.
- Yanlış cevap başarısızlık değildir: butonlar 1 saniye kilitlenir.
- Hatasız bir oyun yaklaşık 19 saniye sürüyor; bu, Stroop'un hedef süresi için ilk veri.
- Art arda aynı soru gelmemeli; yoksa Oyuncu cevabının sayılmadığını sanıyor.

Prototip kodu: `prototype/stroop-mini-oyun` dalı, `src/game/prototype/stroop/`.

## Comments

- Hızlı Yazma prototipinde bulundu: Stroop prototipi 1–4 tuşlarını Phaser'ın klavye sistemiyle dinliyor. Gerçek uygulamada klavye doğrudan tarayıcıdan dinlenmeli (bkz. 02-hizli-yazma.md).
