import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useSegments } from 'expo-router';
import { AppTabs } from '@/components/ui/TabBar';
import { SinalVerdeSheet } from '@/components/personal/SinalVerdeSheet';
import { useSinalVerdeTracking } from '@/hooks/useSinalVerdeTracking';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';
import { useSinal } from '@/store/sinalStore';

export default function Tabs() {
  const { aberta, ativo, local, emAnalise, abrir, fechar, salvar, sincronizar } = useSinal();
  useSinalVerdeTracking(!!ativo);
  // o painel já carrega o estado; entrando direto por outra aba, quem busca é a barra
  const segs = useSegments() as string[];
  const noPainel = useRef(false);
  noPainel.current = segs[2] === 'dashboard';
  const id = useAuth((s) => s.user?.id);
  useEffect(() => {
    sincronizar(null);
    if (id && !noPainel.current) api.meuPersonal().then(sincronizar).catch(() => {});
  }, [id, sincronizar]);
  return (
    <View style={{ flex: 1 }}>
      <AppTabs
        tabs={[
          { name: 'dashboard', title: 'Painel', icon: 'bar-chart-2' },
          { name: 'agenda', title: 'Agenda', icon: 'calendar' },
          { name: 'carteira', title: 'Carteira', icon: 'wallet' },
          { name: 'minha-conta', title: 'Conta', icon: 'user' },
        ]}
        centro={{ title: 'Sinal Verde', icon: 'radio', aceso: !!ativo, pulsar: !!ativo, onPress: abrir, rotulo: ativo ? 'Sinal Verde ligado. Mudar ou desligar' : 'Ligar o Sinal Verde' }}
      />
      <SinalVerdeSheet visible={aberta} onClose={fechar} ativo={!!ativo} emAnalise={emAnalise} local={local ?? ''} onSave={salvar} />
    </View>
  );
}
