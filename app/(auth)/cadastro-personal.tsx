import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { InlineAlert, PasswordStrengthMeter, StepIndicator, TagInput, Title } from '@/components/ui/Common';
import { colors, fonts } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { formatarTelefone, senhaForte, validarCREF, validarEmail, validarTelefoneBR } from '@/lib/rules';
import { ESPECIALIDADES } from '@/lib/modalidades';
import { avisar } from '@/components/ui/Dialogo';

export default function CadastroPersonal() {
  const signUp = useAuth((s) => s.signUp);
  const [passo, setPasso] = useState(0);
  const [f, setF] = useState({ nome: '', email: '', senha: '', telefone: '', cref: '', preco: '', bio: '', ne: '', te: '' });
  const [tags, setTags] = useState<string[]>([]);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const avancar = () => {
    setErro('');
    if (passo === 0) {
      if (f.nome.trim().split(' ').length < 2) return setErro('Informe nome e sobrenome.');
      if (!validarEmail(f.email)) return setErro('E-mail inválido.');
      if (!senhaForte(f.senha).ok) return setErro('A senha precisa de 8+ caracteres, maiúscula, número e símbolo.');
      if (!validarTelefoneBR(f.telefone)) return setErro('Telefone inválido.');
    }
    if (passo === 1) {
      if (!validarCREF(f.cref)) return setErro('CREF inválido. Formato: 012345-G/SP');
      if (tags.length === 0) return setErro('Adicione ao menos uma especialidade.');
      const p = Number(f.preco.replace(',', '.'));
      if (!p || p < 30 || p > 1000) return setErro('Informe o preço/hora entre R$ 30 e R$ 1.000.');
      if (f.bio.trim().length < 30) return setErro('Conte um pouco mais na bio (mín. 30 caracteres).');
    }
    setPasso((p) => p + 1);
  };

  const enviar = async () => {
    setErro('');
    if (!f.ne.trim() || !validarTelefoneBR(f.te)) return setErro('Contato de emergência é obrigatório para personals.');
    setBusy(true);
    try {
      const logado = await signUp({ role: 'personal', nome: f.nome.trim(), email: f.email, senha: f.senha, telefone: f.telefone, cref: f.cref.toUpperCase(), especialidades: tags, preco_hora: Number(f.preco.replace(',', '.')), bio: f.bio.trim(), nome_emergencia: f.ne, telefone_emergencia: f.te });
      if (!logado) { setErro(''); avisar('Confirme seu e-mail', 'Enviamos um link de confirmação. Depois de confirmar, entre com sua senha para verificar o telefone.', 'mail'); return router.replace('/(auth)/login'); }
      router.replace('/contrato');
    } catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Screen>
      <Pressable onPress={() => (passo ? setPasso(passo - 1) : router.back())} hitSlop={12} style={{ marginBottom: 16 }}><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
      <StepIndicator total={3} atual={passo} labels={['Seus dados', 'Perfil profissional', 'Segurança']} />
      {!!erro && <InlineAlert>{erro}</InlineAlert>}

      {passo === 0 && (<>
        <Title sub="Vamos começar pelo básico.">Cadastro de personal</Title>
        <Input label="Nome completo" icon="user" value={f.nome} onChangeText={up('nome')} autoCapitalize="words" />
        <Input label="E-mail" icon="mail" value={f.email} onChangeText={up('email')} autoCapitalize="none" keyboardType="email-address" />
        <Input label="Senha" icon="lock" value={f.senha} onChangeText={up('senha')} secureTextEntry />
        <PasswordStrengthMeter senha={f.senha} />
        <Input label="Telefone" icon="phone" value={f.telefone} onChangeText={(t) => up('telefone')(formatarTelefone(t))} keyboardType="phone-pad" />
      </>)}

      {passo === 1 && (<>
        <Title sub="Só aparece no catálogo quem tem CREF validado.">Perfil profissional</Title>
        <Input label="CREF" icon="award" value={f.cref} onChangeText={(t) => up('cref')(t.toUpperCase())} autoCapitalize="characters" placeholder="012345-G/SP" />
        <TagInput tags={tags} onChange={setTags} sugestoes={ESPECIALIDADES} />
        <Input label="Preço por hora (R$)" icon="dollar-sign" value={f.preco} onChangeText={up('preco')} keyboardType="decimal-pad" placeholder="120" />
        <Input label="Bio / apresentação" icon="edit-3" value={f.bio} onChangeText={up('bio')} multiline placeholder="Fale da sua experiência e do seu método…" />
      </>)}

      {passo === 2 && (<>
        <Title sub="Pessoa de confiança que será avisada em caso de SOS durante um treino.">Contato de emergência</Title>
        <Input label="Nome do contato" icon="heart" value={f.ne} onChangeText={up('ne')} />
        <Input label="Telefone do contato" icon="phone-call" value={f.te} onChangeText={(t) => up('te')(formatarTelefone(t))} keyboardType="phone-pad" />
        <InlineAlert kind="info">Seu CREF será conferido pela nossa equipe. Enquanto isso, seu perfil fica em análise.</InlineAlert>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, marginBottom: 14 }}>Na próxima etapa você lê e aceita o Contrato de Parceria do Personal Trainer antes de acessar o app.</Text>
      </>)}

      <Button title={passo < 2 ? 'Continuar' : 'Criar conta'} onPress={passo < 2 ? avancar : enviar} loading={busy} />
    </Screen>
  );
}
