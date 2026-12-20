# BAARA AI – installer en 6 étapes
1. Créez un compte gratuit sur github.com et un dépôt public « baara-ai ». Envoyez-y tout ce dossier.
2. Dans App.js, remplacez VOTRE_COMPTE par votre nom GitHub (ligne JOBS_URL).
3. GitHub > onglet Actions > « collecte » > Run workflow. Le collecteur met jobs.json à jour toutes les 3 h.
4. Créez un compte gratuit sur expo.dev. Sur un ordinateur (Node.js installé) :
   npm install -g eas-cli
   npm install
   npx expo install --fix
   eas login
   eas build -p android --profile apk
5. À la fin, Expo donne un lien : téléchargez l'APK sur le téléphone et installez-le (autoriser « sources inconnues »).
6. Play Store : eas build -p android --profile playstore, puis envoi du .aab sur Google Play Console (25 $ une fois).
Notifications : l'app vérifie les nouvelles offres en arrière-plan (environ toutes les 3 h) et vous prévient.
IMPORTANT : adaptez le sélecteur de collector/collect.py à la vraie page de chaque site.
