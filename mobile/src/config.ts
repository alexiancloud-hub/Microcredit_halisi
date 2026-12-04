// Adresse du backend. Définie dans .env (EXPO_PUBLIC_API_URL), jamais de clé secrète ici.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.1.10:8000').replace(/\/$/, '');
export const API_BASE = `${API_URL}/api/v1`;
export const REQUEST_TIMEOUT_MS = 20000;
