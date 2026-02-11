# Sport-Izar (Netlify + Firestore)

Webapp prenotazioni online con:
- Login Nome + Cognome + PIN
- 1 prenotazione al giorno
- Capienza e posti rimanenti per fascia
- Backend serverless con Netlify Functions
- Database su Firebase Firestore

## 1) Cosa ti serve
- Progetto Firebase con Firestore attivo (Versione Standard)
- Service Account JSON (Firebase → Project settings → Service accounts → Generate new private key)
- Account GitHub e Netlify

## 2) Variabili ambiente su Netlify
Site settings → Environment variables:

- FIREBASE_SERVICE_ACCOUNT = **contenuto JSON completo** del service account
- FIREBASE_PROJECT_ID = id progetto Firebase (es. sport-izar-xxxxx)
- SEED_KEY = una chiave a piacere (es. `mago5489-seed`)

## 3) Deploy su Netlify
- Importa questo repo da GitHub su Netlify
- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions` (già in netlify.toml)

## 4) Inizializzazione dati (una volta)
Dopo il deploy, apri nel browser (sostituisci YOUR_SITE e la chiave):

- Seed utenti:
  `https://YOUR_SITE/.netlify/functions/seed_users?key=SEED_KEY`

- Seed slot:
  `https://YOUR_SITE/.netlify/functions/seed_slots?key=SEED_KEY`

Poi puoi anche rimuovere SEED_KEY o disabilitare le funzioni seed.

## 5) Login
- Nome, Cognome, PIN
- PIN nel CSV è `Corso27!` per tutti (admin incluso)

## Note
- Il CSV utenti è in `data/users.csv`. Puoi aggiornarlo e rilanciare seed_users.
