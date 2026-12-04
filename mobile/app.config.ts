import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'شفاء كلينيك',
  slug: 'shifaclinic',
  version: '1.0.4',
  orientation: 'portrait',
  scheme: 'shifaclinic',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#2A14B4',
  },
  android: {
    package: 'ma.shifaclinic.app',
    versionCode: 5,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#2A14B4',
    },
    edgeToEdgeEnabled: true,
    permissions: ['POST_NOTIFICATIONS', 'READ_MEDIA_IMAGES'],
  },
  plugins: ['expo-secure-store'],
  extra: {
    supabaseUrl: process.env.SUPABASE_URL ?? 'https://vzjxxpeidtytthbyjrcq.supabase.co',
    supabaseAnonKey: process.env.SUPABASE_PUBLISHABLE_KEY_3 ?? '',
  },
};

export default config;
