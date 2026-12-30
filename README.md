# CyberGuard

Base Expo de développement pour la partie Yahya : authentification, navigation protégée et intégrations temporaires.

## Structure

- `src/auth/authService.ts` : inscription, connexion, déconnexion et restauration de session.
- `src/auth/AuthContext.tsx` : état global de session, requêtes en attente et expiration d’inactivité.
- `src/auth/authValidation.ts` : validation e-mail, mot de passe et confirmation.
- `src/app/` : écrans Expo Router et protection des routes.
- `src/integrations/vaultService.ts` : interface temporaire compatible avec le coffre-fort de Reda.
- `src/integrations/themeProvider.ts` : interface temporaire compatible avec le thème de Mounir.
- `src/integrations/inactivityPolicy.ts` : stockage et application du délai d’inactivité.

## Authentification locale de démonstration

Le service utilise actuellement AsyncStorage pour les comptes de démonstration et SecureStore pour la session. Cette implémentation est destinée à l’intégration frontend. Le remplacement doit conserver les méthodes `register`, `login`, `logout` et `restoreSession`.

Les mots de passe sont hachés avec Expo Crypto et un sel aléatoire. Ils ne sont pas stockés en clair.

## Contraintes d’intégration

- Remplacer `TemporaryVaultSessionService` par l’adaptation du service de Reda sans modifier les écrans.
- Remplacer `TemporaryThemeProvider` par l’adaptation du Theme Provider de Mounir.
- La déconnexion verrouille, termine puis nettoie la session du coffre-fort.
- Le paramètre d’inactivité est enregistré localement et relance le verrouillage de session.
- Aucun module biométrique n’est utilisé.

## Commandes

```powershell
npm install
npx expo start
npx tsc --noEmit
npx expo-doctor
```

## Scénarios d’acceptation

1. Créer un compte puis fermer/redémarrer l’application : le dashboard doit s’ouvrir.
2. Supprimer ou faire expirer la session : la navigation doit revenir à `/login`.
3. Se déconnecter : le coffre-fort temporaire doit être verrouillé et ses données effacées.
4. Après déconnexion, utiliser le retour : `/dashboard` doit rediriger vers `/login`.
