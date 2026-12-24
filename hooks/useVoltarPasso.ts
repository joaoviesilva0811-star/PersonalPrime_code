import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

/** Em telas por etapas, o "voltar" do Android volta uma etapa em vez de sair e perder o que foi preenchido. */
export function useVoltarPasso(passo: number, voltar: () => void) {
  useEffect(() => {
    if (Platform.OS !== 'android' || passo === 0) return;
    const s = BackHandler.addEventListener('hardwareBackPress', () => { voltar(); return true; });
    return () => s.remove();
  }, [passo, voltar]);
}
