import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.farizhasabii.shortspublisher',
  appName: 'ShortsPublisher',
  webDir: 'dist',
  server: {
    url: 'https://creator-helper-frz.vercel.app',
    cleartext: false,
  },
  android: {
    backgroundColor: '#0b0e14',
    allowMixedContent: false,
  },
};

export default config;
