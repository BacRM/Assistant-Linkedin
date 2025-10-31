# Assistant LinkedIn (MV3)

Extension Chrome qui suggère des réponses intelligentes aux commentaires LinkedIn.

---

## ⚙️ Fonctionnalités principales
- Ajoute automatiquement des boutons dans les zones de commentaires LinkedIn :
  - **Courte**
  - **Engageante**
  - **Professionnelle**
- Génération **locale** rapide (sans internet)
- Optionnel : génération **GPT via OpenAI API**

---

## 🔑 Configuration OpenAI (optionnelle)
1. Clique sur **Options** dans l’extension Chrome.  
2. Entre ta clé OpenAI (format `sk-...`).  
3. Tu peux aussi spécifier le modèle (par défaut : `gpt-4o-mini`).

Sans clé, l’extension continue à fonctionner avec des réponses locales.

---

## 🧩 Changements
### v1.1.0 — 2025-10-31
- ✨ Ajout de **3 styles de réponses** : Courte, Engageante, Professionnelle.  
- 🤖 Intégration **GPT optionnelle** (OpenAI API).  
- ⚙️ Nouvelle page `options.html` pour gérer la clé API et le modèle.  
- 🧠 Suggestions locales améliorées quand GPT est inactif.  
- 🧾 Mise à jour du `manifest.json` (version 1.1.0, permissions OpenAI, options UI).  

---

## 🚀 Installation (mode développeur)
1. Ouvre `chrome://extensions`
2. Active **Mode développeur**
3. Clique **Charger l’extension non empaquetée**
4. Sélectionne le dossier `Assistant-Linkedin`

---

## 💡 Conseils
- Reste poli et concis dans tes interactions LinkedIn.
- Évite les réponses automatisées en série (risque de blocage LinkedIn).
- Pense à mettre à jour ton extension quand une nouvelle version est disponible.

---

## 🧱 Structure du projet
