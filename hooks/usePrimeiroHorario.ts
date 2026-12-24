import { useEffect, useState } from 'react';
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

/** `undefined` enquanto busca; `null` quando não há horário na semana ou a busca falhou. */
export function usePrimeiroHorario(id: string): Date | null | undefined {
  const [h, setH] = useState<Date | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    setH(undefined);
    primeiroHorario(id).then((x) => { if (vivo) setH(x); }).catch(() => { if (vivo) setH(null); });
    return () => { vivo = false; };
  }, [id]);
  return h;
}
