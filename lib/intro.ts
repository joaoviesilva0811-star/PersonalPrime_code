import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE = 'pp:intro:v1';

export async function introVista(): Promise<boolean> {
  try { return (await AsyncStorage.getItem(CHAVE)) === '1'; } catch { return true; }
}
export async function marcarIntroVista(): Promise<void> {
  try { await AsyncStorage.setItem(CHAVE, '1'); } catch { /* sem armazenamento: mostra de novo na próxima vez */ }
}
