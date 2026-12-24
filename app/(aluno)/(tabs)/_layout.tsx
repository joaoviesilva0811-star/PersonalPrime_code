import { useEffect } from 'react';
import { AppTabs } from '@/components/ui/TabBar';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';
import { useJornada } from '@/store/jornadaStore';

export default function Tabs() {
  const id = useAuth((s) => s.user?.id);
  const etapa = useJornada((s) => s.etapa);
  const carregar = useJornada((s) => s.carregar);
  const limpar = useJornada((s) => s.limpar);
  // outra conta no mesmo aparelho começa do zero
  useEffect(() => { limpar(); carregar(); return api.subscribeMeusTreinos(() => { carregar(); }); }, [id, carregar, limpar]);
  return (
    <AppTabs
      tabs={[
        { name: 'busca', title: 'Início', icon: 'home' },
        { name: 'mapa', title: 'Mapa', icon: 'map' },
        { name: 'meus-treinos', title: 'Treinos', icon: 'stopwatch' },
        { name: 'perfil', title: 'Perfil', icon: 'user' },
      ]}
      centro={{ name: 'treinar', title: 'Treinar', icon: 'barbell', aceso: true, pulsar: etapa === 'nenhuma', quietoEm: 'busca', rotulo: 'Treinar: achar um personal e marcar' }}
    />
  );
}
