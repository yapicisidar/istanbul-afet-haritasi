# İstanbul Afet Hazırlık Haritası

Deprem gibi bir afet anında "bana en yakın hastane, itfaiye ve toplanma alanı nerede?" sorusuna tek tıkla cevap veren interaktif web haritası.

🔗 **Canlı demo:** https://yapicisidar.github.io/istanbul-afet-haritasi/

## Özellikler

- **Açık veri:** 437 hastane, 129 itfaiye istasyonu ve 220 acil toplanma alanı OpenStreetMap'ten (Overpass API) çekilip `data/points.json` dosyasına kaydedildi. Harita bu sayede dış sunucuya bağlı kalmadan hızlı açılır.
- **En yakın nokta analizi:** Haritada tıklanan noktaya ya da kullanıcının konumuna en yakın tesisler Haversine formülüyle hesaplanır, mesafeleri gösterilir ve haritada çizgiyle işaretlenir.
- **Koordinat dönüşümü:** Seçilen nokta WGS84 ondalık derece, derece-dakika-saniye ve **UTM** (dilim, sağa ve yukarı değerleri) olarak gösterilir. UTM dönüşümü hazır kütüphane kullanılmadan Snyder (USGS) formülleriyle yazıldı ve Krüger serisiyle milimetre düzeyinde doğrulandı.
- **Katman yönetimi:** Katmanlar açılıp kapatılabilir, yoğun bölgelerde noktalar kümelenir.
- **Mobil uyumlu**, kurulum gerektirmez, tamamen tarayıcıda çalışır.

## Kullanılan teknolojiler

| Alan | Teknoloji |
|---|---|
| Harita | [Leaflet](https://leafletjs.com/), Leaflet.markercluster |
| Veri | OpenStreetMap, Overpass API |
| Jeodezi | Haversine mesafesi, WGS84 → UTM (Transverse Mercator) |
| Arayüz | HTML, CSS, JavaScript |

## Dosya yapısı

```
index.html   Sayfa iskeleti
style.css    Tasarım
geo.js       Jeodezik hesaplar (mesafe, DMS, UTM)
app.js       Harita, veri yükleme ve en yakın nokta analizi
data/points.json  OpenStreetMap'ten derlenen noktalar
```

## Çalıştırma

Depoyu indirip `index.html` dosyasını bir yerel sunucu üzerinden açmanız yeterli. Ya da doğrudan canlı demoyu kullanabilirsiniz.

## Uyarı

OpenStreetMap gönüllüler tarafından oluşturulur, veriler eksik olabilir. Resmî acil toplanma alanınızı öğrenmek için [e-Devlet / AFAD sorgusunu](https://www.turkiye.gov.tr/afet-ve-acil-durum-yonetimi-acil-toplanma-alani-sorgulama) kullanın.

## Proje sahibi

Sidar Muhammed Yapıcı, Harita Mühendisliği, Yıldız Teknik Üniversitesi

Veri: © OpenStreetMap katkıcıları, ODbL lisansı.
