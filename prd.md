# 📄 EADS - Ürün Gereksinim ve Teknik Sunum Belgesi

**Proje Adı:** Engelsiz Afet Destek Sistemi (EADS)  
**Versiyon:** 1.5 (Production Ready)  
**Teknoloji Yığını:** Next.js 14 (App Router), Firebase, Tailwind CSS, Leaflet.

---

## 1. Vizyon ve Amaç
EADS, afet anlarında en yüksek risk altındaki bireylerin (engelli, yaşlı, kronik hasta) hayata tutunmasını sağlamak için geliştirilmiş, **erişilebilirlik odaklı** bir arama-kurtarma koordinasyon sistemidir. "Kimse geride kalmasın" vizyonuyla, sadece afet anında değil, **afet öncesinde de** bireylerin sisteme kayıt olmasını sağlayarak risk haritaları ve kurtarma planları için veri temeli oluşturur.

---

## 2. Temel Özellikler (Unique Value Propositions)

### 🛡️ 2.0. Proaktif Kayıt (VPR - Vulnerable Populations Registry)
EADS, küresel **VPR (Hassas Nüfus Kayıt Sistemi)** standartlarına uygun olarak tasarlanmıştır.
- **Detaylı Profilleme:** Hareket kabiliyeti (yürüyebilir, tekerlekli sandalye, yatağa bağımlı), elektrik bağımlılığı ve tahliye aracı ihtiyacı gibi kritik verilerin önceden toplanması.
- **Veri Güvencesi:** Afet anında cihaza ulaşılamasa dahi, ekiplerin önceden kayıtlı VPR verileri üzerinden nokta atışı müdahale edebilmesini sağlar.
- **🛡️ Gizlilik ve KVKK:** Veriler uçtan uca şifrelenir ve sadece afet anında yetkili kurtarma ekipleri tarafından "bilmesi gereken" (need-to-know) prensibiyle erişilebilir.

### 🔊 2.1. İleri Seviye Erişilebilirlik
- **Speech-to-Text (STT):** Konuşarak yardım çağrısı oluşturabilme.
- **Text-to-Speech (TTS):** Ekranı görmeyenler için tüm form ve süreçlerin sesli okunması.
- **Sesli SOS:** Tek tıkla cihazın yüksek sesli bip ve "Buradayım!" anonsu yapması.
- **Ekip Bildirimi:** Kurtarma ekibi yola çıktığında afetzedeye otomatik sesli güven mesajı.

### 📶 2.2. Kesintisiz İletişim (Offline First)
- **PWA Desteği:** İnternet olmasa da uygulama açılır ve çalışır.
- **SMS Fallback:** İnternet yoksa, form verilerini ve GPS koordinatlarını tek tıkla 112'ye SMS olarak paketleyip gönderme.

### 🗺️ 2.3. Akıllı Yönetim Paneli
- **Isı Haritası (Heatmap):** Çağrıların yoğunlaştığı kritik bölgelerin anlık görselleştirilmesi.
- **Aciliyet Skorlaması:** Cihaz bağımlılığı ve engel grubuna göre öncelikli vakaların otomatik tespiti.
- **📊 Canlı Grafikler:** Bölgedeki engel grubu ve aciliyet dağılımının anlık istatistiksel analizi.

---

## 3. Teknik Mimari (Modern Tech Stack)

| Katman | Teknoloji | Neden? |
| :--- | :--- | :--- |
| **Frontend** | Next.js 14 + Tailwind | Hız, SEO ve modern UI/UX standartları. |
| **Backend/DB** | Firebase Firestore | Gerçek zamanlı senkronizasyon (Real-time). |
| **Auth** | Firebase Auth | Güvenli rol bazlı (Admin/Saha) erişim kontrolü. |
| **Harita** | Leaflet + HeatLayer | Hafif ve özelleştirilebilir harita kütüphanesi. |
| **PWA** | next-pwa | Afet anında çevrimdışı çalışma garantisi. |

---

## 4. Güvenlik ve Erişilebilirlik Standartları
- **WCAG AA:** Tüm bileşenler `aria-label` ve semantik HTML ile ekran okuyucu uyumludur.
- **Dark Mode:** Göz yorgunluğunu azaltan ve enerji tasarrufu sağlayan kalıcı karanlık mod.
- **🔐 Veri Gizliliği (KVKK):** 
  - Mandatlı kullanıcı onayı (Consent Management).
  - Yetkili bazlı (Role-based) veri erişimi.
  - Hassas verilerin şifrelenmiş iletimi ve depolanması.
- **Veri Güvenliği:** Firebase üzerinden yetkilendirilmiş, şifreli veri iletimi.

---

## 5. Gelecek Vizyonu
- **🤖 AI Analizi:** Enkaz altı ses analizi ile otomatik vaka tespiti.
- **🛸 Drone Entegrasyonu:** Koordinatlara otomatik drone yönlendirme.
- **🏥 Hastane Entegrasyonu:** Yaralı durumunun hastanelere önceden bildirilmesi.