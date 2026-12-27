# Tests dans un vrai navigateur

Les services (IGN, BRGM, Open-Meteo, iNaturalist, GBIF) sont remplacés par de faux services de même format : `faux.py`.

    pip install playwright numpy pillow selenium && playwright install chromium
    python3 -m http.server 8770          # à la racine du dépôt

| Script | Ce qu'il vérifie |
| --- | --- |
| `parcours.py` | Tout l'usage normal, de la carte au carnet (49 points). |
| `cas-limites.py` | Gestes rapides, réseau lent, services muets, hors de France, mémoire en panne (30 points). |
| `situations.py` | La réponse donnée pour un lieu dans treize situations, avec une image de chacune. |
| `hors-ligne.py` | Mode hors ligne, thème sombre, grand et petit écran. |
| `vitesse.py` | Les blocages, avec un processeur ralenti quatre fois. |
| `comparaison.py` | Que la page de contrôle compare honnêtement la carte aux trouvailles. |
| `mise-a-jour.py ancienne nouvelle` | Qu'une mise à jour arrive et ne perd rien du carnet. |
| `webkit.py` | L'essentiel dans WebKit, le moteur de Safari. Lancer d'abord `serveur_faux.py`, puis `xvfb-run python3 webkit.py`. |
