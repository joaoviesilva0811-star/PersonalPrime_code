export const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#0A0F0D' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7F8E86' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#050907' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#1E2622' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ visibility: 'on' }, { color: '#0C2018' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#151C19' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#080D0B' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#1F2A25' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#071715' }] },
];
