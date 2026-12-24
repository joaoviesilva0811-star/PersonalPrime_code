import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '@/lib/api';
import { gerarSlots, proximosDias } from '@/lib/rules';

/** Primeiro horário livre de verdade na agenda do personal, olhando os próximos sete dias. */
export async function primeiroHorario(id: string): Promise<Date | null> {
  for (const d of proximosDias(7)) {
    const livre = gerarSlots(d, await api.ocupados(id, d)).find((s) => s.livre);
    if (livre) return livre.inicio;
  }
  return null;
}

/**
 * `undefined` enquanto busca; `null` quando não há horário na semana ou a busca falhou. Confere de
 * novo sempre que a tela volta para a frente: alguém (ou a própria pessoa) pode ter marcado o horário.
 */
export function usePrimeiroHorario(id: string): Date | null | undefined {
  const [h, setH] = useState<{ id: string; livre: Date | null }>();
  useFocusEffect(useCallback(() => {
    let vivo = true;
    primeiroHorario(id)
      .then((livre) => { if (vivo) setH({ id, livre }); })
      .catch(() => { if (vivo) setH((antes) => (antes?.id === id ? antes : { id, livre: null })); });
    return () => { vivo = false; };
  }, [id]));
  return h?.id === id ? h.livre : undefined;
}
