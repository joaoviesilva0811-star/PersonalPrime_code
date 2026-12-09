/**
 * Convite aberto antes do login: guardamos o código e, depois de entrar,
 * a tela inicial leva a pessoa direto para ele. A tela do convite limpa o código ao abrir.
 */
let pendente: string | null = null;

export const guardarConvite = (codigo: string) => { pendente = codigo; };
export const conviteGuardado = (): string | null => pendente;
export const limparConvite = () => { pendente = null; };
