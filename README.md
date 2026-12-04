le lien expo et video de demonstration sont dans 
# Halisi — application mobile de microcrédit (prototype)

Parcours : **splash → bienvenue → accueil → inscription (infos + selfie) → identité vérifiée → demande de crédit → évaluation du risque + conseils**, avec assistant, formations vidéo et profil.

```
halisi/
├── mobile/    React Native + TypeScript + Expo (conforme au guide du hackathon)
└── backend/   API Python (FastAPI + SQLite) avec simulateur des API Halisi
```

**Pourquoi Python pour le backend ?** Léger (machine peu puissante), rapide à écrire, adapté au scoring/IA, et c'est le langage que tu apprends. Aucune base lourde : SQLite suffit.

## 1. Lancer le backend

```bash
cd backend
./run.sh  

ou 

cd backend
python -m venv .venv
.venv/Scripts/activate
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv/Script/activate
pip install -r requirements.txt   
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload  


.venv/Script/activate 
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload   # crée le venv, installe, copie .env.example en .env, lance sur le port 8000
```

cd 
Test rapide : ouvre `http://IP_DE_TON_PC:8000/health` dans le navigateur du téléphone.
Tests unitaires (sans rien installer) : `python3 -m unittest discover -s tests -t . -v`

## 2. Lancer l'application

```bash
cd mobile
cp .env.example .env        # puis mets l'IP locale de ton PC : EXPO_PUBLIC_API_URL=http://192.168.x.x:8000
npm install
npx expo install --fix      # aligne les versions sur ton Expo Go
npx expo start              # scanne le QR code avec Expo Go
```
PC et téléphone doivent être sur le **même Wi-Fi**. Si Expo Go refuse la version du SDK :
`npx create-expo-app@latest halisi --template blank-typescript`, puis `npx expo install` des dépendances de `package.json`, et copie `App.tsx`, `index.ts`, `src/`, `assets/`.

## 3. Passer des API de test aux vraies API Halisi

Tout est isolé dans `backend/app/halisi/` :

| Fichier | Rôle |
|---|---|
| `base.py` | contrat commun (enrôlement visage, vérification, scoring) |
| `mock.py` + `mock_scoring.py` | simulateur actuel (`HALISI_MODE=mock`) |
| `live.py` | client réel : à adapter avec la doc (chemins, auth, champs JSON, repérés par `À ADAPTER`) |

Jour J : renseigne `HALISI_BASE_URL`, `HALISI_API_KEY` et les chemins dans `backend/.env`, passe `HALISI_MODE=live`, adapte `live.py`. Rien d'autre ne change. **Ne mets jamais de clé dans le code.**

## 4. Cas de test du guide (scénarios simulés)

Dans `backend/.env`, `HALISI_MOCK_SCENARIO=` :
`normal` · `timeout` (connexion interrompue) · `unexpected` (réponse inattendue) · `no_face` (photo inexploitable) · `mismatch` (visage différent).
Données manquantes : champs vides → messages d'erreur clairs. Coupure réseau côté téléphone : message « Connexion interrompue », rien n'est perdu.

## 5. À savoir

- Vérification **par le visage uniquement** (comme un Face ID), aucune carte d'identité.
- « Se connecter » = numéro + selfie vérifié par l'API biométrique.
- Montants fictifs. Mensualité : 8 %/an forfaitaire (250 000 FC sur 3 mois = 85 000 FC/mois).
- Vidéos : `mobile/src/data/sessions.ts` contient des vidéos d'exemple à remplacer par les vraies.
- Assistant : règles simples dans `backend/app/services/assistant.py` (remplaçable par un vrai modèle).
- Android en dehors d'Expo Go : le trafic HTTP non chiffré demandera HTTPS en production.
