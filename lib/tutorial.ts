import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Objeto } from '@/components/brand/Objeto3D';
import type { Role } from '@/types';
import { CANCEL_TOTAL_H, REPASSE_PERSONAL } from '@/lib/rules';

// ── quando mostrar ──
// Fica pendente quando a conta nova aceita o contrato e só deixa de ser quando a pessoa termina ou
// pula. Se o app fechar no meio, o tutorial volta na próxima abertura.
const chave = (id: string) => `pp:tutorial:v1:${id}`;

export async function tutorialPendente(id: string): Promise<boolean> {
  try { return (await AsyncStorage.getItem(chave(id))) === 'pendente'; } catch { return false; }
}
export async function marcarTutorial(id: string, estado: 'pendente' | 'visto'): Promise<void> {
  try { await AsyncStorage.setItem(chave(id), estado); } catch { /* sem armazenamento: o tutorial continua no Perfil */ }
}

// ── o que mostrar ──
export interface PassoTutorial {
  objeto: Objeto;
  titulo: string;
  texto: string;
  /** Texto para quem já treinou e está revendo. */
  revendo?: { titulo?: string; texto: string };
  /** Tela que fica atrás do passo. */
  rota?: string;
  /** Parte da tela em destaque (ver lib/alvos). Sem alvo, o passo explica uma ideia no centro. */
  alvo?: string;
  /** Raio do destaque, igual ao da parte destacada. */
  raio?: number;
  /** O alvo está no conteúdo que rola desta tela. */
  rolar?: string;
}

const A = '/(aluno)/(tabs)/', P = '/(personal)/(tabs)/';

const ALUNO: PassoTutorial[] = [
  { objeto: 'pino', rota: `${A}busca`, titulo: 'Boas-vindas, {nome}!', texto: 'Em um minuto você conhece o app e já pode marcar a sua primeira aula.', revendo: { titulo: 'Vamos rever, {nome}?', texto: 'Em um minuto você relembra para que serve cada parte do app.' } },
  { objeto: 'lupa', rota: `${A}busca`, alvo: 'inicio-busca', rolar: 'inicio', raio: 20, titulo: 'Procure do seu jeito', texto: 'Digite um nome, uma modalidade ou um bairro. No botão ao lado você filtra por preço, distância e nota.' },
  { objeto: 'kettlebell', rota: `${A}busca`, alvo: 'inicio-modalidades', rolar: 'inicio', raio: 24, titulo: 'Escolha o que treinar', texto: 'Toque em uma modalidade e a lista mostra só quem trabalha com ela.' },
  { objeto: 'mapa', rota: `${A}mapa`, alvo: 'tab-mapa', raio: 20, titulo: 'Sinal Verde no mapa', texto: 'Pino verde quer dizer que o personal já está no local, livre para treinar agora.' },
  { objeto: 'cronometro', rota: `${A}treinar`, alvo: 'tab-centro', raio: 36, titulo: 'Treinar é o atalho', texto: 'Diga o que quer treinar e quando. O app sugere o personal e mostra o primeiro horário livre dele.' },
  { objeto: 'escudo', titulo: 'O seu Pix fica guardado', texto: `O personal só recebe depois do treino. Se você desmarcar com ${CANCEL_TOTAL_H} horas ou mais, o valor volta inteiro.` },
  { objeto: 'cadeado', titulo: 'Um código inicia o treino', texto: 'Quando você chega ao local, o app mostra 4 números. Passe para o personal e o treino começa.' },
  { objeto: 'calendario', rota: `${A}meus-treinos`, alvo: 'tab-meus-treinos', raio: 20, titulo: 'Tudo fica em Treinos', texto: 'Horário, Pix, conversa com o personal e convite da turma. No fim do treino, é aqui que você confirma e avalia.' },
  { objeto: 'prancheta', rota: `${A}perfil`, alvo: 'tab-perfil', raio: 20, titulo: 'Saúde e segurança', texto: 'Responda ao questionário de saúde antes da primeira aula e cadastre um contato de emergência. No SOS, o app abre um SMS para ele com a sua localização.' },
  { objeto: 'kit', titulo: 'Agora é com você', texto: 'Escolha o que treinar, o horário e o personal. A sua primeira aula está a poucos toques.', revendo: { texto: 'Escolha o que treinar, o horário e o personal. O próximo treino está a poucos toques.' } },
];

const PERSONAL: PassoTutorial[] = [
  { objeto: 'pino', rota: `${P}dashboard`, titulo: 'Boas-vindas, {nome}!', texto: 'Em um minuto você vê como receber alunos, iniciar o treino e sacar pelo app.' },
  { objeto: 'trofeu', rota: `${P}dashboard`, alvo: 'painel-saldo', rolar: 'painel', raio: 30, titulo: 'O seu painel', texto: 'Saldo, nota, movimento da semana e os treinos de hoje, tudo na mesma tela.' },
  { objeto: 'semaforo', rota: `${P}dashboard`, alvo: 'tab-centro', raio: 36, titulo: 'Ligue o Sinal Verde', texto: 'Chegou na academia e está com horário livre? Toque aqui. Por 4 horas, os alunos veem no mapa que você pode treinar agora.' },
  { objeto: 'calendario', rota: `${P}agenda`, alvo: 'tab-agenda', raio: 20, titulo: 'A sua agenda', texto: 'Cada treino marcado aparece no dia certo, com o aluno, o local e a situação do pagamento.' },
  { objeto: 'cadeado', titulo: 'Peça o código ao aluno', texto: 'No local, digite os 4 números que aparecem no app dele. Sem o código, o treino não começa.' },
  { objeto: 'moedas', rota: `${P}carteira`, alvo: 'tab-carteira', raio: 20, titulo: 'Receba pelo app', texto: `O aluno paga antes, por Pix, e o valor fica guardado. Depois do treino, ${Math.round(REPASSE_PERSONAL * 100)}% entra no seu saldo para você sacar.` },
  { objeto: 'estrela', rota: `${P}minha-conta`, alvo: 'tab-minha-conta', raio: 20, titulo: 'Capriche no perfil', texto: 'Foto, apresentação, modalidades e preço: é o que o aluno olha antes de escolher.' },
  { objeto: 'selo', titulo: 'Só atende quem tem CREF', texto: 'A nossa equipe confere o seu registro. Com ele aprovado, o seu perfil aparece para os alunos da região.' },
  { objeto: 'apito', titulo: 'Hora de receber alunos', texto: 'Comece pelo perfil. No painel você vê o que falta e termina em poucos minutos.' },
];

export const passosDe = (role: Role) => (role === 'aluno' ? ALUNO : PERSONAL);
