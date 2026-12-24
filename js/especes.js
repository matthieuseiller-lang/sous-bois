// Les espèces suivies par Sous-bois.
//
// Pour ajouter un champignon : copier un bloc, changer les valeurs, ajouter son dessin dans dessins.js.
//
// inat, gbif : identifiants de l'espèce sur iNaturalist et GBIF.
// saison     : 12 mois, de 0 (rien) à 3 (pic). Calé sur les relevés GBIF à moins de 70 km de Grenoble.
// mois       : part des relevés par mois, en %. nb = nombre de relevés, ou = zone couverte.
// alt        : [minimum, début de l'optimum, fin de l'optimum, maximum], en mètres.
// local      : altitudes relevées sur iNaturalist à moins de 100 km de Grenoble (10 %, médiane, 90 %).
// arbres     : affinité de 0 à 1 pour chaque type de peuplement (voir PEUPLEMENTS dans biotope.js).
// sol        : affinité de 0 à 1 selon la roche en dessous.
// chaleur    : de -1 (cherche l'ombre et le frais) à 1 (cherche le soleil).
// meteo      : conditions mesurées avant de vraies découvertes en France (iNaturalist x Open-Meteo) :
//              t = température moyenne des 20 jours (10, 25, 75, 90 %), p = pluie des 26 jours (10, 25, 50 %).
// refs       : sources relues qui confirment la fiche (voir REFERENCES). doute : ce qui reste à confirmer.
//
// Les coefficients (arbres, sol, chaleur) traduisent ces sources en note : ce sont des réglages, pas des mesures.

export const RELU = '24 décembre 2026';
export const REFERENCES = {
  guide: ['Arbres, sol et saison', 'Guide pratique de mycosylviculture', 'https://www.agroforesterie.fr/wp-content/uploads/2022/07/guide-mycosylviculture.pdf'],
  truffes: ['Altitude, pH et pluie', 'Fiche truffes, forêts privées de Provence', 'https://www.ofme.org/documents/ForetPrivee/srgs/435210.pdf'],
  vapko: ['Confusions', 'Tableau des contrôleurs suisses de champignons', 'https://www.vapko.ch/phocadownload/public/FR/A-Z/confusions.pdf'],
  edulis: ['Arbres', 'Étude génétique sur Boletus edulis', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7428248'],
  pinophilus: ['Arbres', 'Wikipédia en anglais, Boletus pinophilus', 'https://en.wikipedia.org/wiki/Boletus_pinophilus'],
  tube: ['Arbres et sol', 'Lexique Yumda, en allemand', 'https://www.yumda.com/en/encyclopedia/Trompetenpfifferling.html'],
  boismort: ['Vieilles souches', 'Service forestier américain', 'https://research.fs.usda.gov/treesearch/27151'],
  jaune: ['Arbres', 'Wikipédia en anglais, Craterellus lutescens', 'https://en.wikipedia.org/wiki/Craterellus_lutescens'],
  uicn: ['Milieu humide', 'Liste rouge de l’UICN', 'https://redlist.info/iucn/species_view/184644/'],
  trompette: ['Saison', 'Mycocharentes', 'https://www.mycocharentes.fr/pdf1/613.pdf'],
  nabu: ['Arbres', 'NABU, association allemande', 'https://www.nabu.de/tiere-und-pflanzen/pilze-und-flechten/arten.html'],
  frene: ['Arbres', 'Mycocharentes', 'https://www.mycocharentes.fr/pdf1/2986.pdf'],
  conique: ['Milieux', 'Mycocharentes', 'https://mycocharentes.fr/pdf1/421%202473%202%20.pdf'],
  anses: ['Cuisson', 'Vidal, d’après l’Anses', 'https://www.vidal.fr/actualites/38730-morilles-complements-pour-sportifs-javel-des-regles-de-bon-usage-rappelees-par-l-anses.html'],
  deces: ['Intoxications graves', 'Étude des centres antipoison, résumée par la FMBDS', 'https://fmbds.org/wp-content/uploads/2025/11/2025%20%285%29%20Syndrome%20morilles.pdf'],
  reins: ['Cortinaires', 'Le Quotidien du médecin', 'https://cancerologie.lequotidiendumedecin.fr/specialites/nutrition/les-syndromes-dans-les-intoxications-par-les-champignons'],
  foie: ['Toxines et cuisson', 'Le Quotidien du pharmacien', 'https://www.lequotidiendupharmacien.fr/archives/tableaux-cliniques-des-intoxications-par-les-champignons'],
  amanite: ['Amanite phalloïde', 'Service Public', 'https://www.service-public.gouv.fr/particuliers/actualites/A15186'],
  lepiote: ['Petites lépiotes', 'Wikipédia en anglais, Lepiota brunneoincarnata', 'https://en.wikipedia.org/wiki/Lepiota_brunneoincarnata'],
  loi: ['Règle', 'Cabinet Kohen, code forestier', 'https://kohenavocats.fr/2026/11/21/ramasser-champignons-foret-privee-cepes-amende-proprietaire/']
};

const FEUILLUS_HETRAIE = { hetre: 1, chenes: .9, feuillus: .95, feuillus2: .8, chataignier: .85, chenevert: .2, mixtef: .8, mixtec: .45, sapinepicea: .3, conif: .25, ouvertf: .4, ouvertm: .3 };

export const ESPECES = [
  {
    id: 'cepe-bordeaux', nom: 'Cèpe de Bordeaux', latin: 'Boletus edulis', inat: 48701, gbif: [5954958], teinte: 'mousse',
    saison: [0, 0, 0, 0, 0, 0, 1, 2, 3, 3, 2, 1], mois: [0, 0, 0, 1, 0, 1, 4, 13, 39, 30, 7, 5], nb: 225, ou: 'à moins de 70 km de Grenoble',
    alt: [200, 500, 1700, 2000], local: { nb: 30, bas: 496, med: 1003, haut: 1708 },
    arbres: { sapinepicea: 1, hetre: 1, mixtec: 1, mixtef: .95, conif: .9, conif2: .7, chataignier: .85, feuillus: .8, feuillus2: .55, chenes: .75, chenevert: .4, pinsylvestre: .6, pins: .6, pinmaritime: .6, pinnoir: .45, pincrochets: .5, douglas: .5, meleze: .4, ouvertc: .5, ouvertm: .5, ouvertf: .45, coupe: .25, lande: .1 },
    sol: { calcaire: .65, neutre: .85, acide: 1 }, chaleur: 0,
    meteo: { t: [8.4, 10.6, 15.5, 17.3], p: [37, 53, 68], nb: 110, tmed: 12.7 },
    resume: 'Le plus recherché. En montagne, il aime les épicéas et les sapins. Plus bas, il passe sous les hêtres, les châtaigniers et les chênes.',
    description: [['Chapeau', '8 à 25 cm, brun plus ou moins foncé, souvent bordé d’un liseré clair. Un peu gras au toucher par temps humide.'], ['Dessous', 'Des pores serrés, blancs, puis jaunes, puis verdâtres. Jamais de lames, jamais de rouge.'], ['Pied', 'Trapu et renflé, crème à brun pâle, avec un fin réseau blanc en haut.'], ['Chair', 'Blanche et ferme. Elle ne change pas de couleur à la coupe.']],
    copains: ['Épicéa', 'Sapin', 'Hêtre', 'Châtaignier', 'Chênes', 'Pins', 'Bouleau'], plantes: ['Myrtille', 'Mousses', 'Fougère aigle', 'Canche flexueuse'],
    voisin: 'L’amanite tue-mouches, rouge à points blancs, pousse souvent dans les mêmes coins. Elle est toxique, et encore fermée elle peut passer pour un jeune cèpe.',
    terrain: 'Sol acide à neutre, frais et bien drainé. Sur les massifs calcaires comme la Chartreuse ou le Vercors, viser les replats à humus épais sous les épicéas.',
    expo: 'Versants frais en plein été, lisières et versants ensoleillés en fin de saison.',
    confusions: [
      { nom: 'Bolet Satan', latin: 'Rubroboletus satanas', niveau: 'toxique', signe: 'Chapeau blanchâtre, pores rouges, pied ventru rouge, chair qui bleuit.' },
      { nom: 'Bolet de fiel', latin: 'Tylopilus felleus', niveau: 'immangeable', signe: 'Pores qui rosissent, réseau brun foncé en relief sur le pied, chair très amère.' },
      { nom: 'Amanite tue-mouches encore fermée', latin: 'Amanita muscaria', niveau: 'toxique', signe: 'Ronde et blanche en sortant de terre. Couper les jeunes sujets en deux : elle montre des lames, un cèpe jamais.' },
      { nom: 'Bolet à beau pied', latin: 'Caloboletus calopus', niveau: 'immangeable', signe: 'Pores jaunes, bas du pied rouge, chair amère qui bleuit.' }
    ],
    refs: ['guide', 'edulis', 'vapko'],
    doute: 'Le lien avec l’amanite tue-mouches vient des cueilleurs, pas d’une étude.'
  },
  {
    id: 'cepe-ete', nom: 'Cèpe d’été', latin: 'Boletus reticulatus', inat: 350216, gbif: [5954691], teinte: 'chene',
    saison: [0, 0, 0, 0, 1, 3, 3, 2, 3, 2, 0, 0], mois: [0, 0, 0, 0, 2, 24, 23, 16, 27, 8, 0, 0], nb: 104, ou: 'à moins de 70 km de Grenoble',
    alt: [100, 300, 1100, 1800], local: { nb: 16, bas: 319, med: 810, haut: 1774 },
    arbres: { chenes: 1, chataignier: 1, hetre: .95, feuillus: .9, feuillus2: .6, chenevert: .7, mixtef: .8, mixtec: .5, sapinepicea: .3, conif: .3, pinsylvestre: .35, ouvertf: .7, ouvertm: .45, coupe: .2 },
    sol: { calcaire: .8, neutre: .95, acide: 1 }, chaleur: .4,
    meteo: { t: [12.9, 14.6, 18.5, 20], p: [41, 58, 78], nb: 106, tmed: 16.4 },
    resume: 'Le premier cèpe de l’année. Il sort dès juin sous les chênes et les châtaigniers, après de bons orages.',
    description: [['Chapeau', '6 à 20 cm, noisette à brun clair, mat et velouté. Il se craquelle quand il fait sec.'], ['Dessous', 'Des pores blancs, puis jaune verdâtre.'], ['Pied', 'Beige à brun, couvert d’un réseau bien visible sur presque toute la hauteur.'], ['Chair', 'Blanche, sans changement de couleur à la coupe. Souvent véreuse par temps chaud.']],
    copains: ['Chênes', 'Châtaignier', 'Hêtre'], plantes: ['Fougère aigle', 'Germandrée scorodoine', 'Mousses'],
    terrain: 'Sol neutre à acide, bien drainé. Sous-bois clair, bords de chemins, lisières.',
    expo: 'Endroits chauds et lumineux.',
    confusions: [
      { nom: 'Bolet de fiel', latin: 'Tylopilus felleus', niveau: 'immangeable', signe: 'Même saison, mêmes arbres. Pores qui rosissent, réseau brun foncé, chair très amère.' },
      { nom: 'Bolet Satan', latin: 'Rubroboletus satanas', niveau: 'toxique', signe: 'Chapeau blanchâtre, pores rouges, chair qui bleuit. Plutôt sur calcaire.' }
    ],
    refs: ['guide', 'vapko'],
    doute: 'Le guide forestier le place sous 600 m. Autour de Grenoble, la moitié des 16 relevés précis sont plus haut que 810 m. La tranche d’altitude reste donc à affiner.'
  },
  {
    id: 'cepe-bronze', nom: 'Cèpe bronzé', latin: 'Boletus aereus', inat: 333772, gbif: [8733688], teinte: 'chene',
    saison: [0, 0, 0, 0, 1, 2, 2, 2, 3, 3, 1, 0], mois: [0, 0, 0, 9, 0, 14, 14, 18, 23, 23, 0, 0], nb: 22, ou: 'à moins de 70 km de Grenoble',
    alt: [0, 100, 600, 1000],
    arbres: { chenes: 1, chataignier: .95, chenevert: .8, feuillus: .7, feuillus2: .5, hetre: .35, mixtef: .5, mixtec: .25, pinmaritime: .4, ouvertf: .7, ouvertm: .4, coupe: .2, lande: .15 },
    sol: { calcaire: .5, neutre: .85, acide: 1 }, chaleur: .8,
    meteo: { t: [13.3, 15, 18.4, 20.1], p: [43, 66, 88], nb: 99, tmed: 16.9 },
    resume: 'Le cèpe des bois chauds de basse altitude. Rare autour de Grenoble : 22 relevés seulement.',
    description: [['Chapeau', '6 à 20 cm, brun très foncé à bronze, mat et velouté, souvent marqué de taches plus claires.'], ['Dessous', 'Des pores blancs, puis crème, puis jaune verdâtre.'], ['Pied', 'Ocre à brun, ventru, avec un fin réseau de la même teinte.'], ['Chair', 'Blanche, très ferme, sans changement de couleur à la coupe.']],
    copains: ['Chênes', 'Châtaignier'], plantes: ['Callune', 'Bruyères', 'Fougère aigle'],
    terrain: 'Sol acide à neutre, filtrant, qui se réchauffe vite.',
    expo: 'Versants sud et sous-bois clairs. Il évite les bois denses.',
    confusions: [
      { nom: 'Bolet de fiel', latin: 'Tylopilus felleus', niveau: 'immangeable', signe: 'Pores qui rosissent, réseau foncé en relief, chair très amère.' },
      { nom: 'Bolet Satan', latin: 'Rubroboletus satanas', niveau: 'toxique', signe: 'Chapeau blanchâtre, pores rouges, chair qui bleuit.' }
    ],
    refs: ['guide', 'vapko']
  },
  {
    id: 'cepe-pins', nom: 'Cèpe des pins', latin: 'Boletus pinophilus', inat: 335942, gbif: [5954949], teinte: 'resineux',
    saison: [0, 0, 0, 0, 1, 2, 1, 2, 3, 3, 1, 0], mois: [0, 0, 0, 3, 0, 10, 4, 19, 32, 25, 5, 3], nb: 73, ou: 'à moins de 70 km de Grenoble',
    alt: [300, 800, 1700, 2100],
    arbres: { pinsylvestre: 1, pincrochets: .9, pins: .9, pinnoir: .8, sapinepicea: .85, conif: .8, conif2: .6, mixtec: .8, mixtef: .5, hetre: .5, chataignier: .3, chenes: .3, feuillus: .25, pinmaritime: .5, meleze: .4, douglas: .3, ouvertc: .7, ouvertm: .5, coupe: .2, lande: .1 },
    sol: { calcaire: .45, neutre: .7, acide: 1 }, chaleur: 0,
    meteo: { t: [10.1, 11.4, 14.6, 16.5], p: [38, 61, 86], nb: 18, tmed: 13.1 },
    resume: 'Le cèpe acajou des pinèdes et des sapinières de montagne. Il peut sortir une première fois en juin, puis revient en fin d’été.',
    description: [['Chapeau', '8 à 30 cm, brun-rouge acajou, un peu bosselé.'], ['Dessous', 'Des pores blancs, puis jaune verdâtre.'], ['Pied', 'Massif, teinté de brun-rouge, avec un réseau clair à roussâtre.'], ['Chair', 'Blanche, un peu vineuse sous la peau du chapeau.']],
    copains: ['Pin sylvestre', 'Pin à crochets', 'Sapin', 'Épicéa'], plantes: ['Myrtille', 'Callune', 'Canche flexueuse'],
    terrain: 'Sol acide, frais mais bien drainé. Les massifs cristallins comme Belledonne devraient mieux lui convenir que la Chartreuse.',
    expo: 'Pinèdes claires et sapinières, sans excès de sécheresse.',
    confusions: [
      { nom: 'Bolet de fiel', latin: 'Tylopilus felleus', niveau: 'immangeable', signe: 'Fréquent sous les résineux. Pores qui rosissent, chair très amère.' },
      { nom: 'Bolet Satan', latin: 'Rubroboletus satanas', niveau: 'toxique', signe: 'Chapeau blanchâtre, pores rouges, chair qui bleuit.' }
    ],
    refs: ['guide', 'pinophilus', 'vapko']
  },
  {
    id: 'girolle', nom: 'Girolle', latin: 'Cantharellus cibarius', inat: 47348, gbif: [5249504], teinte: 'mousse',
    saison: [0, 0, 0, 0, 1, 2, 3, 2, 3, 2, 1, 0], mois: [0, 0, 0, 1, 2, 15, 20, 18, 31, 8, 2, 2], nb: 191, ou: 'à moins de 70 km de Grenoble',
    alt: [150, 400, 1500, 1900], local: { nb: 18, bas: 388, med: 923, haut: 1492 },
    arbres: { hetre: 1, mixtef: 1, sapinepicea: .95, mixtec: .95, chataignier: .95, conif: .85, conif2: .6, chenes: .85, feuillus: .85, feuillus2: .5, pinsylvestre: .7, pins: .6, pinmaritime: .6, pinnoir: .4, pincrochets: .5, douglas: .4, meleze: .4, chenevert: .3, ouvertf: .4, ouvertc: .4, ouvertm: .4, coupe: .15 },
    sol: { calcaire: .55, neutre: .85, acide: 1 }, chaleur: -.4,
    meteo: { t: [11.9, 13.5, 18.1, 21.2], p: [55, 70, 88], nb: 110, tmed: 16 },
    resume: 'Jaune d’œuf, elle ressort bien sur la mousse. Fidèle à ses coins d’une année sur l’autre, elle demande un été arrosé.',
    description: [['Chapeau', '3 à 10 cm, jaune d’œuf, bombé puis creusé, au bord ondulé.'], ['Dessous', 'Pas de vraies lames : des plis épais et fourchus qui descendent sur le pied et ne se détachent pas.'], ['Pied', 'Plein, de la même couleur, aminci vers le bas.'], ['Chair', 'Ferme, blanche à jaune pâle à l’intérieur, avec une odeur d’abricot.']],
    copains: ['Hêtre', 'Châtaignier', 'Chênes', 'Sapin', 'Épicéa'], plantes: ['Mousses', 'Myrtille', 'Luzule', 'Fougère aigle'],
    terrain: 'Sol acide, frais, jamais gorgé d’eau. Talus moussus, bords de ruisseaux et de chemins creux.',
    expo: 'Versants frais, mi-ombre.',
    confusions: [
      { nom: 'Clitocybe de l’olivier', latin: 'Omphalotus olearius', niveau: 'toxique', signe: 'Pousse en touffes sur du bois ou des racines. Vraies lames fines, chair orange dans la masse.' },
      { nom: 'Cortinaire couleur de rocou', latin: 'Cortinarius orellanus', niveau: 'mortel', signe: 'Roux orangé, vraies lames espacées couleur rouille, aucune odeur fruitée. Il attaque les reins, 4 à 14 jours après le repas.' },
      { nom: 'Fausse girolle', latin: 'Hygrophoropsis aurantiaca', niveau: 'à éviter', signe: 'Plus orange, lames fines et molles qui se détachent facilement, souvent sous résineux.' }
    ],
    refs: ['guide', 'vapko', 'reins']
  },
  {
    id: 'chanterelle-tube', nom: 'Chanterelle en tube', latin: 'Craterellus tubaeformis', inat: 350511, gbif: [2554536], teinte: 'resineux',
    saison: [1, 0, 0, 0, 0, 0, 1, 2, 3, 3, 2, 2], mois: [1, 1, 2, 1, 0, 0, 5, 11, 35, 30, 13, 0], nb: 147, ou: 'à moins de 70 km de Grenoble',
    alt: [200, 450, 1300, 1800], local: { nb: 13, bas: 399, med: 979, haut: 1244 },
    arbres: { sapinepicea: 1, mixtec: 1, conif: .95, conif2: .7, mixtef: .85, hetre: .65, pinsylvestre: .7, pins: .6, chataignier: .5, feuillus: .45, chenes: .35, douglas: .5, pinnoir: .4, pincrochets: .4, meleze: .3, ouvertc: .3, ouvertm: .25, coupe: .15 },
    sol: { calcaire: .6, neutre: .85, acide: 1 }, chaleur: -.8,
    meteo: { t: [7.4, 9.6, 12.8, 14.2], p: [51, 73, 97], nb: 107, tmed: 11.6 },
    resume: 'La dernière de l’année : elle sort encore en novembre, parfois en décembre. Quand on en trouve une, il y en a souvent tout un tapis.',
    description: [['Chapeau', '2 à 6 cm, gris-brun, en entonnoir, percé au centre.'], ['Dessous', 'Des plis fourchus, grisâtres à jaunâtres.'], ['Pied', 'Creux, long, jaune terne, souvent aplati ou rainuré.'], ['Chair', 'Mince et élastique.']],
    copains: ['Épicéa', 'Sapin', 'Autres résineux', 'Hêtre, plus rarement'], plantes: ['Mousses épaisses', 'Myrtille', 'Sphaignes'],
    terrain: 'Sol acide, frais à humide. Tapis de mousse, vieilles souches, bords de fossés.',
    expo: 'Ombre, versants nord, creux de vallon.',
    confusions: [
      { nom: 'Cortinaire des montagnes', latin: 'Cortinarius rubellus', niveau: 'mortel', signe: 'Mêmes mousses, mêmes épicéas. Roux, vraies lames, pied plein. Il attaque les reins, 4 à 14 jours après le repas. Vérifier chaque champignon un par un.' },
      { nom: 'Galère marginée', latin: 'Galerina marginata', niveau: 'mortel', signe: 'Petite et brune, sur bois mort. Vraies lames, petit anneau.' }
    ],
    refs: ['tube', 'boismort', 'reins']
  },
  {
    id: 'chanterelle-jaune', nom: 'Chanterelle jaune', latin: 'Craterellus lutescens', inat: 514218, gbif: [8871787], teinte: 'resineux',
    saison: [0, 0, 0, 0, 0, 0, 1, 2, 3, 3, 2, 1], mois: [0, 0, 0, 5, 0, 0, 7, 12, 40, 29, 2, 5], nb: 42, ou: 'à moins de 70 km de Grenoble',
    alt: [300, 700, 1500, 1900], local: { nb: 5, bas: 709, med: 1018, haut: 1228 },
    arbres: { sapinepicea: 1, pinsylvestre: .95, conif: .95, conif2: .7, mixtec: .95, pins: .85, pincrochets: .8, pinnoir: .7, mixtef: .6, hetre: .35, feuillus: .2, meleze: .4, douglas: .3, ouvertc: .45, ouvertm: .35 },
    sol: { calcaire: 1, neutre: .95, acide: .8 }, chaleur: -.7,
    meteo: { t: [5.8, 8.5, 13.7, 16.2], p: [51, 61, 110], nb: 26, tmed: 12.4 },
    resume: 'Elle forme des tapis orangés dans la mousse des pessières et des pinèdes humides.',
    description: [['Chapeau', '2 à 6 cm, brun orangé, fibreux, au bord ondulé.'], ['Dessous', 'Presque lisse, à peine veiné, orange rosé.'], ['Pied', 'Creux, jaune orangé vif.'], ['Chair', 'Mince, avec une odeur fruitée.']],
    copains: ['Épicéa', 'Sapin', 'Pin sylvestre'], plantes: ['Tapis de mousses', 'Molinie bleue', 'Laîches'],
    terrain: 'Sol humide et moussu, y compris sur calcaire.',
    expo: 'Ombre fraîche, bas de versant.',
    confusions: [
      { nom: 'Cortinaire des montagnes', latin: 'Cortinarius rubellus', niveau: 'mortel', signe: 'Mêmes mousses sous résineux. Roux, vraies lames, pied plein. Il attaque les reins, 4 à 14 jours après le repas.' }
    ],
    refs: ['jaune', 'uicn', 'reins'],
    doute: 'On la dit souvent liée au calcaire. Des récoltes le montrent, mais aucune étude trouvée ne le prouve : la note en tient peu compte.'
  },
  {
    id: 'trompette', nom: 'Trompette de la mort', latin: 'Craterellus cornucopioides', inat: 48607, gbif: [2554662], teinte: 'litiere',
    saison: [0, 0, 0, 0, 0, 0, 2, 2, 3, 3, 2, 1], mois: [3, 0, 0, 2, 0, 0, 9, 17, 23, 32, 14, 1], nb: 114, ou: 'à moins de 70 km de Grenoble',
    alt: [100, 300, 1200, 1600], local: { nb: 13, bas: 312, med: 595, haut: 1251 },
    arbres: FEUILLUS_HETRAIE,
    sol: { calcaire: .9, neutre: 1, acide: .9 }, chaleur: -.6,
    meteo: { t: [9.6, 11.8, 15.1, 16.4], p: [41, 67, 99], nb: 101, tmed: 13.3 },
    resume: 'Malgré son nom, un très bon champignon. Noire sur feuilles mortes, elle se cache bien : s’accroupir et regarder à ras du sol.',
    description: [['Forme', 'Un entonnoir creux jusqu’à la base, 4 à 12 cm de haut, gris-noir, au bord ondulé.'], ['Dehors', 'Lisse ou à peine ridé, gris cendré.'], ['Pied', 'Creux, dans le prolongement du chapeau.'], ['Chair', 'Mince et élastique, très parfumée une fois séchée.']],
    copains: ['Hêtre', 'Chênes', 'Châtaignier', 'Autres feuillus'], plantes: ['Mousses', 'Lierre', 'Aspérule odorante', 'Anémone sylvie'],
    terrain: 'Sol frais. Creux, bords de fossés, bas de pente.',
    expo: 'Ombre et fraîcheur.',
    confusions: [
      { nom: 'Chanterelle cendrée', latin: 'Craterellus cinereus', niveau: 'sans danger', signe: 'Mêmes coins, mêmes teintes, mais avec de vrais plis en dessous. Comestible.' }
    ],
    refs: ['guide', 'trompette', 'nabu'],
    doute: 'Les sources se contredisent sur le sol : acide pour le guide français, calcaire pour une base québécoise sur une espèce jumelle. La note en tient donc peu compte.'
  },
  {
    id: 'pied-mouton', nom: 'Pied de mouton', latin: 'Hydnum repandum', inat: 48422, gbif: [2554716], teinte: 'litiere',
    saison: [0, 0, 0, 0, 0, 0, 1, 2, 3, 3, 2, 1], mois: [1, 0, 0, 1, 0, 1, 7, 15, 41, 24, 8, 2], nb: 318, ou: 'à moins de 70 km de Grenoble',
    alt: [150, 500, 1550, 1900], local: { nb: 17, bas: 537, med: 937, haut: 1537 },
    arbres: { hetre: 1, mixtef: 1, sapinepicea: .95, mixtec: .95, feuillus: .9, feuillus2: .6, conif: .85, conif2: .65, chenes: .85, chataignier: .8, pinsylvestre: .75, pinnoir: .7, pins: .65, chenevert: .5, douglas: .4, pincrochets: .5, meleze: .35, ouvertf: .35, ouvertc: .35, ouvertm: .35 },
    sol: { calcaire: 1, neutre: 1, acide: .95 }, chaleur: -.4,
    meteo: { t: [8.5, 10.4, 14.3, 17.6], p: [41, 56, 82], nb: 110, tmed: 12 },
    resume: 'Le plus facile à reconnaître : des aiguillons sous le chapeau. Il pousse en lignes ou en ronds, donc en chercher d’autres à côté.',
    description: [['Chapeau', '4 à 15 cm, crème à orangé pâle, bosselé, sec et velouté.'], ['Dessous', 'De petits aiguillons mous et cassants, crème.'], ['Pied', 'Court, épais, blanchâtre, souvent décentré.'], ['Chair', 'Ferme et cassante. Amère chez les vieux sujets.']],
    copains: ['Hêtre', 'Sapin', 'Chênes', 'Châtaignier', 'Pins'], plantes: ['Mousses', 'Luzule', 'Myrtille'],
    terrain: 'Tous les sols, pourvu qu’il y ait de l’humus.',
    expo: 'Mi-ombre, versants frais.',
    confusions: [
      { nom: 'Hydnes à écailles', latin: 'Sarcodon, Hydnellum', niveau: 'à éviter', signe: 'Chapeau brun couvert d’écailles. Certains se mangent, d’autres sont très amers.' }
    ],
    refs: ['guide', 'vapko']
  },
  {
    id: 'morille-commune', nom: 'Morille commune', latin: 'Morchella esculenta et vulgaris', inat: 56830, inatNoms: /esculenta|vulgaris|deliciosa|^Morchella$/, gbif: [2594602, 8071344], teinte: 'printemps',
    saison: [0, 0, 2, 3, 3, 1, 0, 0, 0, 0, 0, 0], mois: [0, 0, 8, 53, 37, 2, 0, 0, 0, 0, 0, 0], nb: 49, ou: 'à moins de 70 km de Grenoble',
    alt: [100, 200, 1100, 1700], local: { nb: 29, bas: 258, med: 877, haut: 1461 },
    arbres: { lisiere: .75, ouvertf: .9, feuillus2: .9, feuillus: .75, peuplier: .6, ouvertm: .5, mixtef: .45, herbe: .35, chenes: .3, hetre: .3, chataignier: .1, sapinepicea: .12, mixtec: .2, coupe: .5, hors: .35 },
    sol: { calcaire: 1, neutre: .85, acide: .4 }, chaleur: .4,
    meteo: { t: [6.5, 8, 10.8, 11.7], p: [37, 53, 75], nb: 63, tmed: 9.6 },
    resume: 'Blonde ou grise, elle sort en avril et mai, souvent sous les frênes et en lisière de bois.',
    danger: 'Crue ou mal cuite, la morille peut tuer : deux décès parmi 446 intoxications en France entre 2010 et 2020. La cuire 15 minutes à l’eau bouillante, ou 20 à 30 minutes à la poêle, même séchée puis trempée. Jeter l’eau de trempage et l’eau de cuisson. En grande quantité, elle peut aussi donner vertiges et tremblements.',
    description: [['Chapeau', '3 à 10 cm, rond à ovale, creusé d’alvéoles irrégulières, blond à gris. Il est soudé au pied.'], ['Intérieur', 'Creux d’un seul tenant, du sommet à la base.'], ['Pied', 'Blanchâtre, creux, un peu granuleux.']],
    copains: ['Frêne', 'Orme', 'Pommier', 'Noisetier', 'Peuplier'], plantes: ['Ficaire', 'Primevère', 'Ail des ours', 'Lierre terrestre'],
    terrain: 'Sol calcaire à neutre, léger, sableux, souvent remué. Ripisylves, haies, vieux vergers.',
    expo: 'Lisières lumineuses. Commencer en bas et au sud, puis monter avec le printemps.',
    confusions: [
      { nom: 'Gyromitre', latin: 'Gyromitra esculenta', niveau: 'mortel', signe: 'Chapeau en forme de cervelle, sans alvéoles, brun-rouge. Intérieur cloisonné.' },
      { nom: 'Verpe de Bohême', latin: 'Verpa bohemica', niveau: 'à éviter', signe: 'Chapeau posé comme un dé à coudre, attaché seulement en haut du pied.' }
    ],
    refs: ['frene', 'anses', 'deces', 'vapko'],
    doute: 'Le frêne et les lisières sont confirmés. Orme, pommier, noisetier, peuplier et le goût du calcaire sont souvent cités par les cueilleurs, sans source solide retrouvée.'
  },
  {
    id: 'morille-conique', nom: 'Morille conique', latin: 'Morchella elata et proches', inat: 56830, inatNoms: /elata|importuna|tridentina|pulchella|eximia|Distantes|semilibera/, gbif: [2594626], teinte: 'printemps',
    saison: [0, 0, 1, 3, 3, 2, 0, 0, 0, 0, 0, 0], mois: [0, 0, 13, 56, 19, 13, 0, 0, 0, 0, 0, 0], nb: 16, ou: 'à moins de 70 km de Grenoble',
    alt: [400, 900, 1700, 2300], local: { nb: 19, bas: 731, med: 1407, haut: 2237 },
    arbres: { coupe: 1, ouvertc: .9, ouvertm: .9, ouvert: .8, sapinepicea: .8, mixtec: .8, conif: .8, conif2: .6, pinsylvestre: .6, meleze: .6, mixtef: .6, pins: .5, pincrochets: .55, pinnoir: .5, douglas: .5, hetre: .3, feuillus: .3, ouvertf: .5, herbe: .3, lisiere: .5, hors: .2 },
    sol: { calcaire: 1, neutre: .95, acide: .75 }, chaleur: .3,
    meteo: { t: [6, 8.1, 10.4, 11.1], p: [27, 44, 90], nb: 27, tmed: 8.8 },
    resume: 'La morille noire de montagne, d’avril à juin selon l’altitude. À chercher sous les résineux, sur les coupes, les dépôts d’écorces et les places à feu.',
    danger: 'Crue ou mal cuite, la morille peut tuer : deux décès parmi 446 intoxications en France entre 2010 et 2020. La cuire 15 minutes à l’eau bouillante, ou 20 à 30 minutes à la poêle, même séchée puis trempée. Jeter l’eau de trempage et l’eau de cuisson. En grande quantité, elle peut aussi donner vertiges et tremblements.',
    description: [['Chapeau', 'En cône, brun à noir, avec des côtes verticales bien alignées et un petit sillon à la jonction du pied.'], ['Intérieur', 'Creux d’un seul tenant.'], ['Pied', 'Blanchâtre à crème, creux.']],
    copains: ['Épicéa', 'Sapin', 'Pins', 'Mélèze'], plantes: ['Tussilage', 'Pétasite', 'Fraisier des bois', 'Épilobe en épi'],
    terrain: 'Sol remué : coupes de l’année passée, dépôts de bois, places à feu, talus de piste.',
    expo: 'Clairières ensoleillées juste après la fonte.',
    confusions: [
      { nom: 'Gyromitre', latin: 'Gyromitra esculenta', niveau: 'mortel', signe: 'Le piège principal : mêmes résineux, même saison. Chapeau en cervelle, sans alvéoles, intérieur cloisonné.' },
      { nom: 'Verpe de Bohême', latin: 'Verpa bohemica', niveau: 'à éviter', signe: 'Chapeau attaché seulement en haut du pied, comme un dé à coudre.' }
    ],
    refs: ['conique', 'anses', 'deces', 'vapko'],
    doute: 'Seulement 16 relevés près de Grenoble : saison et altitudes sont un ordre d’idée.'
  },
  {
    id: 'truffe-noire', nom: 'Truffe noire', latin: 'Tuber melanosporum', inat: 120281, gbif: [5258468], teinte: 'pierre',
    saison: [3, 3, 2, 0, 0, 0, 0, 0, 0, 0, 1, 3], mois: [14, 23, 9, 0, 0, 5, 5, 5, 0, 9, 0, 32], nb: 165, ou: 'en France',
    alt: [0, 200, 600, 1000],
    arbres: { chenevert: 1, ouvertf: 1, chenes: .9, ouvertm: .5, feuillus: .4, feuillus2: .4, pinnoir: .4, pinsylvestre: .3, lande: .4, lisiere: .35 },
    sol: { calcaire: 1, neutre: .35, acide: 0 }, chaleur: .9,
    resume: 'Elle pousse sous terre, sur calcaire et en terrain ouvert. Sans chien, on repère surtout le brûlé : un rond sans herbe au pied de l’arbre.',
    description: [['Dehors', '2 à 10 cm, noire, couverte de petites verrues en facettes.'], ['Chair', 'Noir violacé à maturité, parcourue de fines veines blanches.'], ['Odeur', 'Très forte quand elle est mûre.']],
    copains: ['Chêne pubescent', 'Chêne vert', 'Noisetier', 'Tilleul'], plantes: ['Buis', 'Genévrier', 'Brome dressé', 'Thym'],
    terrain: 'Sol calcaire, caillouteux et drainant, pH de 7,7 à 8,3. Optimum entre 200 et 400 m d’altitude.',
    expo: 'Plein soleil, terrain ouvert.',
    pluie: 'Elle se joue l’été : un à trois orages en août, soit 50 à 100 mm, et un hiver sans fortes gelées.',
    regle: 'Toujours demander l’accord du propriétaire : sans lui, prendre une seule truffe est un délit. Pas de pioche ni de ratissage, qui abîment la truffière.',
    confusions: [
      { nom: 'Scléroderme', latin: 'Scleroderma citrinum', niveau: 'toxique', signe: 'Affleure au sol. Peau épaisse et claire, intérieur noir uniforme, sans veines blanches.' },
      { nom: 'Truffe brumale', latin: 'Tuber brumale', niveau: 'sans danger', signe: 'Très proche, veines plus larges, odeur plus musquée. Comestible, moins cotée.' }
    ],
    refs: ['guide', 'truffes', 'loi'],
    doute: 'Altitude, pH et pluie viennent d’une fiche faite pour la Provence : à prendre avec prudence en Isère. Les confusions viennent de la connaissance courante.'
  },
  {
    id: 'truffe-bourgogne', nom: 'Truffe de Bourgogne', latin: 'Tuber aestivum', inat: 352626, gbif: [7364443], teinte: 'pierre',
    saison: [2, 0, 0, 0, 1, 2, 2, 2, 2, 3, 3, 3], mois: [10, 20, 0, 5, 5, 25, 15, 5, 10, 5, 0, 0], nb: 35, ou: 'en France',
    alt: [100, 300, 1000, 1400],
    arbres: { chenes: .95, feuillus: .9, hetre: .85, feuillus2: .7, pinnoir: .6, mixtef: .7, ouvertf: .7, chenevert: .5, pinsylvestre: .5, mixtec: .35, ouvertm: .5, lisiere: .3 },
    sol: { calcaire: 1, neutre: .6, acide: .05 }, chaleur: 0,
    resume: 'Plus montagnarde que la noire, elle accepte l’ombre. La même espèce donne la truffe d’été de mai à septembre, plus douce.',
    description: [['Dehors', '2 à 10 cm, noire, à grosses verrues en pyramide.'], ['Chair', 'Noisette à chocolat, avec des veines blanches ramifiées.'], ['Odeur', 'Noisette et sous-bois.']],
    copains: ['Chênes', 'Hêtre', 'Charme', 'Noisetier', 'Tilleul'], plantes: ['Lierre', 'Cornouiller', 'Troène'],
    terrain: 'Sol calcaire à neutre, pH de 7 à 8, riche en argile mais sans eau qui stagne.',
    expo: 'Sous-bois clair à moyennement dense.',
    pluie: 'Il lui faut un été arrosé : 60 à 130 mm en juin, juillet et août.',
    regle: 'Toujours demander l’accord du propriétaire : sans lui, prendre une seule truffe est un délit.',
    confusions: [
      { nom: 'Scléroderme', latin: 'Scleroderma citrinum', niveau: 'toxique', signe: 'Affleure au sol. Peau épaisse et claire, intérieur noir uniforme, sans veines blanches.' }
    ],
    refs: ['guide', 'truffes', 'loi'],
    doute: 'Le pH et la pluie viennent d’une fiche faite pour la Provence : à prendre avec prudence en Isère. La confusion vient de la connaissance courante.'
  },
  {
    id: 'coulemelle', nom: 'Coulemelle', latin: 'Macrolepiota procera', inat: 63401, gbif: [8914748], teinte: 'pre',
    saison: [0, 0, 0, 0, 0, 1, 1, 2, 3, 3, 2, 0], mois: [0, 0, 0, 2, 0, 4, 2, 11, 32, 39, 11, 1], nb: 116, ou: 'à moins de 70 km de Grenoble',
    alt: [100, 300, 1600, 2100], local: { nb: 138, bas: 339, med: 877, haut: 1596 },
    arbres: { lisiere: .9, herbe: .9, ouvertf: .9, ouvertm: .9, ouvertc: .8, ouvert: .8, lande: .75, coupe: .7, feuillus: .6, feuillus2: .6, chenes: .55, chataignier: .55, mixtef: .55, mixtec: .45, sapinepicea: .45, conif: .4, hetre: .45, pinsylvestre: .5, pins: .45, meleze: .5, peuplier: .4, hors: .4 },
    sol: { calcaire: .9, neutre: 1, acide: 1 }, chaleur: .2,
    meteo: { t: [7.6, 8.7, 14.4, 16.5], p: [44, 55, 73], nb: 110, tmed: 11.1 },
    resume: 'Le grand parasol des lisières et des prés. La plus signalée sur iNaturalist autour de Grenoble, de la plaine à 1 600 m.',
    description: [['Chapeau', '10 à 30 cm, en parasol, avec un mamelon au centre et des écailles brunes sur fond crème.'], ['Dessous', 'Des lames blanches qui ne touchent pas le pied.'], ['Pied', '15 à 40 cm, élancé, tigré de brun, avec un anneau double qui coulisse.'], ['Chair', 'Blanche, elle ne rougit pas. Le pied est trop fibreux pour être mangé.']],
    copains: ['Lisières de feuillus', 'Clairières', 'Prés en bordure de bois'], plantes: ['Graminées', 'Fougère aigle', 'Ronce'],
    terrain: 'Presque tous les sols, plutôt légers et drainés.',
    expo: 'Lumière : lisières, clairières, talus herbeux. L’Anses déconseille de cueillir dans les pâturages.',
    confusions: [
      { nom: 'Petites lépiotes', latin: 'Lepiota brunneoincarnata', niveau: 'mortel', signe: 'Souvent 3 à 4 cm, pied non tigré, pas d’anneau coulissant. Ne jamais garder une lépiote de moins de 10 cm.' },
      { nom: 'Amanite phalloïde', latin: 'Amanita phalloides', niveau: 'mortel', signe: 'Un sac blanc à la base du pied, anneau fixe. Toujours déterrer le pied entier. Ses toxines résistent à la cuisson.' },
      { nom: 'Lépiote des jardins', latin: 'Chlorophyllum brunneum', niveau: 'toxique', signe: 'Pied lisse, chair qui vire aussitôt à l’orange rougeâtre. Jardins et composts.' }
    ],
    refs: ['amanite', 'lepiote', 'foie'],
    doute: 'Les milieux viennent de la connaissance courante, sans source précise retrouvée.'
  }
];

export const parId = Object.fromEntries(ESPECES.map(e => [e.id, e]));

/** Retrouve l'espèce de l'app à partir d'un nom scientifique iNaturalist ou GBIF. */
export function especeDepuisNom(nom = '') {
  if (/^(Morchella|Distantes|Rufescentia|Mitrophora)/.test(nom)) {
    if (/^Rufescentia/.test(nom)) return parId['pied-mouton'];
    return ESPECES.find(e => e.inatNoms && e.inatNoms.test(nom)) || parId['morille-commune'];
  }
  if (/^Cantharellus/.test(nom)) return parId.girolle;
  if (/^Hydnum/.test(nom)) return parId['pied-mouton'];
  if (/^Craterellus lutescens|^Craterellus aurora/.test(nom)) return parId['chanterelle-jaune'];
  return ESPECES.find(e => nom.startsWith(e.latin)) || null;
}
