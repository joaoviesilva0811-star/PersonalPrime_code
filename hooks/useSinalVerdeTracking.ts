import { useEffect } from 'react';
import * as Location from 'expo-location';
import { api } from '@/lib/api';

/** Enquanto o Sinal Verde estiver ativo, publica a posição periodicamente (a cada ~30 s / 50 m). */
export function useSinalVerdeTracking(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;
    let sub: Location.LocationSubscription | null = null;
    let cancel = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancel) return;
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 30_000, distanceInterval: 50 },
        (l) => { api.atualizarPersonal({ latitude: l.coords.latitude, longitude: l.coords.longitude }).catch(() => {}); },
      );
    })();
    return () => { cancel = true; sub?.remove(); };
  }, [ativo]);
}
