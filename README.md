# Kauri — Gestion financière personnelle (Expo / React Native)

Application mobile (iOS, Android) et web responsive de gestion de finances personnelles construite avec **Expo SDK 58**, **React Native**, **Expo Router**, **SQLite (local-first)**, **Liquid Glass** (`expo-glass-effect` + `expo-blur`) et **saisie vocale hybride** (Gemini Multimodal + parseur local français hors-ligne).

> Devise par défaut : **FCFA (XOF)** — modifiable dans les réglages (`XOF`, `XAF`, `EUR`, `USD`, `CAD`, `MAD`, `CHF`).

## Fonctionnalités

- **Commande vocale hybride** : enregistrement micro (`expo-audio`) analysé par **Gemini 2.5 Flash** (multi-dépenses dans une seule phrase, dates relatives, matching exact catégories & comptes) avec **parseur local français déterministe** en secours hors-ligne (*« quinze mille »*, *« deux mille cinq cents »*, *« 5k »*, *« hier »*, *Wave*, *Orange Money*, *MTN*, *espèces*).
- **Saisie manuelle rapide** : mini-calculatrice sécurisée (`2500+1500`), incréments rapides adaptés à la devise, **pièces jointes photo de reçus** (`expo-image-picker`), duplication et suppression.
- **Multi-comptes / portefeuilles** : Espèces, Wave, Orange Money, Banque, Carte, Épargne — soldes recalculés en temps réel, virements inter-comptes et archivage.
- **Budgets mensuels & alertes** : plafonds par catégorie avec barres de progression (vert / ambre ≥ 80 % / rouge ≥ 100 %), reconduction du mois précédent et **notifications locales instantanées**.
- **Objectifs d'épargne** : cagnottes dédiées avec dépôts/retraits rapides et calcul du montant mensuel recommandé.
- **Opérations récurrentes** : loyer, abonnements, salaire avec rattrapage idempotent des échéances dues à l'ouverture.
- **Graphiques & score de santé financière** : répartition par catégorie (donut SVG), comparaison revenus/dépenses 6 mois, courbe d'évolution du solde et projection de fin de mois.
- **Notifications locales** : rappel quotidien personnalisable (heure configurable), alertes de dépassement budget et bouton de test intégré.
- **Sécurité & confidentialité** : 100 % local-first (aucun compte requis), clé Gemini stockée dans `expo-secure-store`, **verrouillage biométrique** (Face ID / Empreinte via `expo-local-authentication`) et **mode discret** (masquage des soldes).
- **Export & sauvegarde** : export CSV (compatible Excel FR), sauvegarde JSON complète et import par fichier (`expo-document-picker`).
- **UI/UX Liquid Glass & responsive** : `GlassView` natif sur iOS 26+, fallback `BlurView` translucide sur Android/Web, respect de *Reduce Transparency*, animations UI-thread Reanimated 4, et mise en page adaptative téléphone / tablette / desktop web (barre latérale en mode large).

## Démarrage rapide

```bash
npm install
npx expo start --go
```

Scannez le QR code avec **Expo Go** (Android ou iOS).

### Prévisualisation Web

```bash
npx expo start --web
```

Sur le web, un adaptateur local (`localStorage`) pré-rempli avec des exemples en FCFA permet de tester immédiatement toutes les vues, graphiques, budgets, objectifs et le parseur vocal texte.

### Activer l'analyse vocale IA (Gemini)

1. Ouvrez l'application → **Comptes → Réglages, Notifications & IA → Voix & IA (Gemini)**.
2. Collez votre clé API Gemini (stockée localement dans `expo-secure-store`, jamais incluse dans le code).
3. Appuyez sur **Tester**, puis **Enregistrer**.

## Vérifications techniques

```bash
npm test             # Tests unitaires Vitest (parseur FR, devises, dates, récurrents, calculatrice, santé financière)
npx tsc --noEmit     # Vérification TypeScript stricte
npx expo-doctor      # Diagnostic SDK Expo
```

## Architecture

- `src/app/` — Routes Expo Router uniquement (`NativeTabs` sur iOS/Android, sidebar/dock Liquid Glass sur Web, `formSheet` modales).
- `src/screens/` — Écrans principaux (`home`, `transactions`, `stats`, `budgets`, `accounts`, `voice`, `settings`).
- `src/components/` — Primitives UI (`AdaptiveGlass`, `AmbientBackdrop`, `ScalePressable`, `AmountText`, graphiques SVG).
- `src/db/` — Schéma SQLite (`expo-sqlite`), migrations, repositories natifs + adaptateurs `.web.ts`, export/import.
- `src/services/` — Pipeline vocal hybride, moteur récurrent, notifications locales, biométrie, santé financière.
- `src/theme/` — Design tokens et couleurs sémantiques natives (clair/sombre automatique).

## Licence

MIT
