# RHO — Olasılık Masası

RHO, futbol maçlarında xG tabanlı 1X2 olasılığını oranlardan marjı çıkarılmış piyasa olasılığıyla karşılaştıran bir analiz masasıdır. Bahis sonucunu bilmez, garanti veya sabit getiri vaat etmez. ROI negatif olabilir; geçmiş performans gelecekteki sonucu garanti etmez.

## RHO V2'deki denetim düzeltmeleri

- Eksik `HxG` / `AxG` alanları artık gerçek gol sayısıyla doldurulmaz. xG yoksa `null` kalır ve model o karşılaşmayı xG fit'ine katmaz.
- Open-Matchday `results_2627.csv` içindeki `home_xg` / `away_xg` alanları, football-data satırlarında xG eksikse takım ve tarih eşleşmesiyle tamamlayıcı kaynak olarak kullanılır.
- Güncel Open-Matchday `odds_1x2_2627.csv` dosyası `match_id` ile fikstüre bağlanır. Fikstür dosyası eksik olsa bile doğrulanabilen maç kimliğinden fikstür satırı oluşturulabilir.
- Kulüp isimleri aksan, harf büyüklüğü ve yaygın slug farklılıklarına karşı normalize edilir. Eşleşmeyen bilinmeyen takımlar rastgele eşleştirilmez.
- Kickoff saatleri kaynağın sabit UTC+1 duvar saati varsayımından UTC epoch'a çevrilir; arayüz `Europe/Istanbul` saatini gösterir.
- Veri sağlayıcısının `build_summary.json` içindeki `generated_utc` damgası kontrol edilir. Damga 36 saatten eski, geleceğe hatalı taşmış veya okunamıyorsa değer işaretleri kapatılır.
- Bir ligde xG kapsamı en az %70, toplam xG maçı en az 60 ve her iki takımın da en az 6 geçmiş xG maçı yoksa o fikstür için `İŞARET` üretilemez.
- Bir ligde sonuç geçmişi ağdan, fikstürü snapshot'tan geldiyse kaynak durumu `mixed` olarak gösterilir ve o lig için değer işareti kapatılır.
- Sayfa açık kaldığında 30 dakikada bir otomatik yenileme ve ayrıca elle yenileme vardır. Bu mekanizma kaynak sağlayıcının yayın sıklığını artırmaz; günlük veri akışı gerçek zamanlı maç içi akış değildir.
- Backtest'e multiclass Brier skoru, oran CLV ve no-vig olasılık CLV'si ile örneklem sayıları eklendi. ROI için yaklaşık normal güven aralığı gösterilir ve yöntemin sınırlılığı belirtilir.
- Takım güç tablosunda xG olmayan takımlar için sahte xG sıralaması ve şişme farkı üretilmez.

## Veri kaynakları

### Geçmiş sonuçlar ve oranlar

`football-data.co.uk` sezon CSV dosyaları (2026/27 için `mmz4281/2627/{league}.csv`) kullanılır. İlgili alanlar: maç tarihi/saat, ev/deplasman takımı, tam zamanlı goller, HxG/AxG varsa, hakem, B365 açılış/kapanış oranları ve Avg fiyatlar varsa.

### xG tamamlaması, fikstür ve yaklaşan maç oranı

Open-Matchday'in GitHub raw deposu kullanılır:

- `build_summary.json`: sağlayıcı üretim zamanı ve lig bazında son sonuç tarihi.
- `data/{league}/results_2627.csv`: sonuçlar ve mevcutsa `home_xg` / `away_xg`.
- `data/{league}/fixtures_2627.csv`: yaklaşan fikstür.
- `data/{league}/odds_1x2_2627.csv`: bookmaker bazlı 1X2 oranı ve maç kimliği.
- `data/{league}/odds_fixtures_2627.csv`: varsa alternatif fikstür oran dosyası.

Open-Matchday günlük derleme yapar; bu veri anlık/live bookmaker stream'i değildir. Kaynak dosyası veya damgası doğrulanamazsa RHO bunu canlı olarak etiketlemez. Sağlayıcının yayımladığı kullanım koşulları veriyi bilgilendirme, araştırma ve ticari olmayan kullanım için sunar; atıf bağlantısı ister ve veriyi yeniden satmayı/ticari veri akışı olarak dağıtmayı yasaklar. Ticari kullanım öncesinde sağlayıcının güncel koşullarını ayrıca kontrol edin.

### Snapshot fallback

Ağ kaynakları kullanılamazsa `src/data/snapshot.ts` yedek gösterim için kullanılır. Snapshot sabit dosyadır; tarih ve oranlarının güncel olduğu varsayılmaz. Snapshot modunda değer işareti kapalıdır.

## Model ve karar kuralları

- Hücum/savunma gücü xG üzerinden çarpımsal biçimde fit edilir.
- Üstel zaman ağırlığı: 90 günlük half-life.
- Takım prior küçültmesi ve 8 iterasyonlu fit.
- Skor matrisi Poisson ve sabit Dixon–Coles `rho = -0.13` düzeltmesi kullanır. `rho` şu an sezon verisinden tahmin edilmez; parametre varsayımı olarak değerlendirilmelidir.
- Dinlenme ve fikstür yoğunluğu düzeltmeleri küçük katsayılardır.
- Hakem düzeltmesi yalnızca geçmişte yeterli gözlem varsa shrinkage ile uygulanır. Yaklaşan fikstür kaynağında hakem bilgisi yoksa düzeltme yapılmaz.
- Olasılık karışımı: `0.4 × modelP + 0.6 × fairMarketP`.
- De-vig: her bookmaker için 1X2 implied probability toplamına bölünür; fair olasılıklar sonra bookmaker'lar arasında ortalanır. Kullanılan en iyi fiyat, her sonuç için mevcut en yüksek fiyat olarak gösterilir.
- `İŞARET` koşulları birlikte sağlanmalıdır: karışım EV en az %3, model–fair piyasa farkı +4 ile +12 yüzde puanı arasında, oran 1.55–3.60 arasında ve xG/veri tazeliği kontrolleri geçerli.
- Daha büyük model-piyasa ayrışması `İZLE` olabilir; bu otomatik bahis önerisi değildir.
- Çeyrek Kelly sadece sınırlı gösterimdir; emir veya zorunlu bahis önerisi değildir.

## Backtest metodolojisi ve sınırlar

- Walk-forward: Her maç günü için yalnızca o gün başlamadan önceki maçlar eğitimde kullanılır. Aynı günün maçları eğitim dışında tutulur.
- Olasılık kalitesi: Log-loss ve multiclass Brier; piyasa referansı, `Avg` mevcutsa onun marjsız olasılığı, yoksa B365 açılış marjsız olasılığıdır.
- Bahis ROI: yalnızca B365 açılış fiyatı olan maçlarda, her işaret için 1 birim flat stake.
- CLV: seçilen B365 açılış fiyatının aynı sonuçtaki B365 kapanış fiyatına oranı; ayrıca açılış/kapanış no-vig olasılık farkı. CLV örneklem sayıları ayrı gösterilir.
- ROI aralığı, birim bahis kârlarının örnek standart sapmasına dayalı yaklaşık %95 normal aralıktır. Bahis bağımsızlığı ve piyasa koşullarının sabitliği varsayımları kusurludur; bu aralık kesin risk sınırı değildir.
- Mevcut veri seti tek sezon dosyasıyla sınırlıdır. Çok sezonlu gerçek out-of-sample doğrulama, model seçimi ve parametre stabilitesi ayrıca yapılmalıdır. ROI pozitif olsun diye parametre optimize edilmez.

## Geliştirme

```bash
npm ci
npm run typecheck
npm test
npm run build
```

`npm run build` bu projedeki mevcut uygulama yapılandırmasına göre Vite build sonrasında veritabanı migration adımını da çalıştırır. Dağıtım için mevcut Vercel/Nitro yapılandırması korunmuştur.

## Kaynak atfı ve kullanım koşulları

Open-Matchday verisi kullanıldığında [Open-Matchday deposuna](https://github.com/oladeeayo/open-matchday) atıf verin. Sağlayıcının README ve kullanım açıklamasına göre veri bilgilendirme, araştırma, eğitim ve ticari olmayan kullanım içindir; ücretli erişim, yeniden satış veya ticari veri akışı olarak yeniden dağıtım izni verilmez. Ayrıca yukarı akış sağlayıcılarının kendi şartları geçerlidir. Bu proje bu veri üzerinde gelir elde etmek veya bahis hizmeti satmak için lisans sağlamaz.

## Önemli sınır

RHO'nun veri kaynakları günlük veya dönemsel CSV yayınlarıdır. Proje canlı skor / canlı oran stream'i sağlamaz. Canlı maç içi olaylar veya saniyelik bookmaker fiyatları için ayrı, lisanslı ve güncel bir API gerekir. Hiçbir gösterge garanti kazanç anlamına gelmez.
