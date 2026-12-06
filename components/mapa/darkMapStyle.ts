export const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#0f1211' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8a9188' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0b0d0c' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#2a2e2b' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ visibility: 'on' }, { color: '#112218' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1c1f1d' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#141716' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2a2e2b' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#08140e' }] },
];
