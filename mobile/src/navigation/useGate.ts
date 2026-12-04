import { Alert } from 'react-native';
import { useApp } from '../state/AppContext';
import { useNav } from './Router';

/** Exécute l'action si la personne est inscrite, sinon propose de finaliser l'inscription. */
export function useGate() {
  const { user } = useApp();
  const nav = useNav();
  return (action: () => void) => {
    if (user) return action();
    Alert.alert('Inscription requise', 'Finalisez votre inscription pour continuer.', [
      { text: 'Plus tard', style: 'cancel' },
      { text: 'S’inscrire', onPress: () => nav.push({ name: 'register' }) },
    ]);
  };
}
