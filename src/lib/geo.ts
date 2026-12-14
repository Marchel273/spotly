export interface GeoPoint {
  lat: number;
  lng: number;
  label?: string;
}

export const CITY_ANCHORS: Record<string, GeoPoint> = {
  Yogyakarta: { lat: -7.7846, lng: 110.3745, label: 'Kotabaru, Yogyakarta' },
  Bandung: { lat: -6.9011, lng: 107.6191, label: 'Bandung, Jawa Barat' },
  Bogor: { lat: -6.5971, lng: 106.806, label: 'Bogor, Jawa Barat' },
  Puncak: { lat: -6.7014, lng: 106.9935, label: 'Puncak, Cisarua' },
  Jakarta: { lat: -6.2335, lng: 106.8145, label: 'Senopati, Jakarta Selatan' },
  Makassar: { lat: -5.1422, lng: 119.4075, label: 'Losari, Makassar' },
  Medan: { lat: 3.5772, lng: 98.6785, label: 'Polonia, Medan' },
  Ubud: { lat: -8.4312, lng: 115.2793, label: 'Ubud, Bali' },
  Sabang: { lat: 5.8819, lng: 95.2572, label: 'Iboih, Sabang' },
  Merauke: { lat: -8.4932, lng: 140.4018, label: 'Mandala, Merauke' },
};

const EARTH_RADIUS_METERS = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

export function estimateRouteMetrics(points: Array<{ lat: number; lng: number }>): {
  totalDistanceKm: number;
  estimatedMinutes: number;
} {
  if (points.length < 2) {
    return { totalDistanceKm: 0, estimatedMinutes: 0 };
  }
  let meters = 0;
  for (let i = 0; i < points.length - 1; i++) {
    meters += haversineDistanceMeters(
      points[i].lat,
      points[i].lng,
      points[i + 1].lat,
      points[i + 1].lng
    );
  }
  // Road factor ~1.3x straight line, average urban Indonesian speed ~26 km/h
  const roadKm = (meters / 1000) * 1.3;
  const minutes = Math.max(5, Math.round((roadKm / 26) * 60));
  return {
    totalDistanceKm: Number(roadKm.toFixed(1)),
    estimatedMinutes: minutes,
  };
}
