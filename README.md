# 🆘 EADS - Engelsiz Afet Destek Sistemi

EADS, afet anlarında en yüksek risk altındaki bireylerin (engelli, yaşlı, kronik hasta) hayata tutunmasını sağlamak için geliştirilmiş, **erişilebilirlik odaklı** bir arama-kurtarma koordinasyon sistemidir. "Kimse geride kalmasın" vizyonuyla, teknolojik engelleri ortadan kaldırır.

![EADS Logo](https://raw.githubusercontent.com/username/repo/main/public/logo.png) *<!-- Projenizde logo varsa buraya ekleyebilirsiniz -->*

## 🚀 Öne Çıkan Özellikler

### 🔊 İleri Seviye Erişilebilirlik
- **Konuşarak Yardım (STT):** Sesli komutlarla hızlı vaka oluşturma.
- **Sesli Geri Bildirim (TTS):** Görme engelli kullanıcılar için formların sesli okunması.
- **Yüksek Sesli SOS:** Tek dokunuşla cihazdan siren sesi ve "Buradayım!" anonsu.
- **Akıllı Formlar:** Ekran okuyucu (WCAG AA) uyumlu arayüz.

### 📶 Kesintisiz İletişim (Offline First)
- **PWA Desteği:** İnternet bağlantısı kopsa dahi uygulama çalışmaya devam eder.
- **SMS Yedekleme:** İnternet yoksa, hayati verileri ve GPS koordinatlarını tek tıkla SMS olarak paketleyip gönderir.

### 🗺️ Akıllı Yönetim & Takip
- **Canlı Isı Haritası:** Yardım çağrılarının yoğunlaştığı bölgelerin anlık görselleştirilmesi.
- **Önceliklendirme:** Engel grubu ve tıbbi cihaz bağımlılığına göre otomatik aciliyet skorlaması.
- **Saha Ekibi Koordinasyonu:** Kurtarma ekiplerinin vaka yönetimi ve durum takibi.

## 🛠️ Teknoloji Yığını

- **Frontend:** Next.js 14 (App Router) + Tailwind CSS
- **Backend:** Firebase Firestore & Authentication
- **Harita:** Leaflet.js + HeatLayer
- **PWA:** `@ducanh2912/next-pwa`
- **Charts:** Recharts

## 📦 Kurulum

Projeyi yerel ortamınızda çalıştırmak için şu adımları izleyin:

1. **Depoyu klonlayın:**
   ```bash
   git clone https://github.com/kullanici-adi/afet-engel.git
   cd afet-engel
   ```

2. **Bağımlılıkları yükleyin:**
   ```bash
   npm install
   ```

3. **Firebase yapılandırmasını ekleyin:**
   `.env.local` dosyası oluşturun ve Firebase anahtarlarınızı girin:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_domain
   ...
   ```

4. **Geliştirme sunucusunu başlatın:**
   ```bash
   npm run dev
   ```

## 📄 Mimari ve Tasarım
Daha detaylı bilgi için [Ayrıntılı Gereksinim Belgesi (PRD)](./prd.md) dosyasına göz atabilirsiniz.

---
*Bu proje afet durumlarında erişilebilirliği artırmak ve müdahale sürelerini hızlandırmak amacıyla geliştirilmiştir.*
