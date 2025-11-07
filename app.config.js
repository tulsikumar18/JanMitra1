export default {
  expo: {
    name: "JanMitra",
    slug: "janmitra",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.janmitra.app",
      infoPlist: {
        NSCameraUsageDescription: "JanMitra needs camera access to capture photos of civic issues.",
        NSPhotoLibraryUsageDescription: "JanMitra needs photo library access to upload issue evidence.",
        NSMicrophoneUsageDescription: "JanMitra needs microphone access for voice input.",
        NSLocationWhenInUseUsageDescription: "JanMitra needs your location to report issues accurately."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      package: "com.janmitra.app",
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE",
        "RECORD_AUDIO",
        "INTERNET"
      ]
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      [
        "expo-notifications",
        {
          icon: "./assets/notification-icon.png",
          color: "#ffffff"
        }
      ],
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission: "Allow JanMitra to use your location to report civic issues."
        }
      ]
    ],
    extra: {
      EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
      EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      EXPO_PUBLIC_RAPIDAPI_KEY: process.env.EXPO_PUBLIC_RAPIDAPI_KEY,
      EXPO_PUBLIC_RAPIDAPI_HOST: process.env.EXPO_PUBLIC_RAPIDAPI_HOST,
      EXPO_PUBLIC_ENV: process.env.EXPO_PUBLIC_ENV
    }
  }
};
