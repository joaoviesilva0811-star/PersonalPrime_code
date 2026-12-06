// Documentos legais do Personal Prime. Edite CONTROLADOR antes de publicar nas lojas
// e peça revisão de um advogado (LGPD – Lei 13.709/2018).
export const CONTROLADOR = {
  razao: 'Personal Prime [RAZÃO SOCIAL / CNPJ A PREENCHER]',
  email_privacidade: 'privacidade@personalprime.example',
  email_suporte: 'suporte@personalprime.example',
  encarregado: 'Encarregado de Dados (DPO) – privacidade@personalprime.example',
};
export const VERSAO_DOCS = '2026-12-06';

export type DocId = 'termos' | 'privacidade' | 'seguranca' | 'cancelamento';
export interface Bloco { h: string; p: string[] }
export interface Doc { id: DocId; titulo: string; resumo: string; blocos: Bloco[] }

export const DOCS: Doc[] = [
  {
    id: 'termos', titulo: 'Termos de Uso', resumo: 'Regras de uso da plataforma por alunos e personal trainers.',
    blocos: [
      { h: '1. Quem somos', p: ['O Personal Prime é um marketplace que conecta alunos a personal trainers. Não prestamos serviços de treino: somos intermediadores da contratação, do pagamento e da segurança do encontro.'] },
      { h: '2. Cadastro', p: ['Você deve ter 18 anos ou mais, informar dados verdadeiros e manter sua senha em sigilo. Personal trainers precisam informar CREF válido, sujeito a validação antes de aparecerem nas buscas.', 'Cada pessoa pode ter uma conta. Você responde por tudo o que acontece nela.'] },
      { h: '3. Agendamento e pagamento', p: ['O aluno reserva um horário e paga via Pix em até 15 minutos; sem pagamento, a reserva expira e o horário é liberado.', 'Do valor pago, 85% é repassado ao personal e 15% é a comissão da plataforma. O chat só é liberado após a confirmação do pagamento.'] },
      { h: '4. Conduta', p: ['É proibido assediar, discriminar, fraudar avaliações, usar a plataforma para contornar pagamentos ou publicar conteúdo ilegal. Contas podem ser suspensas ou removidas em caso de violação, denúncias procedentes ou ausências reiteradas.'] },
      { h: '5. Saúde e responsabilidade', p: ['Atividade física envolve riscos. Informe ao personal qualquer condição de saúde e consulte um médico antes de treinar. O treino é de responsabilidade do profissional contratado.', 'Não nos responsabilizamos por lesões decorrentes do treino, mas oferecemos ferramentas de segurança (check-in por GPS, SOS e compartilhamento de localização).'] },
      { h: '6. Alterações e foro', p: ['Podemos atualizar estes termos; mudanças relevantes serão avisadas no app. Fica eleito o foro do domicílio do consumidor, conforme o Código de Defesa do Consumidor.'] },
    ],
  },
  {
    id: 'privacidade', titulo: 'Política de Privacidade (LGPD)', resumo: 'Quais dados coletamos, para quê, por quanto tempo e quais são os seus direitos.',
    blocos: [
      { h: '1. Controlador', p: [`${CONTROLADOR.razao}. Contato do encarregado: ${CONTROLADOR.email_privacidade}.`] },
      { h: '2. Dados que coletamos', p: ['Cadastro: nome, e-mail, telefone, data de nascimento, contato de emergência e, para personais, CREF, especialidades, bio, fotos e preço.', 'Uso: agendamentos, mensagens do chat, avaliações, denúncias e registros de segurança.', 'Localização: coletada apenas com sua permissão, para o mapa, o check-in de 50 m e o compartilhamento em tempo real durante o treino. Não rastreamos você em segundo plano fora do treino.', 'Pagamento: o Pix é processado pelo Mercado Pago; não armazenamos dados bancários, apenas o status e o valor da transação.'] },
      { h: '3. Para que usamos (bases legais)', p: ['Execução do contrato: criar sua conta, agendar, cobrar, repassar e liberar o chat.', 'Legítimo interesse e proteção da vida: segurança, SOS, prevenção a fraudes e moderação.', 'Consentimento: localização, verificação por SMS e comunicações opcionais. Você pode revogar a qualquer momento.', 'Obrigação legal: guarda de registros fiscais e de transações pelo prazo da lei.'] },
      { h: '4. Com quem compartilhamos', p: ['Aluno e personal veem o necessário para o treino contratado (nome, foto, local combinado). Seu contato de emergência só recebe dados se você acionar o SOS ou o compartilhamento.', 'Operadores: Supabase (banco e autenticação), Mercado Pago (pagamentos) e provedor de SMS. Não vendemos seus dados.'] },
      { h: '5. Por quanto tempo guardamos', p: ['Enquanto sua conta existir. Ao excluir a conta, dados pessoais são anonimizados; registros de agendamentos e pagamentos são mantidos de forma anonimizada por até 5 anos para fins fiscais e de defesa em processos.'] },
      { h: '6. Seus direitos (art. 18 da LGPD)', p: ['Confirmação e acesso, correção, anonimização ou eliminação, portabilidade, informação sobre compartilhamento e revogação de consentimento.', 'No app, em Perfil → Privacidade e dados, você pode exportar todos os seus dados e excluir a conta a qualquer momento. Outras solicitações: ' + CONTROLADOR.email_privacidade + '.'] },
      { h: '7. Crianças e adolescentes', p: ['O serviço é destinado a maiores de 18 anos.'] },
      { h: '8. Incidentes', p: ['Em caso de incidente de segurança que possa causar risco relevante, comunicaremos você e a ANPD nos prazos da lei.'] },
    ],
  },
  {
    id: 'seguranca', titulo: 'Segurança dos dados e do treino', resumo: 'Como protegemos suas informações e você durante o treino.',
    blocos: [
      { h: 'Proteção dos dados', p: ['Conexões criptografadas (HTTPS/TLS) e banco com Row Level Security: cada usuário só acessa os próprios dados. Senhas nunca ficam em texto; usamos autenticação gerenciada com hash seguro.', 'Regras críticas (reserva, check-in, split de pagamento) rodam no servidor, não no app. O webhook de pagamento só confirma depois de consultar a API do Mercado Pago.'] },
      { h: 'Segurança no treino', p: ['Check-in por GPS (raio de 50 m), botão SOS (segure 1,2 s) que avisa seu contato de emergência com sua localização, Sinal Verde e compartilhamento de localização com link temporário que expira.', 'Denuncie qualquer comportamento inadequado pelo app; analisamos e suspendemos contas quando necessário.'] },
      { h: 'O que você pode fazer', p: ['Use senha forte e única, não compartilhe códigos SMS, mantenha o app atualizado e nunca pague fora da plataforma.'] },
      { h: 'Reportar vulnerabilidade', p: [`Encontrou uma falha? Escreva para ${CONTROLADOR.email_privacidade}. Agradecemos a divulgação responsável.`] },
    ],
  },
  {
    id: 'cancelamento', titulo: 'Cancelamento e Reembolso', resumo: 'Prazos e valores devolvidos em cada tipo de cancelamento.',
    blocos: [
      { h: 'Pelo aluno', p: ['Até 24 h antes do treino: reembolso de 100%.', 'Entre 24 h e 2 h antes: reembolso de 50%.', 'Com menos de 2 h: sem reembolso.'] },
      { h: 'Pelo personal ou ausência', p: ['Se o personal cancelar, o aluno recebe 100% de volta e o personal pode sofrer penalidades. Se o personal não comparecer (sem check-in até 15 min após o horário), o reembolso é de 100%.'] },
      { h: 'Como o reembolso é feito', p: ['O valor volta ao mesmo meio de pagamento (Pix) em até 7 dias úteis após a confirmação.'] },
    ],
  },
];

export const getDoc = (id: string) => DOCS.find((d) => d.id === id);
export const docParaTexto = (d: Doc) => `${d.titulo}\nVersão ${VERSAO_DOCS}\n\n` + d.blocos.map((b) => `${b.h}\n${b.p.join('\n')}`).join('\n\n');
