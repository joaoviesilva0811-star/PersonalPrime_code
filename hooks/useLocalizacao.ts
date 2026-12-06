import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import type { LatLng } from '@/types';
import { SP_CENTRO } from '@/lib/mockPersonals';

/** Pede permissão e devolve a posição atual. Se negada, `negada=true` e o app usa São Paulo como referência. */
export function useLocalizacao(auto = true) {
  const [pos, setPos] = useState<LatLng | null>(null);
  const [negada, setNegada] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const atualizar = useCallback(async (): Promise<LatLng | null> => {
    setCarregando(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setNegada(true); return null; }
      setNegada(false);
      const l = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const p = { latitude: l.coords.latitude, longitude: l.coords.longitude };
      setPos(p);
      return p;
    } catch {
      return null;
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { if (auto) atualizar(); }, [auto, atualizar]);

  return { pos, referencia: pos ?? SP_CENTRO, negada, carregando, atualizar };
}
