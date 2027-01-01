# Outils de mots de passe

Depuis le tableau de bord, ouvrir **Outils de mots de passe**. La route /tools utilise la protection existante du layout. Le formulaire du coffre utilise le même indicateur. Générer remplace le brouillon du mot de passe. Seul le bouton d’enregistrement du coffre persiste la modification.

## Fonctionnement

- generatePassword(options) utilise expo-crypto en mode asynchrone. Longueur 8 à 64. Chaque groupe actif apparaît au moins une fois. Les octets hors du dernier intervalle complet sont rejetés pour éviter le biais du modulo.
- scorePassword(value) renvoie score (0 à 4), label et feedback. Cette estimation locale repose sur la longueur, les répétitions, les suites et quelques mots courants. Elle ne garantit pas la sécurité.
- checkBreach(value) envoie uniquement les cinq premiers caractères hexadécimaux de l’empreinte SHA-1 à Pwned Passwords après un appui explicite. La comparaison du suffixe reste locale. En cas d’échec le résultat reste inconnu. Le service externe voit le préfixe et les métadonnées réseau.
- Quitter la page ou passer en arrière-plan efface son état. Une copie volontaire peut rester dans le presse-papiers du système. Aucun mot de passe ne transite dans les paramètres de navigation.

## Vérifications

Exécuter node --test tests/password-tools.test.cjs puis npm run lint et npx tsc --noEmit. Démarrer Expo avec npm start.
Sur téléphone, employer des données fictives. Tester le retour au tableau de bord, les bornes 8 et 64, le refus sans groupe actif, la saisie hors ligne, l’annulation d’une vérification, le masquage en arrière-plan, la génération dans le coffre déverrouillé et l’annulation sans enregistrement.
