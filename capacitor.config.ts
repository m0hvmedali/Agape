import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.agape.ourbook',
  appName: 'Agape',
  webDir: 'dist',
  server: {
    url: 'https://agape-beta-ivory.vercel.app',
    androidScheme: 'https',
    cleartext: false,
  },
}

export default config
