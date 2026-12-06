// Documentos legais do Personal Prime.
// Antes de publicar nas lojas: preencha CONTROLADOR com os dados reais da empresa
// e peça revisão de um advogado (LGPD – Lei 13.709/2018, CDC – Lei 8.078/1990,
// Marco Civil da Internet – Lei 12.965/2014).
export const CONTROLADOR = {
  marca: 'Personal Prime',
  razao: '[RAZÃO SOCIAL DA EMPRESA]',
  cnpj: '[CNPJ]',
  endereco: '[ENDEREÇO DA SEDE]',
  email_privacidade: 'privacidade@personalprime.com.br',
  email_suporte: 'suporte@personalprime.com.br',
  email_seguranca: 'seguranca@personalprime.com.br',
  encarregado: '[NOME DO ENCARREGADO DE DADOS – DPO]',
  foro: '[CIDADE/UF DA SEDE]',
};
export const VERSAO_DOCS = '2026-12-06';

export type DocId =
  | 'termos' | 'privacidade' | 'seguranca' | 'comunidade' | 'permissoes'
  | 'contrato-aluno' | 'cancelamento' | 'saude-aluno'
  | 'contrato-personal' | 'pagamentos' | 'divulgacao-personal' | 'conduta-personal';
export type Publico = 'todos' | 'aluno' | 'personal';
export interface Bloco { h: string; p: string[] }
export interface Doc { id: DocId; publico: Publico; titulo: string; resumo: string; blocos: Bloco[] }

const C = CONTROLADOR;
const empresa = `${C.razao}, inscrita no CNPJ sob o nº ${C.cnpj}, com sede em ${C.endereco}`;

export const DOCS: Doc[] = [
  // ───────────────────────── CONTRATO DO ALUNO ─────────────────────────
  {
    id: 'contrato-aluno', publico: 'aluno', titulo: 'Contrato de Uso do Aluno', resumo: 'O contrato que você aceita para contratar treinos com personal trainers pelo app.',
    blocos: [
      { h: '1. Partes e objeto', p: [
        `De um lado, ${empresa} ("Personal Prime"). De outro, a pessoa física que se cadastra como Aluno ("Aluno").`,
        'Este contrato regula o uso da plataforma pelo Aluno para buscar, agendar, pagar e avaliar treinos com Personal Trainers independentes, e integra os Termos de Uso, a Política de Privacidade, a Política de Cancelamento e Reembolso, o Termo de Saúde e Responsabilidade e as Diretrizes da Comunidade.',
      ] },
      { h: '2. O papel do Personal Prime', p: [
        'O Personal Prime intermedeia a contratação. O treino é prestado pelo Personal Trainer escolhido, que é o responsável técnico pela prescrição e condução dos exercícios. Não somos academia nem empregadores dos profissionais.',
        'Garantimos ao Aluno: exibição apenas de profissionais com CREF validado, pagamento protegido, reembolso conforme as regras, chat sem expor telefone e ferramentas de segurança.',
      ] },
      { h: '3. Cadastro e conta', p: [
        'O Aluno declara ter 18 anos ou mais e que as informações fornecidas são verdadeiras. A conta é pessoal e intransferível; o Aluno é responsável pela senha e por toda atividade realizada nela.',
        'A verificação do telefone por SMS é exigida antes do primeiro agendamento. O contato de emergência informado deve ser de pessoa que concorde em recebê-lo.',
      ] },
      { h: '4. Contratação de treinos', p: [
        'O Aluno escolhe profissional, data, horário, local e número de participantes (até 4). O preço é o exibido antes da confirmação, sem cobranças ocultas.',
        'A reserva fica pendente por 15 minutos até o pagamento via Pix. Após o pagamento, o agendamento é confirmado, o chat é liberado e o Aluno passa a ter acesso ao check-in, SOS e compartilhamento de localização.',
        'O treino começa com o check-in por GPS de ambas as partes a até 50 metros do ponto combinado, exceto treinos online.',
      ] },
      { h: '5. Obrigações do Aluno', p: [
        'Comparecer no horário e local combinados ou cancelar pelo app dentro dos prazos; informar ao profissional, antes do treino, condições de saúde, lesões e limitações; seguir as orientações de segurança do profissional; não pagar nem combinar pagamentos fora da plataforma; tratar o profissional com respeito; avaliar com honestidade.',
      ] },
      { h: '6. Pagamento, cancelamento e reembolso', p: [
        'O pagamento é feito via Pix, processado pelo Mercado Pago. Cancelamentos com 24 horas ou mais de antecedência têm reembolso integral; entre 24 e 2 horas, 50%; com menos de 2 horas ou ausência do Aluno, sem reembolso. Se o profissional cancelar ou não comparecer, o reembolso é integral.',
        'O direito de arrependimento de 7 dias (art. 49 do CDC) é garantido para treinos ainda não realizados.',
      ] },
      { h: '7. Avaliações e conteúdo', p: [
        'Cada treino concluído pode ser avaliado uma vez. O Aluno autoriza a exibição pública da nota e do comentário com seu primeiro nome. Avaliações falsas, ofensivas ou com dados de terceiros são removidas.',
      ] },
      { h: '8. Segurança', p: [
        'O Aluno pode acionar o SOS (segurando o botão por 1,2 segundo), compartilhar a localização com o contato de emergência e denunciar condutas inadequadas. Essas ferramentas não substituem os serviços públicos: em emergência, ligue 190 ou 192.',
      ] },
      { h: '9. Dados pessoais', p: [
        'O Aluno declara ter lido a Política de Privacidade e está ciente de que seus dados são tratados para executar este contrato, garantir a segurança e cumprir obrigações legais. Pode exportar seus dados e excluir a conta a qualquer momento pelo app.',
      ] },
      { h: '10. Suspensão e rescisão', p: [
        'O Aluno pode encerrar este contrato a qualquer momento excluindo a conta, sem multa, desde que não haja treinos em aberto. O Personal Prime pode suspender ou encerrar a conta por violação deste contrato, fraude, assédio ou risco a outros usuários, informando o motivo sempre que possível.',
      ] },
      { h: '11. Vigência, alterações e foro', p: [
        'Este contrato vigora por prazo indeterminado a partir do aceite eletrônico, que tem validade jurídica e fica registrado com data, hora e versão. Alterações relevantes exigirão novo aceite no app.',
        'Fica eleito o foro do domicílio do Aluno.',
      ] },
    ],
  },

  // ───────────────────────── SAÚDE DO ALUNO ─────────────────────────
  {
    id: 'saude-aluno', publico: 'aluno', titulo: 'Termo de Saúde e Responsabilidade', resumo: 'Sua declaração sobre condições de saúde e os cuidados antes de treinar.',
    blocos: [
      { h: '1. Avaliação médica', p: [
        'Recomendamos consulta médica antes de iniciar ou retomar atividade física, especialmente se você tem mais de 40 anos, é sedentário, gestante, tem doença cardíaca, hipertensão, diabetes, problemas articulares ou faz uso contínuo de medicamentos.',
      ] },
      { h: '2. Questionário de prontidão', p: [
        'Antes do primeiro treino, responda com honestidade ao profissional: algum médico já disse que você tem problema cardíaco? Sente dor no peito ao praticar atividade física? Já perdeu o equilíbrio por tontura ou desmaiou? Tem problema ósseo ou articular que pode piorar com exercício? Toma remédio para pressão ou coração? Conhece outra razão para não praticar exercícios? Se responder "sim" a alguma, procure um médico antes de treinar.',
      ] },
      { h: '3. Declaração do Aluno', p: [
        'Ao contratar treinos, o Aluno declara que comunicará ao Personal Trainer suas condições de saúde, lesões e limitações, que interromperá o exercício e avisará o profissional ao sentir dor, falta de ar, tontura ou mal-estar, e que respeitará os limites indicados.',
      ] },
      { h: '4. Responsabilidades', p: [
        'O Personal Trainer responde tecnicamente pela prescrição e condução do treino. O Aluno responde pela veracidade das informações de saúde que prestar. O Personal Prime não presta serviços de saúde e não tem acesso a prontuários.',
      ] },
      { h: '5. Emergências', p: [
        'Em mal-estar durante o treino, interrompa a atividade, use o SOS do app e ligue 192 (SAMU).',
      ] },
    ],
  },

  // ───────────────────────── CONTRATO DO PERSONAL ─────────────────────────
  {
    id: 'contrato-personal', publico: 'personal', titulo: 'Contrato de Parceria do Personal Trainer', resumo: 'O contrato do profissional que usa o app para divulgar seu trabalho e atender alunos.',
    blocos: [
      { h: '1. Partes e objeto', p: [
        `De um lado, ${empresa} ("Personal Prime"). De outro, o profissional de Educação Física que se cadastra como Personal Trainer ("Profissional").`,
        'Este contrato regula a disponibilização, pelo Personal Prime, de espaço de divulgação, agenda, cobrança, comunicação e ferramentas de segurança para que o Profissional ofereça seus serviços a Alunos. Integram este contrato a Política de Pagamentos e Repasses, a Política de Perfil e Divulgação, a Política de Ausências e Penalidades, os Termos de Uso, a Política de Privacidade e as Diretrizes da Comunidade.',
      ] },
      { h: '2. Natureza da relação', p: [
        'O Profissional atua de forma autônoma e independente, sem vínculo empregatício, societário ou de exclusividade. Define livremente seu preço por hora, horários, especialidades, locais de atendimento e metodologia, e pode atender clientes próprios fora da plataforma, desde que não tenham sido captados por ela.',
      ] },
      { h: '3. Habilitação profissional', p: [
        'O Profissional declara possuir registro ativo e regular no CREF, nos termos da Lei nº 9.696/1998, e se compromete a mantê-lo assim. O perfil só aparece nas buscas após a validação do CREF. Suspensão ou cancelamento do registro devem ser informados imediatamente e implicam a suspensão do perfil.',
      ] },
      { h: '4. Divulgação do trabalho', p: [
        'O Personal Prime exibirá gratuitamente o perfil do Profissional no catálogo, no mapa e nos resultados de busca, com nome, foto, CREF, especialidades, biografia, galeria, preço, bairro, nota e avaliações. A ordem de exibição considera distância, disponibilidade, Sinal Verde, avaliações e filtros do Aluno; não há garantia de volume de alunos.',
        'O Profissional concede ao Personal Prime licença gratuita, não exclusiva e revogável para exibir seu nome, imagem e conteúdo dentro do app e em divulgações institucionais da plataforma, enquanto o contrato vigorar.',
      ] },
      { h: '5. Remuneração e comissão', p: [
        'O Profissional recebe 85% do valor de cada treino pago pela plataforma. Os 15% restantes remuneram o Personal Prime pela divulgação, tecnologia, processamento de pagamento e segurança. Não há mensalidade nem taxa de adesão.',
        'Os repasses seguem a Política de Pagamentos e Repasses. O Profissional é responsável pelos tributos sobre seus rendimentos.',
      ] },
      { h: '6. Obrigações do Profissional', p: [
        'Manter agenda e disponibilidade atualizadas; comparecer pontualmente e fazer check-in; conduzir o treino com zelo técnico, respeitando o Código de Ética do sistema CONFEF/CREF; avaliar as condições do Aluno e interromper o treino diante de risco; tratar o Aluno com respeito; manter sigilo sobre dados e informações de saúde dos Alunos; usar apenas o chat do app para combinar treinos captados pela plataforma.',
      ] },
      { h: '7. Proibições', p: [
        'Captar Alunos da plataforma para atendimento ou pagamento por fora; criar perfis duplicados ou com dados falsos; manipular avaliações; prometer resultados garantidos; divulgar imagens de Alunos sem autorização escrita; compartilhar dados de Alunos com terceiros; assédio ou discriminação de qualquer natureza.',
      ] },
      { h: '8. Ausências e penalidades', p: [
        'Cancelamentos do Profissional geram reembolso integral ao Aluno. Ausência sem check-in até 15 minutos após o horário caracteriza não comparecimento. A reincidência sujeita o Profissional às medidas da Política de Ausências e Penalidades.',
      ] },
      { h: '9. Dados pessoais', p: [
        'O Profissional trata dados de Alunos apenas para a execução do treino e deve protegê-los. Ao término do atendimento, não deve reter dados além do necessário. O Personal Prime trata os dados do Profissional conforme a Política de Privacidade.',
      ] },
      { h: '10. Vigência e rescisão', p: [
        'Prazo indeterminado a partir do aceite eletrônico. O Profissional pode encerrar o contrato a qualquer momento, após cumprir ou cancelar os treinos já confirmados. O Personal Prime pode suspender ou encerrar o contrato por violação, fraude, irregularidade no CREF, denúncias procedentes ou reincidência de ausências, com comunicação do motivo e oportunidade de defesa, salvo em casos graves.',
      ] },
      { h: '11. Alterações e foro', p: [
        `O aceite eletrônico tem validade jurídica e fica registrado com data, hora e versão. Alterações relevantes exigirão novo aceite. Fica eleito o foro da comarca de ${C.foro}.`,
      ] },
    ],
  },

  // ───────────────────────── DIVULGAÇÃO DO PERSONAL ─────────────────────────
  {
    id: 'divulgacao-personal', publico: 'personal', titulo: 'Política de Perfil e Divulgação', resumo: 'Regras para fotos, textos, preços e anúncios do seu perfil profissional.',
    blocos: [
      { h: '1. Perfil verdadeiro', p: [
        'Use seu nome profissional, uma foto atual e nítida do seu rosto e o número correto do CREF. Especialidades devem corresponder à sua formação e experiência real.',
      ] },
      { h: '2. Publicidade ética', p: [
        'Seguindo o Código de Ética do sistema CONFEF/CREF e o Código de Defesa do Consumidor, é proibido: prometer resultados garantidos ou em prazo determinado ("perca 10 kg em 30 dias"); usar fotos de "antes e depois" sem autorização e sem contexto; divulgar preços diferentes dos praticados no app; se apresentar com títulos que não possui; desqualificar outros profissionais.',
      ] },
      { h: '3. Fotos e imagem de terceiros', p: [
        'A galeria deve mostrar você, seu trabalho e seus locais de atendimento. Imagens de Alunos só podem ser publicadas com autorização expressa e por escrito do Aluno, que pode revogá-la a qualquer momento. Não publique imagens de menores, conteúdo sensual, violento ou de marcas de terceiros sem permissão.',
      ] },
      { h: '4. Preço e disponibilidade', p: [
        'O preço por hora exibido é o valor que o Aluno pagará. Ajustes valem apenas para novos agendamentos. Mantenha a disponibilidade atualizada e use o Sinal Verde somente quando realmente estiver no local informado.',
      ] },
      { h: '5. Avaliações', p: [
        'Você pode responder às avaliações com cordialidade. É proibido pedir notas em troca de vantagens, criar avaliações próprias ou pressionar Alunos a mudar a nota.',
      ] },
      { h: '6. Moderação', p: [
        'Podemos ocultar fotos e textos que violem esta Política e, em caso de reincidência, suspender o perfil. Você será informado e poderá corrigir o conteúdo.',
      ] },
    ],
  },

  // ───────────────────────── PENALIDADES DO PERSONAL ─────────────────────────
  {
    id: 'conduta-personal', publico: 'personal', titulo: 'Política de Ausências e Penalidades', resumo: 'O que acontece em cancelamentos, atrasos e faltas do profissional.',
    blocos: [
      { h: '1. Cancelamento pelo Profissional', p: [
        'Você pode cancelar um treino confirmado pelo app. O Aluno recebe 100% do valor. Cancelamentos com menos de 24 horas de antecedência contam como ocorrência.',
      ] },
      { h: '2. Atraso e ausência', p: [
        'Sem check-in até 15 minutos após o horário marcado, o treino é considerado não realizado por ausência do Profissional, com reembolso integral ao Aluno e registro de ocorrência.',
      ] },
      { h: '3. Medidas progressivas (janela de 90 dias)', p: [
        '1ª ocorrência: aviso no app.',
        '2ª ocorrência: perfil rebaixado nas buscas por 7 dias.',
        '3ª ocorrência: suspensão do perfil por 15 dias.',
        'Reincidência após suspensão: encerramento do contrato.',
      ] },
      { h: '4. Justificativas', p: [
        'Situações de força maior comprovadas (problema de saúde, acidente, emergência familiar) podem ser justificadas pelo suporte em até 48 horas, com documento, e não contam como ocorrência.',
      ] },
      { h: '5. Condutas graves', p: [
        'Assédio, discriminação, violência, fraude ou exercício irregular da profissão levam ao encerramento imediato do contrato, retenção de repasses em disputa e comunicação às autoridades e ao CREF, quando cabível.',
      ] },
    ],
  },

  // ───────────────────────── TERMOS DE USO ─────────────────────────
  {
    id: 'termos', publico: 'todos', titulo: 'Termos Gerais de Uso', resumo: 'Regras que valem para todos que usam o Personal Prime.',
    blocos: [
      { h: '1. Aceitação', p: [
        `Estes Termos de Uso regulam o acesso e o uso do aplicativo ${C.marca}, operado por ${empresa} ("Personal Prime", "nós").`,
        'Ao criar uma conta ou usar o aplicativo, você declara que leu, entendeu e concorda com estes Termos, com a Política de Privacidade, com a Política de Cancelamento e Reembolso e com as Diretrizes da Comunidade. Se não concordar, não utilize o serviço.',
        'Personal trainers também se sujeitam aos Termos do Personal Trainer e à Política de Pagamentos e Repasses.',
      ] },
      { h: '2. O que é o Personal Prime', p: [
        'O Personal Prime é uma plataforma de intermediação que conecta pessoas interessadas em treinar ("Alunos") a profissionais de Educação Física ("Personal Trainers"). Oferecemos busca, agendamento, pagamento, comunicação e ferramentas de segurança.',
        'O Personal Prime não presta serviços de treinamento físico, não emprega os Personal Trainers e não interfere na metodologia, prescrição ou condução dos treinos, que são de responsabilidade técnica exclusiva do profissional, nos termos da Lei nº 9.696/1998.',
      ] },
      { h: '3. Elegibilidade e cadastro', p: [
        'O uso é permitido apenas a maiores de 18 anos, plenamente capazes. Ao se cadastrar, você garante que as informações fornecidas são verdadeiras, completas e atualizadas, e se compromete a mantê-las assim.',
        'Cada pessoa pode manter apenas uma conta. A conta é pessoal e intransferível. Você é responsável pela guarda da sua senha e por toda atividade realizada na sua conta. Avise-nos imediatamente em caso de uso não autorizado.',
        'Podemos solicitar verificação de identidade, do telefone (código por SMS) e, no caso de Personal Trainers, do registro no Conselho Regional de Educação Física (CREF).',
      ] },
      { h: '4. Agendamento', p: [
        'O Aluno escolhe o Personal Trainer, a data, o horário, o local e o número de participantes (até 4). O horário fica reservado por 15 minutos aguardando o pagamento. Sem pagamento confirmado nesse prazo, a reserva expira automaticamente e o horário é liberado.',
        'Após a confirmação do pagamento, o agendamento é confirmado para ambas as partes e o chat entre Aluno e Personal Trainer é liberado.',
        'O início do treino exige check-in por geolocalização de ambas as partes a até 50 metros do ponto combinado, salvo treinos online.',
      ] },
      { h: '5. Preços e pagamento', p: [
        'O preço por hora é definido pelo Personal Trainer e exibido antes da contratação, já com todos os valores que o Aluno pagará. O pagamento é feito via Pix, processado por instituição de pagamento parceira (Mercado Pago).',
        'Do valor pago, 85% é repassado ao Personal Trainer e 15% corresponde à remuneração da plataforma. Os detalhes estão na Política de Pagamentos e Repasses.',
        'É proibido combinar ou realizar pagamentos por fora da plataforma para treinos iniciados por meio dela. Pagamentos externos não contam com nossa proteção, reembolso ou ferramentas de segurança.',
      ] },
      { h: '6. Avaliações', p: [
        'Após cada treino concluído, o Aluno pode avaliar o Personal Trainer uma única vez, com nota de 1 a 5 e comentário opcional. As avaliações devem refletir a experiência real.',
        'Removemos avaliações falsas, ofensivas, discriminatórias, com dados pessoais de terceiros ou que violem as Diretrizes da Comunidade. Não removemos avaliações apenas por serem negativas.',
      ] },
      { h: '7. Condutas proibidas', p: [
        'Usar a plataforma para fins ilegais; assediar, ameaçar, discriminar ou constranger qualquer pessoa; fornecer dados falsos ou se passar por outra pessoa; manipular avaliações; desviar pagamentos; coletar dados de outros usuários; tentar acessar áreas restritas, explorar falhas ou sobrecarregar o sistema; usar robôs ou automações não autorizadas; publicar conteúdo ilícito, sexual, violento ou que viole direitos de terceiros.',
      ] },
      { h: '8. Saúde e riscos da atividade física', p: [
        'A prática de exercícios envolve riscos inerentes, incluindo lesões. Recomendamos avaliação médica antes de iniciar qualquer programa de treino. O Aluno deve informar ao Personal Trainer, antes do treino, condições de saúde, lesões, uso de medicamentos e limitações.',
        'O Personal Trainer é o único responsável técnico pela prescrição e condução do treino. O Personal Prime não se responsabiliza por danos decorrentes da execução dos exercícios, sem prejuízo dos direitos do consumidor previstos em lei.',
      ] },
      { h: '9. Ferramentas de segurança', p: [
        'Disponibilizamos check-in por GPS, botão SOS (pressione e segure por 1,2 segundo), compartilhamento temporário de localização com o contato de emergência, Sinal Verde e canal de denúncias. Essas ferramentas auxiliam, mas não substituem os serviços públicos de emergência. Em situação de risco, ligue 190 (Polícia) ou 192 (SAMU).',
      ] },
      { h: '10. Suspensão e encerramento', p: [
        'Podemos advertir, suspender ou encerrar contas, de forma temporária ou definitiva, em caso de violação destes Termos, denúncias procedentes, fraude, risco à segurança de outros usuários, ausências reiteradas ou determinação legal. Sempre que possível, informaremos o motivo e daremos oportunidade de defesa.',
        'Você pode encerrar sua conta a qualquer momento em Perfil → Privacidade e dados → Excluir minha conta, desde que não haja treinos em aberto.',
      ] },
      { h: '11. Propriedade intelectual', p: [
        'A marca, o logotipo, o software, o design e os conteúdos do Personal Prime são protegidos por lei e pertencem a nós ou a nossos licenciantes. Você recebe uma licença limitada, pessoal, revogável e não exclusiva para usar o aplicativo conforme estes Termos.',
        'Ao enviar fotos, textos e avaliações, você nos concede licença gratuita e não exclusiva para exibi-los na plataforma enquanto sua conta existir, para a finalidade de operação do serviço.',
      ] },
      { h: '12. Limitação de responsabilidade', p: [
        'Empregamos esforços razoáveis para manter o aplicativo disponível e seguro, mas não garantimos funcionamento ininterrupto ou livre de erros. Não respondemos por atos de usuários, falhas de redes de terceiros, caso fortuito ou força maior, ressalvadas as hipóteses de responsabilidade previstas no Código de Defesa do Consumidor.',
      ] },
      { h: '13. Alterações', p: [
        'Podemos atualizar estes Termos para refletir mudanças legais ou do serviço. Alterações relevantes serão comunicadas no aplicativo com antecedência mínima de 15 dias. O uso continuado após a vigência significa concordância com a nova versão.',
      ] },
      { h: '14. Lei aplicável e foro', p: [
        `Estes Termos são regidos pelas leis brasileiras. Para Alunos consumidores, fica eleito o foro do domicílio do consumidor. Nos demais casos, o foro da comarca de ${C.foro}.`,
        `Atendimento: ${C.email_suporte}.`,
      ] },
    ],
  },

  // ───────────────────────── PRIVACIDADE ─────────────────────────
  {
    id: 'privacidade', publico: 'todos', titulo: 'Política de Privacidade', resumo: 'Quais dados tratamos, por quê, com quem compartilhamos, por quanto tempo e como exercer seus direitos (LGPD).',
    blocos: [
      { h: '1. Quem é o controlador', p: [
        `O controlador dos seus dados pessoais é ${empresa}. Encarregado pelo tratamento de dados (DPO): ${C.encarregado}, contato ${C.email_privacidade}.`,
        'Esta Política segue a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 – LGPD) e o Marco Civil da Internet (Lei nº 12.965/2014).',
      ] },
      { h: '2. Dados que coletamos', p: [
        'Dados de cadastro: nome, e-mail, telefone celular, data de nascimento, senha (armazenada apenas em forma criptografada irreversível) e contato de emergência (nome e telefone).',
        'Dados profissionais (Personal Trainers): número do CREF, especialidades, biografia, preço por hora, fotos de perfil e de galeria, bairro de atuação.',
        'Dados de uso do serviço: agendamentos, horários, locais de treino, mensagens trocadas no chat, avaliações, denúncias, acionamentos de SOS e registros de check-in.',
        'Dados de localização: coletados somente com a sua permissão e apenas com o aplicativo em uso, para mostrar personals próximos, validar o check-in (raio de 50 m), acionar o SOS e compartilhar a localização durante o treino. Não fazemos rastreamento contínuo em segundo plano.',
        'Dados de pagamento: valor, status e identificador da transação Pix. Não coletamos nem armazenamos dados bancários ou de cartão; o pagamento é processado pelo Mercado Pago.',
        'Dados técnicos: endereço IP, data e hora de acesso, modelo e sistema do dispositivo, versão do aplicativo e registros de erro.',
      ] },
      { h: '3. Dados sensíveis', p: [
        'Não solicitamos dados de saúde. Caso você opte por compartilhar informações de saúde com o Personal Trainer pelo chat, elas serão tratadas apenas para a execução segura do treino, com base no art. 11, II, "d" e "e" da LGPD, e protegidas com as mesmas medidas de segurança.',
      ] },
      { h: '4. Para que usamos e bases legais', p: [
        'Execução de contrato (art. 7º, V): criar e manter sua conta, agendar treinos, processar pagamentos e repasses, liberar o chat e prestar suporte.',
        'Proteção da vida e da incolumidade física (art. 7º, VII): check-in, SOS, compartilhamento de localização com seu contato de emergência e resposta a denúncias.',
        'Legítimo interesse (art. 7º, IX): prevenção a fraudes, segurança da plataforma, melhoria do serviço e estatísticas agregadas, sempre respeitando suas expectativas e direitos.',
        'Cumprimento de obrigação legal (art. 7º, II): guarda de registros de acesso, documentos fiscais e atendimento a ordens de autoridades.',
        'Consentimento (art. 7º, I): acesso à localização, câmera e galeria, e comunicações de marketing, que você pode revogar a qualquer momento.',
      ] },
      { h: '5. Com quem compartilhamos', p: [
        'Entre usuários: o Aluno vê nome, foto, CREF, especialidades, avaliações e bairro do Personal Trainer; após o pagamento, ambos veem o nome, a foto, o local combinado e as mensagens do agendamento. Telefones não são exibidos.',
        'Contato de emergência: recebe sua localização somente quando você aciona o SOS ou inicia o compartilhamento de localização.',
        'Operadores contratados, sob contrato e apenas para as finalidades descritas: Supabase (hospedagem, banco de dados e autenticação), Mercado Pago (processamento de Pix), provedor de SMS (verificação de telefone) e provedor de mapas (Google Maps no Android, Apple Maps no iOS).',
        'Autoridades: quando houver ordem judicial, requisição legal ou necessidade de proteger direitos e a segurança de usuários.',
        'Não vendemos, alugamos ou comercializamos seus dados pessoais.',
      ] },
      { h: '6. Transferência internacional', p: [
        'Alguns operadores podem armazenar dados em servidores fora do Brasil. Nesses casos, adotamos as salvaguardas do art. 33 da LGPD, como cláusulas contratuais específicas e contratação de fornecedores com padrões de proteção compatíveis.',
      ] },
      { h: '7. Por quanto tempo guardamos', p: [
        'Dados da conta: enquanto ela estiver ativa.',
        'Registros de acesso à aplicação: 6 meses, conforme o art. 15 do Marco Civil da Internet.',
        'Registros de agendamentos e pagamentos: até 5 anos após o treino, para cumprimento de obrigações fiscais e defesa em eventuais processos, em forma anonimizada após a exclusão da conta.',
        'Localização em tempo real: o link de compartilhamento expira em 4 horas; guardamos apenas a última posição enquanto o link estiver ativo.',
        'Após os prazos, os dados são eliminados ou anonimizados de forma irreversível.',
      ] },
      { h: '8. Seus direitos', p: [
        'Nos termos do art. 18 da LGPD, você pode: confirmar a existência de tratamento; acessar seus dados; corrigir dados incompletos ou desatualizados; solicitar anonimização, bloqueio ou eliminação de dados desnecessários ou excessivos; portabilidade; eliminação dos dados tratados com consentimento; saber com quem compartilhamos; ser informado sobre a possibilidade de não consentir; revogar o consentimento; e se opor a tratamento irregular.',
        'No aplicativo, em Perfil → Privacidade e dados, você pode exportar todos os seus dados em formato estruturado (JSON) e excluir sua conta a qualquer momento.',
        `Para os demais pedidos, escreva para ${C.email_privacidade}. Respondemos em até 15 dias. Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).`,
      ] },
      { h: '9. Exclusão da conta', p: [
        'Ao excluir a conta, seus dados de perfil são anonimizados, mensagens são substituídas por "[mensagem removida]", fotos e links de localização são apagados e o acesso é bloqueado. Registros financeiros e de agendamentos permanecem apenas de forma anonimizada pelos prazos legais.',
      ] },
      { h: '10. Crianças e adolescentes', p: [
        'O Personal Prime não é destinado a menores de 18 anos. Se identificarmos conta de menor, ela será encerrada e os dados eliminados.',
      ] },
      { h: '11. Segurança e incidentes', p: [
        'Adotamos medidas técnicas e administrativas descritas na Política de Segurança. Em caso de incidente que possa gerar risco ou dano relevante, comunicaremos os titulares afetados e a ANPD, conforme o art. 48 da LGPD.',
      ] },
      { h: '12. Atualizações', p: [
        'Esta Política pode ser atualizada. A versão vigente fica sempre disponível no aplicativo, com a data da última revisão. Mudanças relevantes serão comunicadas com antecedência.',
      ] },
    ],
  },

  // ───────────────────────── SEGURANÇA ─────────────────────────
  {
    id: 'seguranca', publico: 'todos', titulo: 'Política de Segurança', resumo: 'Como protegemos suas informações e a sua integridade antes, durante e depois do treino.',
    blocos: [
      { h: '1. Proteção dos dados', p: [
        'Criptografia em trânsito: todas as comunicações entre o aplicativo e os servidores usam HTTPS/TLS.',
        'Senhas: nunca são armazenadas em texto. A autenticação é gerenciada com hash seguro (bcrypt) e tokens de sessão de curta duração, renovados automaticamente.',
        'Controle de acesso no banco de dados: aplicamos Row Level Security em todas as tabelas. Cada usuário só consegue ler e alterar os próprios dados e os dos agendamentos de que participa.',
        'Regras críticas no servidor: reserva de horário, expiração em 15 minutos, check-in por raio de 50 m, divisão 85/15 e liberação do chat são executadas no servidor e não podem ser alteradas pelo aplicativo.',
        'Pagamentos: a confirmação só acontece depois que o servidor consulta diretamente a API do Mercado Pago; notificações não verificadas são ignoradas. Não armazenamos dados bancários.',
        'Acesso interno: restrito a pessoas autorizadas, com o mínimo de privilégios necessário e registro das operações.',
      ] },
      { h: '2. Segurança no treino', p: [
        'Verificação de telefone por SMS antes do primeiro agendamento.',
        'Validação do CREF de todos os Personal Trainers antes de aparecerem nas buscas.',
        'Check-in por GPS de ambas as partes no local combinado.',
        'Botão SOS: pressione e segure por 1,2 segundo para registrar o alerta e enviar ao seu contato de emergência uma mensagem com a sua localização.',
        'Compartilhamento de localização ao vivo com link que expira em 4 horas.',
        'Chat interno, sem exposição do seu número de telefone.',
        'Denúncia em dois toques, analisada pela nossa equipe.',
      ] },
      { h: '3. Boas práticas para você', p: [
        'Use uma senha forte e exclusiva para o Personal Prime. Nunca compartilhe códigos recebidos por SMS. Mantenha o aplicativo e o sistema do celular atualizados. Prefira locais públicos e movimentados nos primeiros treinos. Nunca pague fora da plataforma. Desconfie de pedidos de dados pessoais ou bancários pelo chat.',
      ] },
      { h: '4. Resposta a incidentes', p: [
        'Mantemos um procedimento de resposta a incidentes que inclui contenção, investigação, correção e comunicação aos afetados e à ANPD quando houver risco relevante.',
      ] },
      { h: '5. Divulgação responsável', p: [
        `Se você encontrou uma vulnerabilidade, escreva para ${C.email_seguranca} com a descrição e os passos para reproduzir. Não acesse dados de terceiros, não degrade o serviço e aguarde nossa resposta antes de divulgar. Não tomaremos medidas legais contra pesquisas de boa-fé que sigam estas regras.`,
      ] },
    ],
  },

  // ───────────────────────── CANCELAMENTO ─────────────────────────
  {
    id: 'cancelamento', publico: 'aluno', titulo: 'Cancelamento e Reembolso do Aluno', resumo: 'Prazos, percentuais devolvidos e como funciona o estorno.',
    blocos: [
      { h: '1. Reserva não paga', p: [
        'O horário fica reservado por 15 minutos. Sem pagamento, a reserva expira automaticamente, sem qualquer cobrança.',
      ] },
      { h: '2. Cancelamento pelo Aluno', p: [
        'Com 24 horas ou mais de antecedência: reembolso de 100% do valor pago.',
        'Entre 24 horas e 2 horas antes do início: reembolso de 50%. Os outros 50% remuneram o Personal Trainer pela reserva do horário.',
        'Com menos de 2 horas de antecedência ou não comparecimento do Aluno: sem reembolso.',
      ] },
      { h: '3. Cancelamento ou ausência do Personal Trainer', p: [
        'Se o Personal Trainer cancelar, a qualquer tempo, o Aluno recebe 100% do valor pago.',
        'Se o Personal Trainer não fizer check-in até 15 minutos após o horário marcado, o treino é considerado não realizado por ausência do profissional e o Aluno recebe 100% do valor.',
      ] },
      { h: '4. Problemas durante o treino', p: [
        'Se o treino não ocorrer como contratado por motivo atribuível ao Personal Trainer, ou em caso de denúncia procedente, o Aluno pode solicitar reembolso total ou parcial pelo suporte em até 7 dias. Analisamos cada caso e respondemos em até 5 dias úteis.',
      ] },
      { h: '5. Como o reembolso é feito', p: [
        'O valor é devolvido via Pix para a mesma conta de origem, em até 7 dias úteis após a confirmação do cancelamento. O andamento pode ser acompanhado nos detalhes do agendamento.',
      ] },
      { h: '6. Direito de arrependimento', p: [
        'Nos termos do art. 49 do Código de Defesa do Consumidor, o Aluno pode desistir da contratação em até 7 dias da compra, desde que o treino ainda não tenha sido realizado. Nesse caso, o reembolso é integral, prevalecendo sobre as regras do item 2.',
      ] },
    ],
  },

  // ───────────────────────── PAGAMENTOS ─────────────────────────
  {
    id: 'pagamentos', publico: 'personal', titulo: 'Pagamentos, Comissão e Repasses', resumo: 'Como o Pix funciona, a divisão 85/15 e quando o personal recebe.',
    blocos: [
      { h: '1. Meio de pagamento', p: [
        'Os treinos são pagos via Pix, gerado pelo Mercado Pago, instituição de pagamento autorizada pelo Banco Central. O código Pix tem validade de 15 minutos.',
      ] },
      { h: '2. Divisão do valor', p: [
        'De cada pagamento, 85% pertence ao Personal Trainer e 15% é a remuneração do Personal Prime pela intermediação, tecnologia, segurança e processamento. A divisão é calculada no servidor e exibida ao profissional antes do cadastro e em cada agendamento.',
        'Assim, um treino de R$ 100,00 gera R$ 85,00 para o Personal Trainer e R$ 15,00 para a plataforma.',
      ] },
      { h: '3. Repasse ao Personal Trainer', p: [
        'O valor do profissional fica disponível após a conclusão do treino, com check-in válido de ambas as partes, e é transferido para a conta cadastrada conforme o calendário de repasses exibido no aplicativo.',
        'Valores de treinos em disputa ficam retidos até a conclusão da análise.',
      ] },
      { h: '4. Reembolsos e estornos', p: [
        'Reembolsos seguem a Política de Cancelamento e Reembolso. Quando houver reembolso parcial, a parcela retida é dividida na mesma proporção de 85/15.',
      ] },
      { h: '5. Tributos e documentos fiscais', p: [
        'O Personal Prime emite documento fiscal referente à sua remuneração de intermediação. O Personal Trainer é responsável pelos tributos e documentos referentes aos serviços que presta.',
      ] },
      { h: '6. Fraude', p: [
        'Transações suspeitas podem ser bloqueadas para análise. Contas envolvidas em fraude são encerradas e os fatos comunicados às autoridades.',
      ] },
    ],
  },

  // ───────────────────────── COMUNIDADE ─────────────────────────
  {
    id: 'comunidade', publico: 'todos', titulo: 'Diretrizes da Comunidade', resumo: 'O comportamento esperado de alunos e personals para um ambiente seguro e respeitoso.',
    blocos: [
      { h: 'Respeito acima de tudo', p: [
        'Trate todas as pessoas com cordialidade. Não toleramos discriminação por raça, cor, etnia, religião, origem, gênero, orientação sexual, idade, deficiência, condição física ou corpo.',
      ] },
      { h: 'Tolerância zero com assédio', p: [
        'Comentários, toques, convites ou mensagens de cunho sexual não consentidos, perseguição, intimidação e exposição de terceiros resultam em banimento imediato e comunicação às autoridades quando cabível.',
      ] },
      { h: 'Honestidade', p: [
        'Use seu nome e fotos reais. Avalie apenas treinos que realizou e de forma sincera. Não prometa resultados que não pode garantir.',
      ] },
      { h: 'Segurança e pontualidade', p: [
        'Chegue no horário, faça o check-in e combine o local com clareza pelo chat. Avise com antecedência se não puder comparecer.',
      ] },
      { h: 'Como denunciar', p: [
        'Nos detalhes do agendamento ou do treino, toque em "Denunciar", escolha o motivo e descreva o ocorrido. Denúncias são confidenciais e analisadas pela equipe. Em emergência, use o SOS e acione 190 ou 192.',
      ] },
      { h: 'Consequências', p: [
        'Conforme a gravidade: advertência, remoção de conteúdo, suspensão temporária ou encerramento definitivo da conta.',
      ] },
    ],
  },

  // ───────────────────────── PERMISSÕES ─────────────────────────
  {
    id: 'permissoes', publico: 'todos', titulo: 'Permissões do Dispositivo', resumo: 'Para que o app pede localização, câmera, fotos e mensagens — e o que acontece se você negar.',
    blocos: [
      { h: 'Localização (somente com o app em uso)', p: [
        'Usada para mostrar personals próximos e distâncias, validar o check-in no local do treino, ativar o Sinal Verde e enviar sua posição no SOS e no compartilhamento ao vivo.',
        'Se negar: a busca usa uma referência padrão, mas o check-in e o SOS com localização não funcionam.',
      ] },
      { h: 'Câmera e galeria de fotos', p: [
        'Usadas apenas quando você escolhe tirar ou enviar uma foto de perfil ou da galeria profissional.',
        'Se negar: você continua usando o app sem foto.',
      ] },
      { h: 'Mensagens SMS', p: [
        'O app não lê suas mensagens. No SOS e no compartilhamento de localização, ele abre o aplicativo de mensagens do seu celular com o texto pronto para o seu contato de emergência; o envio é feito por você.',
      ] },
      { h: 'Armazenamento local', p: [
        'Guardamos no dispositivo apenas a sessão de login, de forma segura, e preferências do app. Não usamos cookies de publicidade nem rastreadores de terceiros.',
      ] },
      { h: 'Como alterar', p: [
        'Você pode mudar qualquer permissão nos Ajustes do celular, a qualquer momento.',
      ] },
    ],
  },
];

/** Contrato que cada perfil aceita ao entrar pela primeira vez. */
export const contratoDe = (role: 'aluno' | 'personal'): DocId => (role === 'aluno' ? 'contrato-aluno' : 'contrato-personal');
/** Documentos aceitos junto com o contrato. */
export const docsDoAceite = (role: 'aluno' | 'personal'): DocId[] =>
  role === 'aluno'
    ? ['contrato-aluno', 'termos', 'privacidade', 'cancelamento', 'saude-aluno', 'comunidade']
    : ['contrato-personal', 'termos', 'privacidade', 'pagamentos', 'divulgacao-personal', 'conduta-personal', 'comunidade'];
export const docsDoPublico = (pub: Publico) => DOCS.filter((d) => d.publico === pub);

export const getDoc = (id: string) => DOCS.find((d) => d.id === id);
export const docParaTexto = (d: Doc) =>
  `${d.titulo}\nVersão de ${VERSAO_DOCS}\n\n` + d.blocos.map((b) => `${b.h}\n${b.p.join('\n')}`).join('\n\n');
