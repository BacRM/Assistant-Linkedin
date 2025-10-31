# Reformulation à chaque clic (React)

Ce mini-projet fournit un composant **ProposerReponse** qui reformule le texte affiché à chaque clic sur le bouton **"Proposez une réponse"**.

## Fichiers
- `src/components/ProposerReponse.jsx` : le composant React autonome.
- `src/App.jsx` : exemple d’intégration.

## Utilisation rapide
1. Copiez le dossier `src/` dans votre projet React.
2. Importez le composant :

```jsx
import ProposerReponse from "./components/ProposerReponse";
```

3. Utilisez-le :
```jsx
<ProposerReponse originalText="Votre texte ici" />
```

Vous pouvez aussi passer vos propres variantes :
```jsx
const variantesPerso = [
  (t) => t,
  (t) => `Autrement dit : ${t}`,
  (t) => `En d'autres termes, ${t}`,
];
<ProposerReponse originalText="..." variants={variantesPerso} />
```

## Astuce
Le composant évite les répétitions jusqu’à épuisement des variantes, puis remélange et recommence.
