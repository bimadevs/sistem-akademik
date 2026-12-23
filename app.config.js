const { version } = require('./package.json');

module.exports = ({ config }) => {
  const demo = process.env.APP_VARIANT === 'demo';
  if (process.env.APP_VARIANT === 'production' && !process.env.EXPO_PUBLIC_API_URL?.startsWith('https://')) {
    throw new Error('Profil production memerlukan EXPO_PUBLIC_API_URL dengan HTTPS.');
  }
  return {
    ...config,
    version,
    android: {
      ...config.android,
      package: demo ? 'app.sistemakademik.ubd.demo' : 'app.sistemakademik.ubd',
    },
    plugins: [
      ...config.plugins,
      ['expo-build-properties', { android: { usesCleartextTraffic: demo } }],
    ],
  };
};
