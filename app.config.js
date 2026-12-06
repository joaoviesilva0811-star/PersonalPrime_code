// Lê app.json e injeta a chave do Google Maps (Android) a partir do ambiente:
//   GOOGLE_MAPS_API_KEY=xxxx npx expo start   (ou eas secret)
// No iOS o mapa usa Apple Maps, sem chave.
const base = require('./app.json').expo;

module.exports = () => {
  const key = process.env.GOOGLE_MAPS_API_KEY || process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  return {
    ...base,
    android: {
      ...base.android,
      ...(key ? { config: { googleMaps: { apiKey: key } } } : {}),
    },
  };
};
