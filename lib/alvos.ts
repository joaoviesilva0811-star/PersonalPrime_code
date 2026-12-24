import type { LayoutChangeEvent, ViewInstance } from 'react-native';

/**
 * Pontos da tela que o tutorial destaca. Cada parte se registra com um id e o tutorial mede onde ela
 * está na hora de mostrar, então o destaque acerta em qualquer tamanho de aparelho.
 */
const nos = new Map<string, ViewInstance>();
const refs = new Map<string, (no: ViewInstance | null) => void>();

/** Ref para colocar na View que vira alvo. A mesma função a cada render, para não registrar de novo à toa. */
export function alvo(id: string) {
  let r = refs.get(id);
  if (!r) {
    r = (no) => { if (no) nos.set(id, no); else nos.delete(id); };
    refs.set(id, r);
  }
  return r;
}

export interface Retangulo { x: number; y: number; w: number; h: number }

export function medir(no: ViewInstance | null | undefined): Promise<Retangulo | null> {
  return new Promise((ok) => {
    if (!no) return ok(null);
    const fim = setTimeout(() => ok(null), 400);
    no.measureInWindow((x, y, w, h) => { clearTimeout(fim); ok(w > 0 && h > 0 && Number.isFinite(x + y) ? { x, y, w, h } : null); });
  });
}
export const medirAlvo = (id: string) => medir(nos.get(id));

// ── alvos dentro de uma tela que rola: a posição no conteúdo e a rolagem da tela ──
const posicoes = new Map<string, number>();
const rolagens = new Map<string, (y: number) => void>();

/** `onLayout` do alvo que fica direto no conteúdo da rolagem. */
export const guardarY = (id: string) => (e: LayoutChangeEvent) => { posicoes.set(id, e.nativeEvent.layout.y); };

export function registrarRolagem(tela: string, rolar: (y: number) => void) {
  rolagens.set(tela, rolar);
  return () => { if (rolagens.get(tela) === rolar) rolagens.delete(tela); };
}

/** Rola a tela até o alvo ficar a `folga` do topo. Sem `id`, volta ao começo. */
export function rolarAte(tela: string, id?: string, folga = 120) {
  const y = id ? posicoes.get(id) : 0;
  if (y != null) rolagens.get(tela)?.(Math.max(0, y - folga));
}
