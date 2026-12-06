import { AppTabs } from '@/components/ui/TabBar';

export default function Tabs() {
  return (
    <AppTabs
      tabs={[
        { name: 'busca', title: 'Início', icon: 'home' },
        { name: 'mapa', title: 'Mapa', icon: 'map' },
        { name: 'meus-treinos', title: 'Treinos', icon: 'stopwatch' },
        { name: 'perfil', title: 'Perfil', icon: 'user' },
      ]}
    />
  );
}
