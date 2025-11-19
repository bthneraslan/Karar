# 🎯 Consensus AI - Grup Karar Verme Uygulaması

**Consensus AI**, grup kararlarını hızlı ve kolay bir şekilde almanızı sağlayan mobil bir uygulamadır. Arkadaşlarınızla nerede yemek yiyeceğinize, hangi filmi izleyeceğinize veya ne zaman buluşacağınıza karar vermek artık çok daha kolay!

## ✨ Özellikler

- **🔐 Kullanıcı Girişi**: Email/Şifre ile kayıt ve giriş
- **➕ Karar Oluşturma**: Başlık, açıklama ve seçeneklerle karar oluşturun
- **👆 Swipe Gesture Oylama**: Tinder tarzı kaydırma ile oylamak çok eğlenceli!
- **⭐ Puanlama Sistemi**: 1-5 arası puan verin
- **🔗 Davet Sistemi**: Arkadaşlarınızı koda ile davet edin
- **⏰ Otomatik Karar**: Süre dolunca AI otomatik karar verir
- **📊 Canlı Sonuçlar**: Real-time voting güncellemeleri
- **📤 Sonuç Paylaşma**: Kararları kolayca paylaşın

## 🚀 Teknolojiler

- **React Native + Expo**: Cross-platform mobil uygulama
- **TypeScript**: Tip güvenliği
- **Firebase**: Authentication, Firestore Database, Real-time updates
- **React Navigation**: Sayfa yönetimi
- **Zustand**: State management
- **React Native Gesture Handler**: Swipe gesture

## 📋 Kurulum

### 1. Gereksinimler

- Node.js (v16 veya üzeri)
- npm veya yarn
- Expo CLI
- iOS Simulator (Mac için) veya Android Emulator
- Firebase hesabı

### 2. Proje Kurulumu

```bash
# Repoyu klonlayın
git clone <repo-url>
cd consensus-ai

# Bağımlılıkları yükleyin
npm install

# veya
yarn install
```

### 3. Firebase Yapılandırması

1. [Firebase Console](https://console.firebase.google.com/) açın
2. Yeni bir proje oluşturun
3. **Authentication** bölümünde Email/Password'ü etkinleştirin
4. **Firestore Database** oluşturun (Test modunda başlayabilirsiniz)
5. Web uygulaması ekleyin ve config bilgilerini alın
6. `.env.example` dosyasını `.env` olarak kopyalayın:

```bash
cp .env.example .env
```

7. `.env` dosyasını Firebase config bilgilerinizle doldurun

### 4. Firestore Kuralları

Firebase Console > Firestore Database > Rules bölümünde şu kuralları ekleyin:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }

    // Decisions collection
    match /decisions/{decisionId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update: if request.auth != null &&
                      request.auth.uid in resource.data.participants;
    }
  }
}
```

### 5. Uygulamayı Çalıştırma

```bash
# Expo development server'ı başlatın
npm start

# veya
expo start

# iOS için
npm run ios

# Android için
npm run android

# Web için
npm run web
```

## 📱 Kullanım

### Karar Oluşturma

1. Ana ekranda "Yeni Karar Oluştur" butonuna basın
2. Başlık ve açıklama girin
3. En az 2 seçenek ekleyin
4. Karar süresini belirleyin (saat cinsinden)
5. "Karar Oluştur" butonuna basın
6. Davet kodunu arkadaşlarınızla paylaşın

### Karara Katılma

1. Ana ekranda "Karara Katıl" butonuna basın
2. Davet kodunu girin
3. Oylama ekranına yönlendirileceksiniz

### Oylama

- **Sağa Kaydır**: Beğendim (5 puan)
- **Sola Kaydır**: Beğenmedim (1 puan)
- **Veya**: Alttaki 1-5 puan butonlarını kullanın

### Sonuçları Görüntüleme

- "Sonuçları Görüntüle" butonuna basın
- Süre dolunca AI otomatik olarak en iyi seçeneği belirler
- Sonuçları arkadaşlarınızla paylaşabilirsiniz

## 🏗️ Proje Yapısı

```
consensus-ai/
├── src/
│   ├── navigation/
│   │   └── AppNavigator.tsx      # Ana navigation
│   ├── screens/
│   │   ├── LoginScreen.tsx       # Giriş ekranı
│   │   ├── HomeScreen.tsx        # Ana sayfa
│   │   ├── CreateDecisionScreen.tsx  # Karar oluşturma
│   │   ├── VoteScreen.tsx        # Oylama (Swipe)
│   │   └── ResultsScreen.tsx     # Sonuçlar
│   ├── services/
│   │   ├── firebase.ts           # Firebase config
│   │   ├── authService.ts        # Authentication
│   │   └── decisionService.ts    # Karar işlemleri
│   ├── store/
│   │   ├── authStore.ts          # Auth state
│   │   └── decisionStore.ts      # Decision state
│   └── types/
│       └── index.ts              # TypeScript types
├── App.tsx                       # Root component
├── package.json
└── README.md
```

## 🎨 Özelleştirme

### Renkler

Ana renk teması `/src/screens/*.tsx` dosyalarında `#6366f1` (indigo) olarak ayarlanmıştır. Bunu değiştirmek için tüm dosyalarda bu hex kodunu arayıp değiştirebilirsiniz.

### AI Karar Algoritması

Şu anda basit bir "en yüksek puan" algoritması kullanılıyor. Daha gelişmiş bir AI için `/src/services/decisionService.ts` dosyasındaki `finalizeDecision` fonksiyonunu düzenleyin ve OpenAI API entegre edin.

## 🔮 Gelecek Özellikler

- [ ] Push notifications (süre dolduğunda bildirim)
- [ ] Profil fotoğrafı yükleme
- [ ] Grup oluşturma ve yönetme
- [ ] Geçmiş kararları görüntüleme
- [ ] Gelişmiş AI önerileri (OpenAI entegrasyonu)
- [ ] Dark mode
- [ ] Çoklu dil desteği
- [ ] Ses ile oylama
- [ ] Fotoğraf ile seçenek ekleme

## 🐛 Bilinen Sorunlar

- Firebase config bilgileri girilmezse uygulama çalışmaz
- Real-time güncellemeler bazen gecikebilir
- Swipe gesture bazı cihazlarda hassas olabilir

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Değişikliklerinizi commit edin (`git commit -m 'Add amazing feature'`)
4. Branch'inizi push edin (`git push origin feature/amazing-feature`)
5. Pull Request oluşturun

## 📄 Lisans

MIT License

## 📞 İletişim

Sorularınız için GitHub Issues kullanabilirsiniz.

## 🙏 Teşekkürler

Bu proje şu teknolojileri kullanmaktadır:
- [Expo](https://expo.dev/)
- [React Native](https://reactnative.dev/)
- [Firebase](https://firebase.google.com/)
- [Zustand](https://github.com/pmndrs/zustand)

---

**Made with ❤️ for better group decisions**
