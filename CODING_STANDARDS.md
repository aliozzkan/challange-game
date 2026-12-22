# Kod Kalitesi Standartları

Yeni yazılan ve değiştirilen her kod bu kurallara uyar; review'lar da bu kurallara göre yapılır. Kurallar Clean Code
ilkelerinin bu projeye (TypeScript, Phaser, PeerJS, Cloudflare Worker) uyarlanmış hâlidir. Her kuralın İngilizce
adı parantez içindedir.

## Nasıl uygulanır

- **İzci kuralı (Boy scout rule):** Kurallar yeni ve değişen kodda geçerlidir. Dokunduğun kodu bulduğundan biraz daha
  temiz bırak; ama değişikliğinle ilgisiz kodda toplu düzenleme yapma. Toplu düzenlemeler Multica'da
  (ChallangeRace projesi) açılan kendi issue'larıyla yapılır. `.scratch/kod-kalitesi/` tamamlanmış planın arşivi
  olarak kalır.
- **Kesin ihlal ve takdir:** Review'da aşağıda **[kesin]** işaretli kurallar ihlal olarak bildirilir. Diğerleri
  takdire bağlıdır; "olası ihlal" olarak, gerekçesiyle bildirilir.
- **Domain dili:** Kodda ve yorumlarda `GLOSSARY.md` terimleri kullanılır. Mimari kararlar `docs/adr/` altındadır;
  bir kural bir ADR ile çelişirse ADR geçerlidir.

## Genel kurallar

1. **Standart konvansiyonlara uy (Follow standard conventions).** TypeScript'in yaygın stili ve bu koddaki mevcut
   stil esastır: 4 boşluk girinti, tek tırnak, `camelCase` değişken ve fonksiyon, `PascalCase` tip ve sınıf,
   `UPPER_SNAKE_CASE` sabit. Kod tanımlayıcıları İngilizce, yorumlar Türkçedir. Biçimi Prettier belirler
   (`.prettierrc.json`): `npm run format` uygular, `npm run lint` denetler. ESLint (`eslint.config.mjs`) bazı
   **[kesin]** kuralları da denetler.
2. **Basit tut (Keep it simple stupid).** Daha basit olan her zaman daha iyidir. Bugün ihtiyaç olmayan esneklik,
   soyutlama ve ayar ekleme.
3. **İzci kuralı (Boy scout rule).** Kamp alanını bulduğundan temiz bırak (yukarıya bakın).
4. **Kök nedeni bul (Always find root cause).** Belirtiyi değil nedeni düzelt. Bir hata `try/catch`, gecikme ya da
   özel durum `if`'iyle örtülmez; neden oluştuğu bulunur.

## Tasarım kuralları

1. **Ayarlanabilir veriyi üst seviyede tut (Keep configurable data at high levels).** Süreler, limitler ve
   eşikler dosyanın başında adlandırılmış sabit olarak durur, iş mantığının içine gömülmez.
   Örnek: `feedLink.ts`'deki `LINGER_MS`, `FeedBroadcaster.ts`'deki `MAX_BITRATE`.
2. **Tekrarlanan tip ayrımında çok biçimlilik kullan (Prefer polymorphism to if/else or switch/case).** Aynı
   "hangi tür?" ayrımı birden çok yerde tekrarlanıyorsa davranış o türlerin kendisine taşınır. TypeScript'te bir
   birleşik tip (discriminated union) üzerinde, tek yerde ve eksiksiz yapılan `switch` kabul edilir.
3. **Ağ ve asenkron kodu saf mantıktan ayır (Separate multi-threading code).** Tarayıcıda iş parçacığı yok;
   bu kuralın karşılığı ağ, zamanlayıcı ve `async` kodun saf durum mantığından ayrı tutulmasıdır. Durum modülleri
   (`MatchState`, `RoomState`, `Recorder`) ağ ve ekran kodu içermez, test edilebilir kalır (ADR 0001).
4. **Aşırı ayarlanabilirlikten kaçın (Prevent over-configurability).** Tek bir değeri olan şey için parametre ya da
   seçenek açma.
5. **Bağımlılıkları dışarıdan ver (Use dependency injection).** Bir sınıf ihtiyaç duyduğu servisleri kendi
   oluşturmaz, yapıcısından alır. Örnek: `Recorder`, cihaz kimliğini ve sürümü `RecorderContext` ile alır.
6. **Demeter yasası (Follow Law of Demeter).** Bir sınıf yalnızca doğrudan bağımlılıklarını tanır;
   `a.b().c().d()` zincirleriyle başkasının iç yapısına uzanmaz.

## Anlaşılırlık

1. **Tutarlı ol (Be consistent).** Bir şeyi bir yolla yaptıysan, benzer her şeyi aynı yolla yap.
2. **Açıklayıcı değişkenler kullan (Use explanatory variables).** Karmaşık bir ifadenin ara sonuçlarına ad ver.
3. **Sınır koşullarını tek yerde topla (Encapsulate boundary conditions).** `+ 1`, `- 1`, `>=` / `>` gibi sınır
   hesapları kodun içine dağılmaz; adlandırılmış bir değişkende ya da fonksiyonda toplanır.
4. **İlkel tip yerine değer nesnesi (Prefer dedicated value objects to primitive type).** Anlamı olan değerler için
   tip takma adı ya da küçük tip kullan. `Record<number, number> // Takım id'si → Sayı` yerine
   `Record<TeamId, Score>`.
5. **Mantıksal bağımlılıktan kaçın (Avoid logical dependency).** Bir metot, aynı sınıfta başka bir metodun önceden
   çağrılmış olmasına sessizce güvenmez. Sıra önemliyse bu, tiple ya da tek bir metotla ifade edilir.
6. **Olumsuz koşullardan kaçın (Avoid negative conditionals).** `if (!isNotReady)` yerine `if (isReady)`.

## İsimler

1. **Açıklayıcı ve tek anlamlı isimler seç (Choose descriptive and unambiguous names).** `rnd` değil
   `randomBelow`, `dirty` değil `needsRedraw`.
2. **Anlamlı ayrım yap (Make meaningful distinction).** `data` / `info`, `a1` / `a2` gibi ayrımı anlatmayan isimler
   kullanma.
3. **Okunabilir isimler kullan (Use pronounceable names).**
4. **Aranabilir isimler kullan (Use searchable names).** Tek harfli isimler yalnızca birkaç satırlık kapsamlarda
   (döngü sayacı, kısa lambda) kullanılır.
5. **[kesin] Sihirli sayılar yerine adlandırılmış sabit (Replace magic numbers with named constants).** Anlamı
   olan her sayı bir sabittir. `Math.min(11, n)` değil `Math.min(MAX_PLAYERS - 1, n)`. Kendini anlatan değerler
   (`0`, `1`, `/ 2` ile ortalama) bu kuralın dışındadır.
6. **Kodlama ekleme (Avoid encodings).** İsimlere tip ya da önek ekleme: `strName`, `IRoom`, `m_count` yok.

## Fonksiyonlar

1. **Küçük (Small).**
2. **Tek bir iş yapar (Do one thing).**
3. **Açıklayıcı isimler (Use descriptive names).** İsim, fonksiyonun ne yaptığını yorum gerektirmeden söyler.
4. **Az argüman (Prefer fewer arguments).** Üçten fazla argüman bir nesneye toplanır.
5. **Adının söylemediği yan etki yok (Have no side effects).** Phaser sahneleri doğası gereği yan etkilidir; kural,
   bir fonksiyonun adının söylemediği bir şeyi değiştirmemesidir. `getScore()` skoru sıfırlamaz.
6. **[kesin] Bayrak argüman kullanma (Don't use flag arguments).** `draw(true)` yerine `drawPersonal()` ve
   `drawShared()`.

## Yorumlar

Varsayılan eğilim yorumu kaldırmaktır. Bir yorumun yerinde kalıp kalmayacağı tek bir soruyla belirlenir:
**Yorum silinirse okuyan bir bilgi kaybeder mi?** Kaybetmiyorsa yorum silinir.

1. **Önce kodla anlat (Always try to explain yourself in code).** Bir yorum, söylediği şey koda taşındıktan sonra
   silinir: iyi bir isim, adlandırılmış sabit, tip takma adı ya da çıkarılmış fonksiyon. Gerekirse kod yeniden
   yapılandırılır. `// Duvarlar.` ile başlayan bir blok yerine `bounceOffWalls()`.
2. **[kesin] Tekrar etme (Don't be redundant).** Satırı ya da adı tekrar eden yorum yazılmaz.
   `// Oda kuruldu.` / `opened(...)` gibi.
3. **[kesin] Gürültü ekleme (Don't add obvious noise).** Dili ya da kütüphaneyi anlatan ders yorumları
   (`async/await nedir`, `scene.start ne yapar`) yazılmaz.
4. **[kesin] Kapanış parantezi yorumu yok (Don't use closing brace comments).** `} // if` yazılmaz.
5. **[kesin] Kodu yoruma alma (Don't comment out code).** Gereksiz kod silinir; geçmişi git tutar.
6. **Niyeti anlat (Use as explanation of intent).** Kodun neden böyle olduğunu, hangi kısıt ya da ölçümle
   seçildiğini anlatan yorumlar kalır. Örnek: `main.ts`'deki 60 kare sınırı ve ölçülen GPU kullanımı.
7. **Önce kodu düzelt, olmuyorsa açıkla (Use as clarification of code).** Açıklama gereken kod önce düzeltilir.
   Yorum, yalnızca kod daha açık yazılamıyorsa kalır: bir formülün kaynağı, bir sabitin birimi gibi.
8. **Sonuçlara karşı uyar (Use as warning of consequences).** Değiştirilirse bir şeyi bozacak kodun yorumu kalır.
   Örnek: `Lobby.ts`'de ekranın tıklama olayı içinde değil bir sonraki karede yenilenmesi.
9. **Alan kurallarını yaz.** Koddan okunamayan oyun kuralları ve bunların gerekçesi yorumda kalır. Örnek:
   `MatchState.ts`'de Etap Kralının hangi Etaplardan seçildiği.
10. **Dışa açık API'nin sözleşmesi `/** */` ile yazılır.** Editör üzerine gelince yalnızca `/** */` yorumlarını
    gösterir. Sözleşme; parametrelerin anlamını, birimini, sınır durumlarını ve yan etkileri anlatır. Yalnızca adı
    tekrar eden API yorumu yazılmaz.
11. **Dosya başlığı kalabilir.** Dosyanın başındaki kısa yorum bloğu modülün rolünü ve katmanını anlatır: ne
    olduğunu (GLOSSARY terimleriyle) ve saf mantık mı (Phaser, ağ ve ekran yok), sahne ya da görünüm mü, ağ mı
    olduğunu; gerekiyorsa ilgili ADR'yi ya da kuralların durduğu modülü gösterir. Başlık da bir yorumdur: modül
    değişince güncellenir, artık doğru olmayan cümlesi silinir. Bölüm ayırıcıları (`// ---- … ----`) da kalabilir;
    ama bir dosya bölüm ayırıcısına ihtiyaç duyuyorsa bölünmesi düşünülmelidir.

## Kaynak kod yapısı

1. **Kavramları dikeyde ayır (Separate concepts vertically).** Farklı kavramlar boş satırla ayrılır.
2. **İlgili kod dikeyde sık durur (Related code should appear vertically dense).**
3. **Değişkeni kullanıldığı yerin yakınında tanımla (Declare variables close to their usage).**
4. **Birbirini çağıran fonksiyonlar yakın durur (Dependent functions should be close).**
5. **Benzer fonksiyonlar yakın durur (Similar functions should be close).**
6. **Yukarıdan aşağı sırala (Place functions in the downward direction).** Çağıran yukarıda, çağrılan aşağıda.
7. **Satırları kısa tut (Keep lines short).** En çok 120 karakter. Prettier kodu bu sınırda sarar; yorumları ve
   dizeleri sarmaz, onlar elle kısa tutulur.
8. **Yatay hizalama yapma (Don't use horizontal alignment).** Satır sonu yorumlarını ve atamaları boşluklarla
   hizalama; tek boşluk yeter. Prettier hizalama boşluklarını kaldırır.
9. **Boşlukla ilişkilendir (Use white space to associate related things).**
10. **Girintiyi bozma (Don't break indentation).** Kısa da olsa `if` gövdesi tek satıra sıkıştırılmaz.

## Nesneler ve veri yapıları

1. **İç yapıyı gizle (Hide internal structure).**
2. **Ya nesne ya veri yapısı (Prefer data structures or objects).** Bir tip ya davranışı olan bir nesnedir
   (`RoomState`) ya da yalnızca veri taşıyan bir yapıdır (`RoomSnapshot`, `LegRecord`).
3. **Melez yapılardan kaçın (Avoid hybrids structures).** Hem açık alanları olan hem iş mantığı taşıyan tipler yok.
4. **Küçük (Should be small).**
5. **Tek bir iş yapar (Do one thing).**
6. **Az sayıda alan (Small number of instance variables).**
7. **Taban sınıf türevlerini bilmez (Base class should know nothing about their derivatives).**
8. **Davranış seçen kod geçirme, ayrı fonksiyon yaz (Better to have many functions than to pass some code into a
   function to select a behavior).**
9. **Durum tutan davranış sınıfta, saf mantık modül fonksiyonunda (Prefer non-static methods to static methods).**
   Durumu olmayan saf hesaplar modül seviyesinde dışa açık fonksiyon olarak yazılabilir (`legResult` gibi);
   `static` metotlarla dolu sınıflar yazılmaz.

## Testler

1. **Her test tek bir davranışı doğrular (One assert per test).** Aynı davranışın birden çok yönünü doğrulayan
   birkaç assert kabul edilir; birbirinden bağımsız davranışlar ayrı testlere bölünür.
2. **Okunabilir (Readable).** Test adı, doğrulanan kuralı domain diliyle söyler.
3. **Hızlı (Fast).**
4. **Bağımsız (Independent).** Bir test başka bir testin bıraktığı duruma güvenmez.
5. **Tekrarlanabilir (Repeatable).** Rastgelelik ve zaman, testte sabitlenir ya da dışarıdan verilir.

## Kod kokuları

Review'da şu kokular "olası ihlal" olarak bildirilir:

1. **Katılık (Rigidity).** Küçük bir değişiklik birçok yerde art arda değişiklik gerektiriyor.
2. **Kırılganlık (Fragility).** Tek bir değişiklik ilgisiz yerleri bozuyor.
3. **Taşınamazlık (Immobility).** Kodun bir parçası başka yerde, riski ve maliyeti yüksek olmadan kullanılamıyor.
4. **Gereksiz karmaşıklık (Needless Complexity).**
5. **Gereksiz tekrar (Needless Repetition).**
6. **Anlaşılmazlık (Opacity).** Kod zor anlaşılıyor.
