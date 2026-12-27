# Carthage Games

Deux jeux de cartes tunisiens sur le thème de Carthage, à jouer dans le navigateur sur ordinateur ou téléphone :

- **Chkobba** : 1 contre 1, 2 contre 2, ou à deux sur le même écran
- **Bazgua** : contre l'ordinateur, ou à deux sur le même écran

**Jouer : https://skz23.github.io/carthage-games/**

Le site est le fichier `index.html`. Les règles sont dans le jeu, bouton « Règles ».

## Changer de jeu de cartes

Le site utilise les cartes françaises pendant la phase de test. Les cartes personnalisées de Carthage sont gardées dans `src/cartes/carthage/`. Pour y revenir :

```
python3 src/build.py carthage
```

Sans argument, `python3 src/build.py` remet les cartes françaises. On modifie les fichiers de `src/`, jamais `index.html` directement.

## Crédits

- Cartes françaises : [Vector Playing Cards](https://github.com/notpeter/Vector-Playing-Cards) (Byron Knoll), domaine public.
- Cartes de Carthage, silhouettes des monnaies : éléphant et navire de [game-icons.net](https://game-icons.net) (Lorc, Delapouite), CC BY 3.0 ; cheval de Fluent Emoji (Microsoft), MIT.
