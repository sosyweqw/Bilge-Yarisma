# KiraBilge
### Yapay Zekâ Destekli Hukuk ve Hak Arama Asistanı

**Hukuki bilgiye erişimi kolaylaştıran, mevzuatı anlaşılır hâle getiren ve vatandaşların haklarını öğrenmesine yardımcı olan Türkçe yapay zekâ platformu.**

<p align="center">
  <strong>Hukuk herkes için anlaşılır olmalı.</strong>
</p>

---

## 1. Proje Hakkında

KiraBilge, Türkiye'de yaşayan bireylerin hukuki konularda bilgiye erişimini kolaylaştırmak amacıyla geliştirilen yapay zekâ destekli bir hukuk asistanı projesidir.

Proje; özellikle kira hukuku, konut ve kiracı-ev sahibi ilişkileri, tüketici hakları ve günlük yaşamda karşılaşılan hukuki sorunlara odaklanmaktadır.

Türkiye'de yürürlükte bulunan kanunlar, yönetmelikler ve diğer hukuki düzenlemeler çoğu zaman teknik bir dille hazırlanmakta, bu durum vatandaşların kendi haklarını anlamasını ve doğru bilgiye ulaşmasını zorlaştırmaktadır.

Bir kiracının kira artış oranını öğrenmek istemesi, bir ev sahibinin tahliye sürecini anlamaya çalışması veya bir tüketicinin satın aldığı ürünle ilgili haklarını araştırması, çoğu zaman farklı kaynakların incelenmesini gerektirmektedir.

KiraBilge, bu süreci yapay zekâ teknolojilerinden yararlanarak daha erişilebilir hâle getirmeyi hedeflemektedir.

Sistem, kullanıcıların günlük Türkçe ile soru sorabilmesini, sorularının ilgili hukuki kaynaklarla değerlendirilmesini ve karmaşık hukuki ifadelerin sadeleştirilerek açıklanmasını amaçlamaktadır.

KiraBilge'nin temel yaklaşımı yalnızca cevap üretmek değildir. Asıl hedef, **üretilen cevabın hangi hukuki bilgiye dayandığının anlaşılabildiği, kontrol edilebilir ve geliştirilebilir bir sistem oluşturmaktır.**

## 2. Çözülmek İstenen Problem

Hukuki bilgiye erişim konusunda karşılaşılan temel sorunlar şunlardır:

### 2.1. Karmaşık Hukuk Dili

Kanunlar ve yönetmelikler çoğunlukla hukuk terminolojisi kullanılarak hazırlanır. Hukuk eğitimi almamış bireyler bu metinleri anlamakta zorlanabilir.

### 2.2. Bilgi Kirliliği

İnternet üzerinde hukuki konular hakkında çok sayıda farklı ve zaman zaman birbiriyle çelişen açıklama bulunmaktadır. Kullanıcılar hangi bilginin güncel ve güvenilir olduğunu ayırt etmekte zorlanabilir.

### 2.3. Mevzuata Erişim Güçlüğü

Bir hukuki sorunun cevabını bulabilmek için bazen birden fazla kanun maddesinin, yönetmeliğin veya ilgili düzenlemenin birlikte incelenmesi gerekir.

### 2.4. Güncel Bilgi İhtiyacı

Hukuki düzenlemeler değişebilir. Eski tarihli içeriklere dayanan sistemler, yürürlükte olmayan hükümleri güncelmiş gibi aktarabilir.

### 2.5. Hukuki Danışmanlığa Erişim

Her birey her hukuki sorusu için profesyonel destek alamayabilir. Özellikle basit bilgi ihtiyaçlarında vatandaşların güvenilir başlangıç bilgisine ulaşabilmesi önemlidir.

KiraBilge, bu sorunların tamamını tek başına çözme iddiasında değildir. Ancak güvenilir kaynaklara dayalı bilgi sunarak hukuki farkındalığı artırmayı hedeflemektedir.

---

## 3. Projenin Amacı ve Vizyonu

KiraBilge'nin ana amacı, yapay zekâ teknolojisini kullanarak hukuki bilgiye erişimi daha kolay, anlaşılır ve sistematik hâle getirmektir.

Projenin temel hedefleri:

- Hukuki bilgileri sade Türkçe ile açıklamak.
- Kullanıcıların günlük hayatta karşılaştığı hukuki sorunları anlamalarına yardımcı olmak.
- Yanıtları mümkün olduğunca resmî ve güvenilir kaynaklarla desteklemek.
- İlgili mevzuat maddelerine ulaşmayı kolaylaştırmak.
- Hukuki bilgi kirliliğini azaltmaya katkıda bulunmak.
- Türkçe dilinde uzmanlaşmış bir yapay zekâ deneyimi geliştirmek.
- Farklı hukuk alanlarına genişletilebilecek modüler bir altyapı oluşturmak.

Uzun vadeli vizyonumuz, KiraBilge'yi yalnızca kira hukukuna odaklanan bir uygulama olmaktan çıkararak Türkiye'deki farklı hukuki alanlarda kullanılabilecek kapsamlı bir dijital hukuk bilgi platformuna dönüştürmektir.

---

## 4. KiraBilge Nasıl Çalışır?

KiraBilge'nin temel çalışma yaklaşımı, doğal dil işleme, bilgi erişimi ve büyük dil modeli teknolojilerinin birlikte kullanılmasına dayanmaktadır.

Sistemin hedeflenen işleyişi aşağıdaki aşamalardan oluşmaktadır.

### Aşama 1 – Kullanıcı Sorgusu

Kullanıcı, uygulama üzerinden günlük Türkçe ile hukuki sorusunu iletir.

Örnek:

"Ev sahibim sözleşmem devam ederken kirayı istediği kadar artırabilir mi?"

Sistem, kullanıcının sorusunu anlamaya ve hangi hukuki alanla ilişkili olduğunu belirlemeye çalışır.

### Aşama 2 – Sorgunun Analiz Edilmesi

Kullanıcının sorusu işlenerek ilgili hukuki kavramlar belirlenir.

Örneğin:

- Konut kirası
- Kira sözleşmesi
- Kira artışı
- Türk Borçlar Kanunu
- İlgili mevzuat hükümleri

Bu aşamada amaç, kullanıcının kullandığı günlük ifadeleri hukuki kavramlarla ilişkilendirmektir.

### Aşama 3 – İlgili Kaynakların Bulunması

RAG (Retrieval-Augmented Generation) yaklaşımı kullanılarak soruyla ilişkili mevzuat ve bilgi belgelerinin bulunması hedeflenmektedir.

Sistem, bilgi havuzunda ilgili metinleri arar ve yanıt üretiminde kullanılabilecek kaynakları belirler.

### Aşama 4 – Yapay Zekâ ile Yanıt Üretilmesi

Bulunan kaynaklar, yapay zekâ modeline bağlam olarak aktarılır.

Modelden, bu kaynakları dikkate alarak kullanıcının sorusunu anlaşılır bir dille cevaplaması beklenir.

### Aşama 5 – Kaynakların Sunulması

Üretilen yanıtın hangi mevzuat veya belgeye dayandığının kullanıcı tarafından incelenebilmesi hedeflenmektedir.

Kaynakların yalnızca isim olarak gösterilmesi değil, mümkün olduğunda ilgili maddeye ve resmî belgeye ulaşılabilmesi amaçlanmaktadır.

### Aşama 6 – Güvenilirlik Kontrolü

Sistem, yeterli kaynak bulunmayan veya hukuki açıdan belirsiz olan sorularda kesin hüküm vermek yerine belirsizliği belirtmelidir.

Özellikle somut olayın ayrıntılarına bağlı hukuki konularda profesyonel hukuki destek alınması gerektiği kullanıcıya açıklanmalıdır.

---

## 5. Yapay Zekâ Mimarisi

KiraBilge'nin en önemli teknik bileşeni yapay zekâ altyapısıdır.

Projenin amacı, genel amaçlı bir sohbet botundan farklı olarak belirli bir bilgi alanında daha kontrollü, kaynak odaklı ve Türkçe diline uygun yanıtlar üretebilen bir sistem geliştirmektir.

Bu amaçla aşağıdaki teknolojiler ve yöntemler değerlendirilmektedir.

### 5.1. Büyük Dil Modelleri (LLM)

Büyük dil modelleri, kullanıcıların doğal dilde ilettiği soruları anlamak ve anlamlı yanıtlar üretmek için kullanılmaktadır.

KiraBilge açısından model seçiminde önem verilen kriterler:

- Türkçe dil anlama başarısı.
- Hukuki terminolojiyi işleyebilme kapasitesi.
- Uzun belgelerle çalışabilme yeteneği.
- Kaynaklardan gelen bilgileri doğru kullanabilmesi.
- Donanım gereksinimleri.
- Yerel ortamda çalıştırılabilme imkânı.
- Yanıt üretme hızı ve maliyeti.

Modelin yalnızca genel bilgi üretmesi yeterli görülmemektedir. Hukuki belgelerle desteklenen yanıtlar oluşturabilmesi temel geliştirme hedeflerinden biridir.

### 5.2. RAG – Retrieval-Augmented Generation

RAG, KiraBilge'nin hedeflenen teknik mimarisinde önemli bir yere sahiptir.

RAG yaklaşımında yapay zekâ modeli, yalnızca önceden öğrendiği bilgilerle cevap vermek yerine kendisine sunulan harici bilgi kaynaklarından da yararlanır.

Bu yaklaşımın hukuk alanında önemli avantajları bulunmaktadır:

- Mevzuat belgelerinin sisteme eklenebilmesi.
- Yeni belgelerin model yeniden eğitilmeden bilgi havuzuna aktarılabilmesi.
- Soruyla ilişkili hukuki metinlerin bulunabilmesi.
- Yanıtların kaynaklarla desteklenebilmesi.
- Güncel mevzuatın daha kontrollü biçimde sisteme aktarılabilmesi.

### 5.3. Vektör Veritabanı

ChromaDB, proje altyapısında değerlendirilen teknolojilerden biridir.

Vektör veritabanları, metinlerin anlamsal temsillerini saklayarak benzer içeriklerin bulunmasını sağlar.

Örneğin kullanıcı "Ev sahibim beni evden çıkarabilir mi?" diye sorduğunda sistem, yalnızca aynı kelimeleri içeren belgeleri değil, tahliye ve kira sözleşmesinin sona ermesiyle ilişkili metinleri de bulmayı hedefleyebilir.

### 5.4. Embedding Modelleri

Embedding modelleri, metinleri sayısal vektörlere dönüştürerek anlamsal arama yapılmasını sağlar.

Türkçe hukuki belgeler için uygun embedding modelinin seçilmesi, sistemin doğru kaynakları bulabilmesi açısından önemlidir.

Bu nedenle farklı modellerin:

- Türkçe anlama başarısı,
- Hukuki terminoloji performansı,
- Arama doğruluğu,
- Bellek gereksinimi,
- İşlem süresi

bakımından karşılaştırılması planlanmaktadır.

### 5.5. Model Optimizasyonu

Modelin yerel ortamda çalıştırılması ve verimli kullanılabilmesi için farklı optimizasyon yöntemlerinin değerlendirilmesi hedeflenmektedir.

Bunlar arasında:

- Quantization (nicemleme),
- GPU hızlandırması,
- Bellek optimizasyonu,
- Model boyutu karşılaştırmaları,
- Bağlam uzunluğu optimizasyonu,
- Yanıt üretim performansı ölçümleri

yer almaktadır.

---

## 6. Hukuki Veri Kaynakları ve Bilgi Yönetimi

KiraBilge'nin güvenilirliği, kullanılan bilgi kaynaklarının niteliğine bağlıdır.

Bu nedenle veri kaynaklarının seçiminde resmîlik, güncellik, doğrulanabilirlik ve hukuki geçerlilik öncelikli kriterlerdir.

Değerlendirilen kaynak kategorileri:

| Kaynak | Kullanım amacı |
|---|---|
| Mevzuat Bilgi Sistemi | Kanun ve yönetmelikler |
| Resmî Gazete | Yayımlanan düzenlemeler |
| Yargıtay kararları | İçtihat ve hukuki değerlendirme |
| Tüketici mevzuatı | Tüketici hakları |
| Diğer resmî kurum yayınları | İlgili hukuki bilgiler |

### Veri İşleme Süreci

Hukuki belgelerin sisteme aktarılması sürecinde aşağıdaki işlemlerin uygulanması hedeflenmektedir:

1. Güvenilir kaynaktan belge temin edilmesi.
2. Belgenin metin içeriğinin çıkarılması.
3. Gereksiz biçimlendirme ve tekrarların temizlenmesi.
4. Belgenin anlamlı bölümlere ayrılması.
5. Belge adı, tarih, madde ve kaynak bilgilerinin korunması.
6. Embedding oluşturulması.
7. Vektör veritabanına aktarılması.
8. Arama ve doğruluk testlerinin gerçekleştirilmesi.

Bu süreçte belgelerin yürürlük durumu ve değişiklik tarihleri de mümkün olduğunca takip edilmelidir.

---

## 7. Kullanıcı Deneyimi ve Mobil Uygulama

KiraBilge, hukuki bilgiye erişimi kolaylaştırmak için mobil cihazlar üzerinden kullanılabilecek şekilde geliştirilmektedir.

Uygulamanın tasarımında karmaşık hukuk sistemlerinden farklı olarak sade, anlaşılır ve erişilebilir bir kullanıcı deneyimi hedeflenmektedir.

### Tasarım İlkeleri

- Gereksiz karmaşıklıktan uzak arayüz.
- Kolay erişilebilir sohbet alanı.
- Okunabilir metin yapısı.
- Hukuki kaynakların anlaşılır biçimde sunulması.
- Kullanıcının soru sormasını kolaylaştıran yapı.
- Mobil ekranlara uyumlu tasarım.

### Mobil Teknolojiler

Projenin mobil uygulama altyapısında kullanılan teknolojiler:

- React Native
- Expo
- JavaScript / TypeScript tabanlı geliştirme

Mobil uygulamanın temel görevi, kullanıcı ile yapay zekâ servisleri arasındaki iletişimi sağlamaktır.

---

## 8. Backend ve API Mimarisi

KiraBilge'nin mobil uygulaması ile yapay zekâ altyapısı arasında iletişim kurulabilmesi için backend sistemine ihtiyaç duyulmaktadır.

Python ve FastAPI, bu altyapıda değerlendirilen teknolojilerdir.

Backend katmanının hedeflenen sorumlulukları:

- Kullanıcı isteklerini almak.
- İstekleri yapay zekâ sistemine iletmek.
- İlgili belgelerin aranmasını sağlamak.
- Modelden yanıt almak.
- Kaynak bilgilerini düzenlemek.
- Hata yönetimini gerçekleştirmek.
- İstemciye uygun yanıt formatı sunmak.

Bu mimarinin modüler olması, gelecekte yeni modellerin veya hukuki alanların sisteme eklenmesini kolaylaştıracaktır.

---

## 9. Güvenlik, Gizlilik ve Etik İlkeler

Hukuki konular kullanıcıların kişisel hayatlarıyla ve hassas bilgileriyle doğrudan ilişkili olabilir.

Bu nedenle güvenlik ve gizlilik, KiraBilge'nin geliştirme sürecinde temel öncelikler arasındadır.

### Temel İlkeler

**Veri güvenliği:** Kullanıcı bilgilerinin korunması ve yetkisiz erişimin önlenmesi.

**API güvenliği:** Gizli anahtarların istemci tarafında paylaşılmaması ve sunucu ortamında korunması.

**Kaynak doğruluğu:** Yanıtlarda kullanılan bilgilerin güvenilir kaynaklarla ilişkilendirilmesi.

**Şeffaflık:** Yapay zekânın hata yapabileceğinin kullanıcıya açıkça bildirilmesi.

**Tarafsızlık:** Hukuki değerlendirmelerin tek taraflı ve kesin hükümler şeklinde sunulmaması.

**İnsan denetimi:** Önemli hukuki kararların yalnızca yapay zekâ yanıtlarına dayanarak verilmemesi.

### Hukuki Sorumluluk

KiraBilge, avukatlık hizmeti veya profesyonel hukuki danışmanlık sunma iddiasında değildir.

Uygulama, genel hukuki bilgiye erişimi kolaylaştırmayı ve kullanıcıların hakları hakkında bilgi edinmelerine yardımcı olmayı amaçlamaktadır.

---

## 10. Test ve Değerlendirme Planı

Bir hukuk asistanının başarısı yalnızca akıcı cümleler üretmesiyle ölçülemez.

Yanıtların doğruluğu, kaynaklarla uyumu ve yanlış bilgi üretme oranı da değerlendirilmelidir.

Bu nedenle KiraBilge için aşağıdaki test başlıkları önem taşımaktadır.

| Test alanı | Ölçülmek istenen |
|---|---|
| Türkçe anlama | Kullanıcı sorusunu doğru yorumlama |
| Kaynak bulma | İlgili mevzuatı bulabilme |
| Yanıt doğruluğu | Kaynakla uyumlu cevap üretme |
| Kaynak gösterimi | Doğru madde ve belgeyi sunma |
| Güncellik | Yürürlükteki düzenlemeleri kullanma |
| Halüsinasyon | Kaynağı olmayan bilgi üretme |
| Performans | Yanıt süresi ve kaynak arama süresi |
| Dayanıklılık | Hatalı ve belirsiz soruları yönetme |

### Örnek Test Senaryoları

- Kira artışına ilişkin sorular.
- Depozito iadesine ilişkin sorular.
- Kira sözleşmesinin sona ermesine ilişkin sorular.
- Tahliye süreçlerine ilişkin sorular.
- Ayıplı mal ve tüketici haklarına ilişkin sorular.
- Yeterli bilgi içermeyen belirsiz sorular.
- Yanlış veya yürürlükten kalkmış mevzuata dayanan sorular.

Test sonuçlarının kaydedilmesi ve farklı model sürümlerinin karşılaştırılması hedeflenmektedir.

---

## 11. Teknik Altyapı ve Donanım İhtiyacı

KiraBilge'nin geliştirme sürecindeki en önemli ihtiyaçlardan biri, yapay zekâ modellerini çalıştırabilecek yeterli işlem gücüne erişebilmektir.

Büyük dil modelleri, özellikle yüksek parametre sayısına sahip olduklarında önemli miktarda RAM ve GPU belleği gerektirir.

Mevcut geliştirme donanımlarının sınırlı işlem ve bellek kapasitesi, daha büyük modellerin denenmesini, performans testlerinin yapılmasını ve model optimizasyonunun gerçekleştirilmesini zorlaştırmaktadır.

Bu durum projenin teknik geliştirme kapasitesini sınırlandırmaktadır.

### 11.1. GPU Destekli Sunucu İhtiyacı

Yapay zekâ modelinin GPU üzerinde çalıştırılması:

- Model yanıtlarının daha hızlı üretilmesine,
- Daha büyük modellerin denenebilmesine,
- Farklı quantization seçeneklerinin karşılaştırılmasına,
- Çoklu kullanıcı senaryolarının test edilmesine,
- Model performansının ölçülmesine

katkı sağlayabilir.

### 11.2. Talep Edilen Teknik Destekler

Projenin geliştirilmesi için aşağıdaki desteklerin sağlanabilmesi değerlendirilmektedir:

**1. GPU destekli bulut sunucusu**

Yapay zekâ modellerini çalıştırmak ve test etmek için uzaktan erişilebilir GPU altyapısı.

**2. Güçlü geliştirme bilgisayarı**

Yüksek RAM kapasitesine ve güçlü NVIDIA GPU'ya sahip bir iş istasyonu.

**3. Model geliştirme desteği**

Model seçimi, optimizasyon, RAG mimarisi ve performans değerlendirmesi konularında teknik danışmanlık.

**4. Veri ve test altyapısı**

Türkçe hukuki belgelerin işlenmesi, kaynak doğruluğunun ölçülmesi ve model çıktılarının değerlendirilmesi için uygun çalışma ortamı.

### 11.3. Donanım Desteğinin Projeye Katkısı

Bu desteğin sağlanması hâlinde:

- Farklı yapay zekâ modelleri karşılaştırılabilecektir.
- Daha büyük modeller üzerinde deneyler yapılabilecektir.
- Türkçe embedding modelleri değerlendirilebilecektir.
- RAG sisteminin arama başarısı geliştirilebilecektir.
- Yanıt kalitesi ve üretim süresi ölçülebilecektir.
- Gerçek kullanıcı senaryolarında sistemin performansı test edilebilecektir.

Bu nedenle GPU destekli altyapı, yalnızca uygulamanın çalıştırılması için değil, araştırma ve geliştirme faaliyetlerinin sürdürülebilmesi için de önemlidir.

---

## 12. Projenin Yenilikçi Yönleri

KiraBilge'nin yenilikçi yaklaşımı, genel amaçlı yapay zekâ sohbet deneyimini Türkiye'deki hukuki bilgi ihtiyacına göre özelleştirmeyi hedeflemesidir.

Projenin öne çıkan yönleri:

### Türkçe Odaklılık

Kullanıcıların günlük Türkçe ifadelerle soru sorabilmesi ve hukuki terimlerin anlaşılır şekilde açıklanması hedeflenmektedir.

### Kaynak Temelli Yanıt Üretimi

Yanıtların ilgili hukuki belgelerle desteklenmesi ve kullanıcının bu kaynakları inceleyebilmesi amaçlanmaktadır.

### Güncellenebilir Bilgi Altyapısı

Mevzuat değişikliklerinin bilgi havuzuna aktarılabilmesi sayesinde modelin bütün bilgilerini yeniden eğitmeye gerek kalmadan güncel kaynaklarla çalışabilmesi hedeflenmektedir.

### Modüler Geliştirme

Kira hukuku üzerine kurulan temel yapının ilerleyen aşamalarda tüketici hukuku ve diğer hukuki alanlara genişletilebilmesi planlanmaktadır.

### Erişilebilirlik

Hukuk eğitimi almamış bireylerin de hukuki metinleri anlayabilmesine yardımcı olacak bir sistem oluşturulması hedeflenmektedir.

---

## 13. Geliştirme Yol Haritası

Projenin geliştirme süreci aşamalı olarak ilerletilmektedir.

| Aşama | Hedef |
|---|---|
| 1. Aşama | Temel mobil uygulama ve kullanıcı arayüzü |
| 2. Aşama | Backend ve API altyapısı |
| 3. Aşama | Yapay zekâ modelinin entegrasyonu |
| 4. Aşama | Hukuki bilgi havuzunun oluşturulması |
| 5. Aşama | RAG ve vektör arama altyapısı |
| 6. Aşama | Kaynak gösterimi ve doğruluk testleri |
| 7. Aşama | GPU üzerinde model optimizasyonu |
| 8. Aşama | Kullanıcı testleri ve performans değerlendirmesi |
| 9. Aşama | Yeni hukuki alanların sisteme eklenmesi |

Bu yol haritası geliştirme hedeflerini göstermektedir. Aşamaların tamamlanma durumu proje deposundaki güncel kod ve sürümler üzerinden takip edilmelidir.

---

## 14. Toplumsal Katkı

KiraBilge'nin hedeflediği temel toplumsal katkı, vatandaşların hukuki bilgiye daha kolay ulaşabilmesidir.

Proje sayesinde:

- Kiracılar ve ev sahipleri temel hakları hakkında bilgi edinebilir.
- Tüketiciler günlük yaşamda karşılaştıkları sorunları araştırabilir.
- Hukuki terminoloji daha anlaşılır hâle getirilebilir.
- Mevzuat bilgisine erişim kolaylaştırılabilir.
- Yapay zekânın Türkçe ve toplumsal fayda odaklı kullanımı desteklenebilir.

KiraBilge, teknolojinin yalnızca ticari amaçlarla değil, toplumsal sorunlara çözüm üretmek için de kullanılabileceği anlayışıyla geliştirilmektedir.

---

## 15. Ekip ve Görev Dağılımı

KiraBilge, farklı sorumluluk alanlarında çalışan dört kişilik bir geliştirici ekip tarafından geliştirilmektedir.

| Ekip üyesi | Görev ve sorumluluk |
|---|---|
| Hulusi Eymen Çınar | Geliştirici / Kodlama |
| Talha Avcu | Kalite Testi / İkinci Geliştirici |
| Yakup Emir Şahin | Reklam / Üçüncü Geliştirici |
| Emir Alp Sarı | Geliştirici / Kodlama |
| Cemal Ege Sarı | Tasarım / Görsel |

Ekip çalışmasında yazılım geliştirme, kullanıcı deneyimi, test ve proje koordinasyonu süreçlerinin birlikte yürütülmesi hedeflenmektedir.

---

## 16. Kullanılan Teknolojiler

Projenin mevcut ve hedeflenen teknik altyapısında değerlendirilen teknolojiler:

| Teknoloji | Görevi |
|---|---|
| React Native | Mobil uygulama |
| Expo | Mobil geliştirme |
| Python | Backend ve yapay zekâ işlemleri |
| FastAPI | API servisleri |
| ChromaDB | Vektör veritabanı |
| RAG | Kaynak destekli yanıt üretimi |
| LLM | Doğal dil işleme ve yanıt üretimi |
| Embedding | Anlamsal metin arama |

Teknolojilerin kullanım ve entegrasyon durumu geliştirme sürecine göre değişebilir.

---

## 17. Projenin Geleceği

KiraBilge'nin gelecekte yalnızca kira hukuku üzerine çalışan bir uygulama olarak kalması hedeflenmemektedir.

Uzun vadede aşağıdaki alanlarda genişleme planlanmaktadır:

- Tüketici hukuku.
- İş hukuku.
- Borçlar hukuku.
- Aile hukuku hakkında genel bilgilendirme.
- Günlük yaşamda karşılaşılan diğer temel hukuki konular.

Bu genişlemenin temel amacı, farklı hukuki alanlarda kullanılabilecek ortak bir yapay zekâ ve bilgi erişim altyapısı oluşturmaktır.

Yeni alanların eklenmesi sırasında her alan için ayrı kaynak havuzları ve değerlendirme süreçleri oluşturulması hedeflenmektedir.

---

## 18. Yarışma ve Proje Bilgileri

**Yarışma:** TÜBİTAK Ulusal BİLGE Yarışmaları

**Proje adı:** KiraBilge

**Proje alanı:** Yapay zekâ, doğal dil işleme, hukuk teknolojileri.

**Proje türü:** Yapay zekâ destekli mobil bilgi platformu.

**Geliştirme yaklaşımı:** Türkçe odaklı, kaynak destekli ve modüler yapay zekâ sistemi.

Proje, BİLGE Yarışması kapsamında geliştirilmekte olup yapay zekâ teknolojilerinin gerçek bir toplumsal ihtiyaca yönelik kullanılmasını amaçlamaktadır.

---

## 19. Proje Deposu ve İletişim

**GitHub Repository:**

https://github.com/sosyweqw/Bilge-Yarisma

Projenin kaynak kodları, geliştirme süreci ve teknik yapısı GitHub deposu üzerinden takip edilebilir.

Proje; teknik inceleme, değerlendirme ve geliştirme önerilerine açıktır.

---

## 20. Sonuç

KiraBilge, hukuki bilgiye erişimde yaşanan zorlukları yapay zekâ teknolojisiyle azaltmayı hedefleyen bir projedir.

Geliştirmek istediğimiz sistem, yalnızca kullanıcıların sorularına cevap veren bir sohbet botu değildir.

Asıl hedefimiz; Türkiye'deki hukuki kaynaklardan yararlanabilen, Türkçe dilinde etkili çalışan, kaynaklarını gösterebilen ve yanıtlarının doğruluğu ölçülebilen bir yapay zekâ altyapısı oluşturmaktır.

Bu hedef doğrultusunda yazılım geliştirme, veri işleme, model optimizasyonu ve performans değerlendirme çalışmalarımızı sürdürmeyi amaçlıyoruz.

Özellikle GPU destekli işlem altyapısına erişim sağlanması, daha büyük modellerin denenmesi ve sistemin teknik kapasitesinin geliştirilmesi açısından önemli bir ihtiyaçtır.

**KiraBilge – Hukuki bilgiye erişimde yeni bir yaklaşım.**

