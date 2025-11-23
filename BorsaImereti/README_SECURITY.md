# Borsa İmereti - Güvenlik Notları

## Demo/MVP Uygulaması
Bu uygulama bir demo/MVP (Minimum Viable Product) olarak geliştirilmiştir ve eğitim/prototip amaçlıdır.

## Güvenlik Hususları

### Geliştirme Ortamı
- Firebase kimlik bilgileri environment variable'lar ile yönetilir (VITE_FIREBASE_*)
- Varsayılan fallback değerler sadece geliştirme için sağlanmıştır

### Prodüksiyon İçin Öneriler

1. **Firebase Security Rules Kullanın:**
   ```json
   {
     "rules": {
       "stocks": {
         ".read": "auth != null",
         ".write": "auth != null && auth.token.admin === true"
       },
       "users": {
         "$uid": {
           ".read": "auth != null && auth.uid == $uid",
           ".write": "auth != null && auth.uid == $uid"
         }
       }
     }
   }
   ```

2. **Firebase Authentication Ekleyin:**
   - Kullanıcı kimlik doğrulama sistemi ekleyin
   - Admin rolleri için custom claims kullanın

3. **Backend API Oluşturun:**
   - Firebase Cloud Functions ile admin işlemlerini sunucu tarafında yürütün
   - Fiyat manipülasyonu ve bakiye değişiklikleri için endpoint'ler oluşturun

4. **Environment Variables:**
   - Prodüksiyon için tüm Firebase kimlik bilgilerini environment variable'lardan alın
   - Varsayılan fallback değerlerini kaldırın

## Mevcut Durum (Demo)
- ✅ Tüm temel özellikler çalışıyor
- ✅ Real-time güncellemeler aktif
- ✅ Firebase transactions ile veri tutarlılığı sağlanıyor
- ⚠️ Client-side işlemler (prodüksiyon için Firebase Security Rules gerekli)
- ⚠️ Kod bazlı giriş sistemi (demo amaçlı)

## Test Kodları
- **Müşteri (Test):** TEST-1409
- **Admin 1:** admin1
- **Admin 2:** admin2
- **Müşteri (Banka):** ZIB-1409-1112 (veya RB, KB, DB ile başlayan kodlar)
