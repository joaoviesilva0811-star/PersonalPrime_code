import { View } from 'react-native';
import { AppTabs } from '@/components/ui/TabBar';
import { SinalVerdeSheet } from '@/components/personal/SinalVerdeSheet';
import { useSinalVerdeTracking } from '@/hooks/useSinalVerdeTracking';
import { useSinal } from '@/store/sinalStore';

export default function Tabs() {
  const { aberta, ativo, local, abrir, fechar, salvar } = useSinal();
  useSinalVerdeTracking(!!ativo);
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
      <SinalVerdeSheet visible={aberta} onClose={fechar} ativo={!!ativo} local={local ?? ''} onSave={salvar} />
    </View>
  );
}
