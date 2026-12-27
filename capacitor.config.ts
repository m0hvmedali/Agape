import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.agape.ourbook',
  appName: 'Agape',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
}

export default config
