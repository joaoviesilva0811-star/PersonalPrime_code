import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Chip, Empty, InlineAlert, Segmentos, Sheet, Title } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Icon, type IconName } from '@/components/ui/Icon';
import { CardSkeleton, CountUp, Reveal, Tap } from '@/components/ui/Motion';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { accents, colors, fonts, glass, kicker, radius, tipo, vidro } from '@/theme/colors';
import { CartaoDestaque, Sheen } from '@/components/ui/Glass';
import { api } from '@/lib/api';
import { brl, dataCurta, hhmm, quando } from '@/lib/format';
import { formatarCPF, validarChavePix, validarCPF, SAQUE_MINIMO } from '@/lib/rules';
import type { Carteira, ChavePixTipo, TipoLancamento } from '@/types';

const LANC: Record<TipoLancamento, { icon: IconName; titulo: string }> = {
  treino: { icon: 'check-circle', titulo: 'Treino liberado' },
  cancelamento: { icon: 'x-circle', titulo: 'Cancelamento tardio do aluno' },
  ausencia_aluno: { icon: 'user-x', titulo: 'Falta do aluno' },
  saque: { icon: 'send', titulo: 'Saque via Pix' },
  saque_devolvido: { icon: 'rotate-ccw', titulo: 'Saque devolvido' },
  ajuste: { icon: 'sliders', titulo: 'Ajuste' },
};

const TIPOS_CHAVE: { id: ChavePixTipo; label: string }[] = [
  { id: 'cpf', label: 'CPF' }, { id: 'email', label: 'E-mail' }, { id: 'telefone', label: 'Celular' }, { id: 'aleatoria', label: 'Aleatória' },
];

export default function CarteiraTela() {
  const [c, setC] = useState<Carteira | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [sheet, setSheet] = useState<'sacar' | 'dados' | null>(null);
  const [aba, setAba] = useState<'extrato' | 'saques'>('extrato');

  const carregar = useCallback(async () => {
    try { setErro(''); setC(await api.carteira()); } catch (e: any) { setErro(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  // vindo do painel ("Cadastrar chave Pix"), a folha já abre
  const { abrir } = useLocalSearchParams<{ abrir?: string }>();
  useEffect(() => {
    if (abrir !== 'dados' || !c) return;
    setSheet('dados');
    router.setParams({ abrir: undefined });
  }, [abrir, c]);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await carregar(); setRefreshing(false); }} />}>
      <Title objeto="moedas" sub="O aluno paga antes. Depois do treino, o valor cai aqui para você sacar.">Carteira</Title>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      {!!aviso && <InlineAlert kind="success">{aviso}</InlineAlert>}
      {!c ? <CardSkeleton n={2} /> : (<>
        <Reveal i={0}>
          <CartaoDestaque>
            <Text style={s.over}>Disponível para saque</Text>
            <CountUp value={c.disponivel} format={brl} style={s.saldo} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Icon name="check-circle" size={13} color={colors.mint} />
              <Text style={s.over2}>{c.treinos_mes} {c.treinos_mes === 1 ? 'treino' : 'treinos'} e {brl(c.recebido_mes)} recebidos neste mês</Text>
            </View>
            <Button
              title={c.recebimento ? 'Sacar via Pix' : 'Cadastrar chave Pix'}
              icon={c.recebimento ? 'send' : 'credit-card'}
              onPress={() => (c.recebimento ? setSheet('sacar') : setSheet('dados'))}
              disabled={c.disponivel < SAQUE_MINIMO && !!c.recebimento}
              style={{ marginTop: 18 }}
            />
            {c.disponivel < SAQUE_MINIMO && !!c.recebimento && <Text style={[s.over2, { textAlign: 'center', marginTop: 8 }]}>Saque a partir de {brl(SAQUE_MINIMO)}</Text>}
          </CartaoDestaque>
        </Reveal>

        <Reveal i={1}>
          <View style={s.trio}>
            <Bloco objeto="escudo" titulo="Guardado" valor={c.em_garantia} sub="treinos que ainda vão acontecer" />
            <Bloco objeto="cronometro" titulo="A liberar" valor={c.a_liberar} sub={c.proxima_liberacao ? `próxima ${quando(c.proxima_liberacao)}` : `em até ${c.liberacao_horas} h após o treino`} />
          </View>
          {c.em_analise > 0 && (
            <Tile cor="branco" style={s.analise}>
              <Objeto3D nome="lupa" size={62} style={{ margin: -4 }} />
              <View style={{ flex: 1 }}>
                <Text style={[s.blocoT, { marginTop: 0 }]}>Em análise</Text>
                <CountUp value={c.em_analise} format={brl} style={s.blocoV} />
                <Text style={s.blocoS}>Um aluno contou um problema. Respondemos em até 3 dias úteis.</Text>
              </View>
            </Tile>
          )}
          <View style={s.regra}>
            <Icon name="info" size={14} color={colors.textSecondary} style={{ marginTop: 1 }} />
            <Text style={s.regraT}>
              Você recebe 85% de cada treino. A liberação acontece quando o aluno confirma ou {c.liberacao_horas > 24 ? '48 h depois do fim nos seus 5 primeiros treinos (depois, 24 h)' : '24 h depois do fim'}. Saque mínimo de {brl(SAQUE_MINIMO)}.
            </Text>
          </View>
        </Reveal>

        {c.a_receber.length > 0 && (
          <Reveal i={2}>
            <Text style={s.secao}>A receber</Text>
            <View style={s.lista}>
              <Sheen radius={radius.lg - 1} />
              {c.a_receber.map((r, i) => (
                <Tap key={r.agendamento_id} onPress={() => router.push(`/(personal)/agendamento/${r.agendamento_id}`)} scaleTo={0.99} style={[s.item, i > 0 && s.itemB]}>
                  <AccentIcon name={r.em_analise ? 'alert-triangle' : r.status === 'concluido' || r.status === 'nao_compareceu' ? 'clock' : 'calendar'} cor={r.em_analise ? 'perigo' : 'branco'} size={36} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.itemT} numberOfLines={1}>{r.aluno_nome}</Text>
                    <Text style={s.itemS}>{r.em_analise ? 'Em análise' : r.liberar_em ? `Libera ${quando(r.liberar_em)}` : `Treino ${dataCurta(r.inicio)} às ${hhmm(r.inicio)}`}</Text>
                  </View>
                  <Text style={s.itemV}>{brl(r.valor)}</Text>
                </Tap>
              ))}
            </View>
          </Reveal>
        )}

        <Reveal i={3}>
          <Segmentos
            opcoes={[{ id: 'extrato', label: 'Extrato' }, { id: 'saques', label: `Saques${c.saques.length ? ` · ${c.saques.length}` : ''}` }]}
            valor={aba}
            onChange={setAba}
            style={{ marginTop: 28, marginBottom: 12 }}
          />
          {aba === 'extrato' ? (
            c.lancamentos.length === 0 ? <Empty objeto="moedas" title="Nenhuma movimentação ainda" text="Quando um treino for liberado, ele aparece aqui." /> : (
              <View style={s.lista}>
                <Sheen radius={radius.lg - 1} />
                {c.lancamentos.map((l, i) => {
                  const info = LANC[l.tipo] ?? LANC.ajuste;
                  const entrada = l.valor >= 0;
                  return (
                    <View key={l.id} style={[s.item, i > 0 && s.itemB]}>
                      <View style={s.lancIc}><Icon name={info.icon} size={16} color={entrada ? colors.mint : colors.textSecondary} /></View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={s.itemT} numberOfLines={1}>{l.descricao || info.titulo}</Text>
                        <Text style={s.itemS}>{dataCurta(l.criado_em)} · {hhmm(l.criado_em)}{l.bruto != null && l.taxa != null ? ` · ${brl(l.bruto)} − taxa ${brl(l.taxa)}` : ''}</Text>
                      </View>
                      <Text style={[s.itemV, { color: entrada ? colors.mint : colors.textPrimary }]}>{entrada ? '+' : '−'} {brl(Math.abs(l.valor))}</Text>
                    </View>
                  );
                })}
              </View>
            )
          ) : c.saques.length === 0 ? <Empty objeto="moedas" title="Nenhum saque ainda" text={`A partir de ${brl(SAQUE_MINIMO)} disponíveis você já pode sacar.`} /> : (
            <View style={s.lista}>
              <Sheen radius={radius.lg - 1} />
              {c.saques.map((q, i) => {
                const st = q.status === 'pago' ? { t: 'Pago', cor: colors.mint } : q.status === 'recusado' ? { t: 'Devolvido ao saldo', cor: accents.perigo } : { t: 'Em processamento', cor: colors.textSecondary };
                return (
                  <View key={q.id} style={[s.item, i > 0 && s.itemB]}>
                    <View style={s.lancIc}><Icon name="send" size={16} color={st.cor} /></View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={s.itemT}>{brl(q.valor)}</Text>
                      <Text style={s.itemS}>{dataCurta(q.solicitado_em)}{q.chave_pix_mascarada ? ` · ${q.chave_pix_mascarada}` : ''}</Text>
                    </View>
                    <Text style={[s.itemS, { color: st.cor, fontFamily: fonts.semi }]}>{st.t}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </Reveal>

        <Reveal i={4}>
          <Text style={s.secao}>Dados de recebimento</Text>
          <Tap onPress={() => setSheet('dados')} scaleTo={0.99} style={[s.lista, s.item]} accessibilityRole="button" accessibilityLabel="Editar dados de recebimento">
            <AccentIcon name="credit-card" cor={c.recebimento ? 'verde' : 'branco'} size={40} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              {c.recebimento ? (<>
                <Text style={s.itemT}>{c.recebimento.titular}</Text>
                <Text style={s.itemS}>CPF {c.recebimento.cpf} · chave {TIPOS_CHAVE.find((t) => t.id === c.recebimento!.chave_tipo)?.label.toLowerCase()} {c.recebimento.chave}</Text>
              </>) : (<>
                <Text style={s.itemT}>Cadastre sua chave Pix</Text>
                <Text style={s.itemS}>A conta precisa estar no seu CPF.</Text>
              </>)}
            </View>
            <Icon name="edit-3" size={17} color={colors.textSecondary} />
          </Tap>
        </Reveal>

        <SacarSheet visible={sheet === 'sacar'} onClose={() => setSheet(null)} c={c} onOk={async (v) => { setSheet(null); setAviso(`Saque de ${brl(v)} solicitado. O Pix cai na sua chave em até 2 dias úteis.`); await carregar(); }} />
        <DadosSheet visible={sheet === 'dados'} onClose={() => setSheet(null)} onOk={async () => { setSheet(null); setAviso('Dados de recebimento salvos.'); await carregar(); }} />
      </>)}
    </Screen>
  );
}

function Bloco({ objeto, titulo, valor, sub }: { objeto: Objeto; titulo: string; valor: number; sub: string }) {
  return (
    <Tile cor="branco" style={{ flex: 1, padding: 14 }}>
      <Objeto3D nome={objeto} size={56} style={{ marginLeft: -6, marginTop: -4 }} />
      <Text style={s.blocoT}>{titulo}</Text>
      <CountUp value={valor} format={brl} style={s.blocoV} />
      <Text style={s.blocoS}>{sub}</Text>
    </Tile>
  );
}

function SacarSheet({ visible, onClose, c, onOk }: { visible: boolean; onClose: () => void; c: Carteira; onOk: (v: number) => void }) {
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const valor = Number(txt.replace(/\./g, '').replace(',', '.')) || 0;
  const sugestoes = [50, 100, 200].filter((v) => v < c.disponivel);
  const sacar = async () => {
    if (valor < SAQUE_MINIMO) return setErro(`O saque mínimo é de ${brl(SAQUE_MINIMO)}.`);
    if (valor > c.disponivel) return setErro('O valor passa do seu saldo disponível.');
    setErro(''); setBusy(true);
    try { await api.solicitarSaque(valor); setTxt(''); onOk(valor); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Sacar via Pix">
      <Text style={s.sub}>Disponível: <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>{brl(c.disponivel)}</Text></Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="Valor do saque" icon="dollar-sign" value={txt} onChangeText={(t) => setTxt(t.replace(/[^\d,]/g, ''))} keyboardType="decimal-pad" placeholder="0,00" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {sugestoes.map((v) => <Chip key={v} label={brl(v).replace(',00', '')} active={valor === v} onPress={() => setTxt(String(v))} />)}
        <Chip label="Tudo" active={valor === c.disponivel} onPress={() => setTxt(c.disponivel.toFixed(2).replace('.', ','))} />
      </View>
      {c.recebimento && (
        <View style={[s.regra, { marginTop: 0, marginBottom: 16 }]}>
          <Icon name="send" size={14} color={colors.textSecondary} style={{ marginTop: 1 }} />
          <Text style={s.regraT}>Vai para {c.recebimento.titular}, chave {c.recebimento.chave}. Cai em até 2 dias úteis.</Text>
        </View>
      )}
      <Button title={valor ? `Sacar ${brl(valor)}` : 'Sacar'} icon="send" onPress={sacar} loading={busy} />
    </Sheet>
  );
}

function DadosSheet({ visible, onClose, onOk }: { visible: boolean; onClose: () => void; onOk: () => void }) {
  const [titular, setTitular] = useState('');
  const [cpf, setCpf] = useState('');
  const [tipo, setTipo] = useState<ChavePixTipo>('cpf');
  const [chave, setChave] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const salvar = async () => {
    const nome = titular.trim().replace(/\s+/g, ' ');
    if (nome.length < 5 || !nome.includes(' ')) return setErro('Informe o nome completo do titular da conta.');
    if (!validarCPF(cpf)) return setErro('CPF inválido.');
    const k = tipo === 'cpf' ? cpf : chave;
    const e = validarChavePix(tipo, k, cpf);
    if (e) return setErro(e);
    setErro(''); setBusy(true);
    try { await api.salvarRecebimento(nome, cpf.replace(/\D/g, ''), tipo, k.trim()); onOk(); } catch (x: any) { setErro(x.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Dados de recebimento">
      <Text style={[s.sub, { marginBottom: 12 }]}>A conta precisa estar no seu CPF. Por segurança, não aceitamos contas de terceiros.</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="Nome completo do titular" icon="user" value={titular} onChangeText={setTitular} autoComplete="name" />
      <Input label="CPF" icon="file-text" value={cpf} onChangeText={(t) => setCpf(formatarCPF(t))} keyboardType="number-pad" placeholder="000.000.000-00" />
      <Text style={s.rotulo}>Tipo de chave Pix</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {TIPOS_CHAVE.map((t) => <Chip key={t.id} label={t.label} active={tipo === t.id} onPress={() => setTipo(t.id)} />)}
      </View>
      {tipo !== 'cpf' && (
        <Input label="Chave Pix" icon="tag" value={chave} onChangeText={setChave} autoCapitalize="none"
          keyboardType={tipo === 'email' ? 'email-address' : tipo === 'telefone' ? 'phone-pad' : 'default'}
          placeholder={tipo === 'email' ? 'voce@exemplo.com' : tipo === 'telefone' ? '(11) 98888-7777' : '00000000-0000-0000-0000-000000000000'} />
      )}
      <Button title="Salvar" icon="check" onPress={salvar} loading={busy} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, marginTop: 4, marginBottom: 16 },
  over: { ...kicker, color: colors.textSecondary },
  over2: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5 },
  saldo: { color: colors.textPrimary, ...tipo.numero, fontSize: 40, letterSpacing: -1.5, marginTop: 8 },
  trio: { flexDirection: 'row', gap: 10, marginTop: 12 },
  analise: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, marginTop: 10 },
  blocoT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12.5, marginTop: 12 },
  blocoV: { color: colors.textPrimary, ...tipo.numero, fontSize: 20, letterSpacing: -0.6, marginTop: 2 },
  blocoS: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginTop: 4, lineHeight: 16 },
  regra: { flexDirection: 'row', gap: 8, marginTop: 14, padding: 12, borderRadius: radius.md, ...vidro },
  regraT: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, flex: 1 },
  secao: { color: colors.textPrimary, ...tipo.h3, marginTop: 28, marginBottom: 12 },
  lista: { ...vidro, borderRadius: radius.lg, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  itemB: { borderTopWidth: 1, borderTopColor: colors.border },
  itemT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  itemS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
  itemV: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, marginLeft: 8, fontVariant: ['tabular-nums'] },
  lancIc: { width: 36, height: 36, borderRadius: radius.sm - 1, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  rotulo: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12, marginBottom: 8, marginLeft: 4 },
});
