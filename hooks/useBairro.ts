import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import type { LatLng } from '@/types';

/** Nome do bairro (ou cidade) da posição atual, para o seletor de local da tela inicial. */
export function useBairro(pos: LatLng | null): string | null {
  const [nome, setNome] = useState<string | null>(null);
  const lat = pos?.latitude;
  const lng = pos?.longitude;
  useEffect(() => {
    if (lat == null || lng == null) return;
    let vivo = true;
    Location.reverseGeocodeAsync({ latitude: lat, longitude: lng })
      .then((r) => { const a = r[0]; if (vivo && a) setNome(a.district || a.subregion || a.city || null); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [lat, lng]);
  return nome;
}
