# Sous-bois

Où chercher des champignons, et est-ce que ça pousse en ce moment. Une web app à installer sur le téléphone, sans compte ni serveur.

En ligne : https://matthieuseiller-lang.github.io/sous-bois/

## Installer sur le téléphone

- iPhone : ouvrir le lien dans Safari, bouton Partager, « Sur l'écran d'accueil ».
- Android : ouvrir le lien dans Chrome, menu, « Installer l'application ».

## Ce qu'elle fait

- **Carte** : plan IGN, IGN 1/25 000, photo aérienne, types de forêt, géologie, et les zones favorables à l'espèce choisie.
- **Fiche d'un lieu** : toucher la carte donne altitude, arbres, exposition, soleil, sous-sol, météo des dernières semaines, relevés voisins, et une note expliquée.
- **Espèces** : 14 fiches (saison, arbres et plantes, terrain, altitude, météo de pousse, confusions), chacune avec ses sources et ce qui reste à confirmer.
- **Alertes** : signalements iNaturalist dans une zone de veille, avec pastille quand il y a du nouveau.
- **Carnet** : sorties avec trace GPX (importée ou enregistrée), météo, trouvailles, photos, commentaires, et coins gardés.
- **Contrôle** (`#controle`) : essaie chaque service depuis le téléphone, mesure la vitesse, et compare la carte à de vraies trouvailles.
- **Hors ligne** : l'app et les zones emportées marchent sans réseau.

Le carnet reste sur le téléphone. Pour analyser un lieu ou retrouver la météo d'une sortie, l'app envoie seulement la position concernée aux services de cartes, de météo et de relevés, sans nom ni compte.

## Le code

Aucune compilation : du HTML, du CSS et des modules JavaScript.

| Fichier | Rôle |
| --- | --- |
| `js/especes.js` | Les espèces et leurs réglages. C'est ici qu'on corrige une affinité ou qu'on ajoute un champignon. |
| `js/biotope.js` | Les notes : où (biotope) et quand (saison, météo). Fonctions pures, testées. |
| `js/sources.js` | Les services de données : IGN, BRGM, Open-Meteo, iNaturalist, GBIF. |
| `js/zones.js` | Le calque des zones favorables, calculé pixel par pixel sur le téléphone. |
| `js/lieu.js`, `js/fiches.js`, `js/alertes.js`, `js/carnet.js`, `js/infos.js`, `js/controle.js` | Les écrans. |
| `sw.js` | Le mode hors ligne. Changer `V` à chaque mise en ligne. |

Essayer en local : `python3 -m http.server`, puis http://localhost:8000. Tests : `node --test tests/biotope.test.mjs`. Dans un vrai navigateur : `tests/navigateur/LISEZMOI.md`.

Publier : `git push origin main main:gh-pages`.

## Données et licences

Plan IGN, photos aériennes, BD Forêt et altitudes : IGN, licence ouverte. Le 1/25 000 (SCAN 25) a sa propre licence : à vérifier avant d'ouvrir l'app à un large public. Géologie : BRGM. Relief : Terrain Tiles (Mapzen, AWS). Météo : Open-Meteo. Signalements : iNaturalist. Relevés historiques : GBIF. Carte interactive : Leaflet (BSD 2). Polices : Alegreya et Figtree (OFL).

Sous-bois ne sert pas à identifier un champignon ni à décider s'il se mange.
