import { useEffect, useState } from 'react';

/** Segundos restantes até `alvo` (ISO). Chega a 0 e para. */
export function useCountdown(alvo?: string | null) {
  const calc = () => (alvo ? Math.max(0, Math.floor((new Date(alvo).getTime() - Date.now()) / 1000)) : 0);
  const [s, setS] = useState(calc);
  useEffect(() => {
    setS(calc());
    const t = setInterval(() => setS(calc()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo]);
  return s;
}
