# DataLab AI — Guide complet de recette manuelle, Phases 1 à 6

Version du guide : 18 décembre 2026. Explications en français ; libellés de l'application conservés en anglais. **Aucun test manuel n'est déclaré réussi dans ce document.** La Phase 7 n'est pas commencée.

## Sommaire et parcours conseillé

1. [Règles, vocabulaire et niveaux](#1-règles-vocabulaire-et-niveaux)
2. [Démarrage et navigation](#2-démarrage-et-navigation)
3. [Jeux de données, licences et compatibilité](#3-jeux-de-données-licences-et-compatibilité)
4. [Images : TrashNet](#4-images--trashnet)
5. [Classification de tableau : Bank Marketing](#5-classification-de-tableau--bank-marketing)
6. [Régression : immobilier](#6-régression--immobilier)
7. [Classification de texte : SMS](#7-classification-de-texte--sms)
8. [Clustering : clients grossistes](#8-clustering--clients-grossistes)
9. [Cycle de sauvegarde, import et persistance des cinq moteurs](#9-cycle-de-sauvegarde-import-et-persistance-des-cinq-moteurs)
10. [Fonctions complémentaires](#10-fonctions-complémentaires)
11. [Erreurs et limites](#11-erreurs-et-limites)
12. [Annexes : fichiers de test et préparation locale](#12-annexes--fichiers-de-test-et-préparation-locale)
13. [Résultats automatiques, compte rendu et checklist](#13-résultats-automatiques-compte-rendu-et-checklist)

## 1. Règles, vocabulaire et niveaux

### Protéger vos projets

- Utilisez votre navigateur et votre profil habituels, avec **exactement la même adresse**, y compris `localhost` ou `127.0.0.1` et le port. Ces deux noms correspondent à des stockages différents.
- Ne videz pas les données du site, le cache global du navigateur, IndexedDB ou localStorage. Ne désinstallez rien. Le mode privé n'est pas adapté au test de persistance.
- Créez seulement des projets préfixés `MANUEL -`. Réservez `JETABLE -` aux erreurs et suppressions. Ne supprimez jamais un ancien projet pour libérer de la place pendant cette recette.
- Gardez les fichiers originaux hors du navigateur. Exportez les modèles importants avant une manipulation. Vérifiez `Saved locally` et le statut de sauvegarde du **modèle**, pas seulement celui du projet.
- Un ZIP de modèle contient les paramètres appris ; il ne contient pas le projet complet. Le **Project source backup** contient les données sources et les réglages, mais **pas les modèles, expériences, évaluations ni données préparées**. Gardez les deux exports séparément.
- `Unload` retire un modèle de la mémoire de travail, pas sa copie sauvegardée. Trois modèles au maximum peuvent être chargés, tous moteurs confondus. La bibliothèque a aussi une limite globale de 25 copies / 100 MiB ; ne cherchez pas à remplir le stockage réel.
- Tous les temps indiqués ci-dessous sont des **estimations de durée de test**, pas des mesures de performance. Le téléchargement initial des poids MobileNet et la préparation des images peuvent prendre plusieurs minutes.

### Petit vocabulaire

| Mot dans l'interface | Signification pratique |
| --- | --- |
| Dataset | Votre ensemble d'exemples : images, lignes ou messages. |
| Feature / input | Colonne ou information donnée au modèle. |
| Target / label | Réponse à apprendre : `yes/no`, prix, `ham/spam`. Le clustering n'a pas de cible. |
| Train / training | Exemples utilisés pour apprendre. |
| Validation | Exemples pour comparer les réglages ; ne choisissez pas le modèle avec le test final. |
| Test | Exemples mis de côté pour l'évaluation finale. Les consulter plusieurs fois rend l'analyse exploratoire. |
| Prepare / preprocessing | Préparer les colonnes, valeurs manquantes, mots et partitions avant l'apprentissage. |
| Snapshot | Version figée des données préparées et de leurs réglages. |
| Scaling `standard` | Mettre les nombres sur des échelles comparables. Le modèle conserve cette transformation. |
| Imputation `median` | Remplacer un nombre manquant par une valeur calculée sur l'apprentissage. |
| Score | Sortie du modèle ; `90 %` ne garantit pas 90 % de chances d'avoir raison. |
| Baseline | Réponse très simple servant de point de comparaison. |
| Epoch | Un passage sur les exemples d'apprentissage d'images. Tous les moteurs n'utilisent pas des epochs. |
| K / centroid / distance | Nombre de groupes / centre appris / éloignement à un centre. Une distance n'est pas une probabilité. |
| TF-IDF | Représentation des messages à partir des mots observés pendant l'apprentissage. Ce moteur n'est pas un assistant génératif. |

### Trois niveaux

| Niveau | But | Tests | Budget indicatif |
| --- | --- | --- | --- |
| 1 — Smoke | Vérifier démarrage, projets et écrans sans longue formation | SYS-01 à SYS-07 | 20–40 min |
| 2 — Fonctionnel | Faire les cinq parcours complets, puis sauvegarde et fonctions communes | IMG/TAB/REG/TXT/CLU, CYC-01 à CYC-05, FUN-01, FUN-03 à FUN-08, FUN-10 | Plusieurs séances de 30–90 min ; images en plus |
| 3 — Limites et appareils | Caméra réelle, petit écran, annulation et erreurs contrôlées | SYS-08, FUN-02, FUN-09, ERR-01 à ERR-12 | 1–3 h, éventuellement réparties |

Pour chaque cas : cochez la case seulement après vos observations. Reportez-les dans [la checklist courte](MANUAL-TESTING-CHECKLIST.md). Pour une action indisponible faute de prérequis, laissez `Not tested` et notez la raison ; ne la marquez pas automatiquement `Failed`.

## 2. Démarrage et navigation

<a id="sys-01"></a>

### SYS-01 — Démarrer depuis PowerShell — Niveau 1

**Objectif :** afficher l'application locale. **Prérequis :** dossier existant et environnement Node/npm déjà installé. **Durée :** 3–10 min.

1. Ouvrez PowerShell dans le menu Démarrer.
2. Copiez ces commandes, une ligne à la fois :

   ```powershell
   Set-Location -LiteralPath 'C:\Users\Ahlem\Desktop\DataLab Project\datalab-ai'
   node --version
   npm.cmd --version
   Test-Path -LiteralPath '.\node_modules'
   npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
   ```

3. Attendez l'adresse `http://127.0.0.1:5173/`, puis ouvrez-la dans votre navigateur habituel. Si vos projets étaient sur `http://localhost:5173/`, gardez cette adresse et démarrez avec `--host localhost` à la place de `--host 127.0.0.1`.
4. Laissez PowerShell ouvert. Attendez la fin de la restauration locale avant de cliquer plusieurs fois.
5. Vérifiez la présence de `DataLab AI`, de la barre latérale et de l'écran d'accueil ou du projet rouvert.

**Résultat attendu :** interface lisible, pas de page blanche ou d'erreur bloquante. Un chargement initial du moteur d'images est normal ; aucun compte n'est nécessaire.

**Problèmes / solutions :** utilisez `npm.cmd`, pas `npm`, si `npm.ps1` est bloqué. Si Node manque ou si `node_modules` vaut `False`, notez « environnement incomplet » : n'exécutez pas d'installation pour ce test. Si Vite indique qu'un autre serveur utilise ce projet/port, ouvrez d'abord l'adresse existante ; ne lancez pas plusieurs serveurs et ne supprimez pas les verrous. Arrêtez votre serveur avec `Ctrl+C` uniquement quand vous avez terminé, après sauvegarde.

- [ ] SYS-01 réussi manuellement.

<a id="sys-02"></a>

### SYS-02 — Retrouver les projets déjà sauvegardés — Niveau 1

**Objectif :** reprendre votre travail sans réimporter les données. **Prérequis :** SYS-01 et au moins un projet sauvegardé. **Durée :** 3–5 min.

1. Cliquez `My Projects` dans la barre latérale.
2. Cliquez `Refresh projects & storage` et attendez la fin de la lecture.
3. Repérez un projet connu par son nom et son type ; cliquez `Open project`.
4. Vérifiez son nom en haut, ses lignes/images et ses réglages dans `Import Data` / `Prepare Data`.
5. Si un modèle n'est pas chargé, passez par `Export` et le bouton `Restore ... model` du moteur, ou par `Model Library` → `Load & test`. Cela ne réentraîne pas le modèle.

**Résultat attendu :** données et réglages restaurés. Des poids absents de la mémoire après réouverture sont normaux ; ils se restaurent explicitement. Une formation interrompue ne reprend pas à son dernier calcul.

**Problèmes / solutions :** une liste vide peut venir d'un autre profil, de `localhost` au lieu de `127.0.0.1`, ou d'un autre port. Revenez à l'adresse/profil d'origine ; ne videz aucun stockage. Si vous n'aviez aucun projet, marquez ce cas `Not tested` puis refaites-le après CYC-01.

- [ ] SYS-02 réussi manuellement.

<a id="sys-03"></a>

### SYS-03 — Accueil, barre latérale et retour navigateur — Niveau 1

**Objectif :** vérifier les déplacements entre les grands écrans. **Prérequis :** SYS-01. **Durée :** 3–5 min.

1. Cliquez `Overview`, puis `Get Started` sur l'accueil.
2. Vérifiez que `My Projects` s'affiche.
3. Visitez `Explore engines` : les cinq types doivent être disponibles.
4. Visitez `Model Library`, puis `Settings & privacy`.
5. Utilisez les boutons Précédent / Suivant du navigateur. Attendez que le contenu affiché corresponde à l'adresse avant de juger le résultat.
6. Avec la touche `Tab`, déplacez le focus ; utilisez `Entrée` sur un lien et repérez `Skip to content`.

**Résultat attendu :** le bon écran apparaît, le focus est visible et aucun projet n'est effacé par la navigation.

**Problèmes / solutions :** un court délai de rendu est normal ; un écran qui reste masqué, un bouton inatteignable au clavier ou une page blanche persistante est à signaler avec capture et URL.

- [ ] SYS-03 réussi manuellement.

<a id="sys-04"></a>

### SYS-04 — Créer un projet de chaque type — Niveau 1

**Objectif :** vérifier que les cinq moteurs sont accessibles. **Prérequis :** SYS-01 ; cinq places libres dans la limite des projets. **Durée :** 5–10 min.

1. Ouvrez `My Projects` → `Create Project`.
2. Dans `Project type`, choisissez `Image Classification`.
3. Dans `Project name`, saisissez `MANUEL - Images`. Validez avec `Create project`.
4. Vérifiez le nom en haut. Sans données préparées, l'entraînement doit être bloqué avec une explication.
5. Revenez à `My Projects` et recommencez pour `Tabular Classification`, `Regression`, `Text Classification`, `Clustering`, avec les noms `MANUEL - Bank`, `MANUEL - Immobilier`, `MANUEL - SMS`, `MANUEL - Wholesale`.
6. Dans un formulaire de création supplémentaire, laissez le nom vide : ne créez rien ; vérifiez que la validation est bloquée, puis annulez.

**Résultat attendu :** cinq cartes distinctes ; aucun entraînement automatique. Les anciens projets restent présents.

**Problèmes / solutions :** si la limite de 20 projets est atteinte, réutilisez un projet de test vide ou marquez le cas bloqué ; ne supprimez pas un projet personnel. Une commande `Create project` dans le formulaire est différente de `Create Project` qui ouvre le formulaire.

- [ ] SYS-04 réussi manuellement.

<a id="sys-05"></a>

### SYS-05 — Recherche, filtre, tri et renommage — Niveau 1

**Objectif :** retrouver et renommer un projet sans perdre son identité. **Prérequis :** SYS-04. **Durée :** 3–6 min.

1. Dans `My Projects`, utilisez `Search projects` avec `MANUEL`.
2. Changez `Project type filter` pour ne garder que `Clustering` ; retirez ensuite le filtre avec `All five engines`.
3. Essayez le tri `Recently accessed`, puis `Last modified`.
4. Sur `MANUEL - Wholesale`, cliquez `Rename project`.
5. Saisissez `MANUEL - Wholesale renommé` dans `New project name`, puis `Apply project name`.
6. Attendez le nouveau nom sur la carte, ouvrez-la et vérifiez le même nom en haut.

**Résultat attendu :** filtre et recherche ne suppriment rien ; le projet renommé conserve ses données.

**Problèmes / solutions :** retirez recherche et filtre si une carte semble disparaître. Attendez la fin de la sauvegarde et le nouveau nom avant l'action suivante.

- [ ] SYS-05 réussi manuellement.

<a id="sys-06"></a>

### SYS-06 — Dupliquer puis supprimer uniquement une copie jetable — Niveau 1

**Objectif :** vérifier une copie indépendante et la confirmation de suppression. **Prérequis :** un projet `MANUEL -` ; aucune opération active. **Durée :** 5–8 min.

1. Sur sa carte, cliquez `Duplicate project` et attendez la carte dont le nom finit par `copy`.
2. Renommez seulement cette copie `JETABLE - Copie navigation` avec SYS-05.
3. Ouvrez la copie : données et réglages éditables sont copiés ; expériences et modèles ne sont pas dupliqués comme nouvel historique entraîné.
4. Revenez à `My Projects`. Sur **cette copie**, cliquez `Delete project`.
5. Cliquez `Cancel deletion` ou appuyez sur `Échap` : la copie doit rester.
6. Recommencez sur la même copie et cliquez `Confirm project deletion`.
7. Vérifiez que le projet original et tous les autres projets restent présents.

**Résultat attendu :** copie indépendante, annulation sans suppression, puis suppression limitée à la copie confirmée.

**Problèmes / solutions :** ne confirmez jamais si le nom n'est pas `JETABLE - Copie navigation`. La duplication n'est pas une sauvegarde complète des historiques/modèles.

- [ ] SYS-06 réussi manuellement.

<a id="sys-07"></a>

### SYS-07 — Workflow, bibliothèque et réglages — Niveau 1

**Objectif :** repérer tous les écrans utiles. **Prérequis :** un projet `MANUEL -` ouvert. **Durée :** 5–8 min.

1. Cliquez successivement `Import Data` → `Prepare Data` → `Train Model` → `Evaluate` → `Predict` → `Export`.
2. Revenez à `Import Data`. Les sous-sections Dataset Studio sont `Overview`, `Data Import`, `Data Preview`, `Data Quality`, `Labels and Features`, `Preparation`.
3. Ouvrez `Advanced tools & diagnostics` pour repérer `Benchmark` et les outils propres au moteur. Ce menu n'est pas la case d'options avancées de Training Studio.
4. Ouvrez `New to machine learning? Quick glossary`.
5. Ouvrez `Model Library` : liste ou message de bibliothèque vide, recherche, filtre et import doivent être compréhensibles.
6. Ouvrez `Settings & privacy` : vérifiez `Local storage`, `Project source backup`, `Privacy`, `Environment`. N'effacez rien.

**Résultat attendu :** boutons indisponibles expliqués si aucune préparation/aucun modèle ; affichage local du stockage sans promesse de quota garanti.

**Problèmes / solutions :** `Prepare Data` peut ouvrir d'abord les choix d'entrées ; cliquez ensuite la sous-section `Preparation`. `Predict` est le nom du jalon ; l'écran ouvert s'appelle Playground. Les outils historiques sont parfois sous `Existing detailed tools and diagnostics` ou `Original prediction tools and diagnostics`.

- [ ] SYS-07 réussi manuellement.

<a id="sys-08"></a>

### SYS-08 — Lisibilité, petit écran et clavier — Niveau 3

**Objectif :** vérifier que l'interface reste utilisable sans souris et sur écran étroit. **Prérequis :** un projet de test, idéalement entraîné. **Durée :** 10–15 min.

1. À environ 1440 pixels de large, visitez Dataset Studio, Training Studio, Evaluate, Playground, Model Library et Settings.
2. Réduisez la fenêtre à environ 390 pixels, ou utilisez l'émulation mobile des outils du navigateur (`F12` → barre d'appareils). Ne changez ni profil ni adresse.
3. Ouvrez le menu mobile de la barre latérale, choisissez `My Projects`, puis rouvrez le projet.
4. Vérifiez le retour à la ligne des boutons et le défilement horizontal **dans les tableaux** ; la page entière ne devrait pas déborder inutilement.
5. Avec `Tab`, `Maj+Tab`, `Entrée` et `Échap`, testez une boîte de dialogue de renommage puis annulez-la.
6. Revenez à la taille normale. Si possible, répétez l'affichage sur un appareil réel ; sur un autre appareil, ne vous attendez pas à retrouver le stockage de ce PC.

**Résultat attendu :** textes lisibles, champs accessibles et focus visible, menu ouvrable/fermable. Les calculs sur téléphone peuvent être plus lents ; aucun objectif chiffré n'est imposé.

**Problèmes / solutions :** indiquez largeur, zoom, navigateur et capture pour un chevauchement. Un tableau défilant n'est pas à lui seul un bug. L'émulation ne remplace pas l'essai d'une caméra ou des performances réelles du téléphone.

- [ ] SYS-08 réussi manuellement.

## 3. Jeux de données, licences et compatibilité

Sources officielles consultées le 18 décembre 2026. Les liens ZIP ci-dessous sont les adresses de téléchargement publiées ; le présent travail documentaire n'a pas téléchargé ni entraîné ces jeux. Gardez aussi les notices des auteurs. Pour un fichier transformé, notez « sous-ensemble / colonnes renommées / conversion CSV » avec l'attribution.

| Moteur | Jeu réel et licence annoncée | Téléchargement exact et fichier | Adaptation nécessaire |
| --- | --- | --- | --- |
| Image Classification | [TrashNet, Gary Thung / Mindy Yang](https://github.com/garythung/trashnet), dépôt sous [MIT](https://github.com/garythung/trashnet/blob/master/LICENSE) | [dataset-resized.zip](https://raw.githubusercontent.com/garythung/trashnet/master/data/dataset-resized.zip) ; [page du fichier si le lien direct ne fonctionne pas](https://github.com/garythung/trashnet/blob/master/data/dataset-resized.zip) | Extraire ; choisir seulement `paper`, `plastic`, `metal`, 40 images/classe au début. Ne pas importer les six classes ni tout le jeu : limites de l'app = 2–5 classes / 500 images. Conserver la licence du dépôt et la provenance des images. |
| Tabular Classification | [Bank Marketing, Moro / Rita / Cortez, UCI](https://archive.ics.uci.edu/dataset/222/bank+marketing), CC BY 4.0 affichée sur cette page | [ZIP officiel](https://archive.ics.uci.edu/static/public/222/bank+marketing.zip) → extraire aussi `bank.zip` → `bank.csv` | Utiliser la petite version `bank.csv` (4 521 lignes), pas `bank-full.csv`. Annexe B : 1 000 premières lignes, exportées en CSV à virgules ; conserver le reste. |
| Regression | [Real Estate Valuation, I-Cheng Yeh, UCI](https://archive.ics.uci.edu/dataset/477/real+estate+valuation+data+set), CC BY 4.0 | [ZIP officiel](https://archive.ics.uci.edu/static/public/477/real+estate+valuation+data+set.zip) → `Real estate valuation data set.xlsx` | 414 lignes. **XLSX n'est pas importable directement** : annexe C, conversion locale en `housing-manual.csv`, sans installer de logiciel. Alternative plus petite à California Housing complet, qui dépasse les 10 000 lignes autorisées sans sous-échantillonnage. |
| Text Classification | [SMS Spam Collection, Almeida / Hidalgo, UCI](https://archive.ics.uci.edu/dataset/228/sms+spam+collection), CC BY 4.0 affichée par UCI ; conserver également le README et la provenance du corpus | [ZIP officiel](https://archive.ics.uci.edu/static/public/228/sms+spam+collection.zip) → `SMSSpamCollection` | Fichier tabulé sans en-tête, pas un CSV prêt à importer. Annexe D : conversion en colonnes `label,text`, petit sous-ensemble de messages réels. |
| Clustering | [Wholesale Customers, Margarida Cardoso, UCI](https://archive.ics.uci.edu/dataset/292/wholesale+customers), CC BY 4.0 | [ZIP officiel](https://archive.ics.uci.edu/static/public/292/wholesale+customers.zip) → `Wholesale customers data.csv` | 440 lignes, CSV directement compatible. Choisir les six dépenses ; exclure `Channel` et `Region`. Aucun label/cible à choisir, même si la fiche UCI donne un rôle « Target » à Region. |

Les licences UCI ci-dessus demandent l'attribution lors du partage/adaptation ; lien commun : [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Il n'est pas nécessaire de suivre les instructions Python/Torch présentes dans certains dépôts : DataLab calcule dans votre navigateur.

### Limites utiles avant de commencer

| Élément | Limite actuelle / choix conseillé |
| --- | --- |
| CSV source | 10 MB, 10 000 lignes, 50 colonnes, UTF-8, en-têtes uniques ; un seul CSV à la fois |
| Images | JPG/PNG/WebP, 10 MiB/image selon la validation ; 500 images maximum ; au moins 30 images uniques valides et groupes suffisants par classe |
| Texte | 10 000 caractères/document, 10 000 documents, vocabulaire au plus 5 000 termes ; commencer petit |
| Partitions supervisées | `Train ratio` 0.70, `Validation ratio` 0.15, `Test ratio` 0.15, `Split seed` 42 ; effectifs réels ajustés par groupes/classes |
| Clustering | Pas de train/validation/test supervisé ; choisir explicitement `exploratory` ou `heldout` |
| Lots de prédiction | 100 lignes CSV / 2 MiB ; images : 20 fichiers / 32 MiB au total, contrôles individuels conservés |
| Historique de prédiction | 100 sorties maximum ; mémoire de session par défaut ; persistance ordinaire opt-in ; caméra jamais persistée |
| Source backup | 8 MiB de sources + aperçus binaires et 2 MiB de métadonnées, dans les limites ZIP existantes ; peut refuser un projet d'images pourtant valide |

## 4. Images : TrashNet

<a id="img-01"></a>

### IMG-01 — Télécharger et isoler les images — Niveau 2

**Objectif :** disposer d'un petit jeu réel compatible. **Prérequis :** liens TrashNet de la section 3 ; espace disque local. **Durée :** 10–20 min + téléchargement.

1. Téléchargez `dataset-resized.zip` depuis la section 3. Dans l'Explorateur Windows, clic droit → `Extraire tout`.
2. Trouvez le dossier `dataset-resized` contenant les sous-dossiers de classes.
3. Utilisez l'annexe A pour copier, sans déplacer les originaux, 40 images `paper`, 40 `plastic`, 40 `metal` dans trois dossiers d'import.
4. Gardez 10 autres images de chaque classe dans un dossier `reserve`, **hors** du dossier choisi pour l'import.
5. Dans `My Projects`, ouvrez `MANUEL - Images` ou créez-le : type `Image Classification`.

**Résultat attendu :** 120 fichiers à importer dans trois classes ; réserve séparée ; originaux conservés. La réserve aide à essayer des fichiers non importés, mais n'est pas un nouvel audit indépendant du corpus.

**Problèmes / solutions :** n'importez pas le ZIP dans le sélecteur d'images. Si vous avez six classes ou plus de 500 fichiers, vous avez choisi le corpus complet au lieu du sous-ensemble. Les vues d'un même objet peuvent être liées : les groupes doivent refléter les liens connus, pas servir à contourner la validation.

- [ ] IMG-01 réussi manuellement.

<a id="img-02"></a>

### IMG-02 — Importer, voir les images et vérifier les classes — Niveau 2

**Objectif :** contrôler que chaque image a la bonne réponse. **Prérequis :** IMG-01. **Durée :** 10–15 min.

1. Dans le projet, ouvrez `Import Data` → `Data Import`.
2. Cliquez `Choose labeled image folder` et choisissez le dossier d'import contenant seulement `paper`, `plastic`, `metal`.
3. Dans `Review inferred folder labels`, vérifiez dossier, effectif et classe ; cliquez `Confirm folder labels and import`.
4. Si le navigateur ne propose pas le choix de dossier : `Labels and Features` → `New class`, ajoutez successivement `paper`, `plastic`, `metal` avec `Add class`. Dans `Data Import`, choisissez `Import / batch target class`, sélectionnez les 40 images correspondantes et répétez pour chaque classe.
5. Dans `Overview`, contrôlez images/classes et nombre non étiqueté. Dans `Data Preview`, recherchez un nom de fichier, filtrez une classe, changez de page et ouvrez des aperçus.
6. Dans `Data Quality`, examinez distribution, doublons, conflits et groupes indépendants. Dans `Labels and Features`, vérifiez les trois noms.

**Résultat attendu :** images lisibles et correctement étiquetées ; environ 120 importées si tous les fichiers sont acceptés. Des rejets individuels doivent expliquer pourquoi, sans supprimer les fichiers valides.

**Problèmes / solutions :** remplacez un fichier rejeté par une autre image de la même classe, sans prendre celle réservée à votre comparaison. Une image non étiquetée ne compte pas dans le minimum par classe. Ne renommez pas une classe après apprentissage pour faire croire que l'ancien modèle a changé de réponse.

- [ ] IMG-02 réussi manuellement.

<a id="img-03"></a>

### IMG-03 — Créer les partitions et préparer — Niveau 2

**Objectif :** préparer les entrées visuelles sans encore entraîner le classifieur. **Prérequis :** IMG-02, au moins 30 images uniques valides/classe ; réseau au premier téléchargement public de MobileNet. **Durée :** 3–15 min, parfois davantage sur CPU.

1. Ouvrez `Preparation` et vérifiez train 70 %, validation 15 %, test 15 %, `Seed` 42.
2. Si plusieurs photos représentent le même objet/session, affectez leur vrai `Shared group ID` dans `Data Preview` avec `Assign group`, avant de générer les partitions.
3. Cliquez `Generate split`. Vérifiez les effectifs par classe et `Leakage validation: Passed`.
4. Cliquez `Prepare dataset` et observez le nombre d'images traitées, le temps réel et les cache hits/misses.
5. Attendez `Prepared dataset` et les dimensions des features ; cliquez `Continue to Training`.

**Résultat attendu :** partitions sans chevauchement de groupes, features MobileNet finies, préparation prête. Les ratios sont des objectifs ; les nombres peuvent être ajustés pour préserver classes et groupes.

**Problèmes / solutions :** connexion bloquée au premier chargement des poids → vérifier réseau puis réessayer. Trop peu de groupes → ajouter des exemples réellement indépendants. Ne découpez pas artificiellement un seul groupe pour faire disparaître l'alerte. Un calcul lent mais dont le compteur avance n'est pas un plantage.

- [ ] IMG-03 réussi manuellement.

<a id="img-04"></a>

### IMG-04 — Entraîner et comparer deux expériences — Niveau 2

**Objectif :** apprendre trois classes et constater un historique réel. **Prérequis :** IMG-03 ; une place libre parmi les trois modèles chargés. **Durée :** 5–20 min.

1. Ouvrez `Train Model` → `Algorithm Selection` ; choisissez la carte `MobileNet V2 + classification head`.
2. Dans `Training Configuration`, cochez `Advanced mode — show supported settings`. Dans `Supported image head settings`, saisissez `Epochs` **5**, `Batch size` **16**, `Learning rate` **0.001**, `Initialization seed` **17**.
3. Cliquez `Start training`. Observez `Training Progress`, puis `Actual epoch metrics` : loss, accuracy et leurs valeurs de validation.
4. Attendez `completed`, le checkpoint restauré et la sauvegarde du modèle. Notez l'ID abrégé et le statut de poids dans `Experiment History`.
5. Si vous avez une deuxième place libre, refaites un entraînement indépendant avec `Epochs` **10**. Cochez les deux lignes dans la colonne `Compare` puis lisez `Model Comparison`.
6. Choisissez une expérience terminée, puis `Select model & continue to Evaluation`.

**Résultat attendu :** un nouvel ID par apprentissage, métriques réelles, sélection de checkpoint sur la validation. Les résultats peuvent varier malgré la seed : mélange des exemples et dropout ne sont pas entièrement déterministes. Une différence faible entre deux runs n'est pas une preuve de supériorité.

**Problèmes / solutions :** pas de `Quick Compare` automatique pour les images ; c'est une limite normale. Si trois modèles sont chargés, sauvegardez puis déchargez un modèle de test via `Export` → `Unload selected runtime head`, sans supprimer sa copie persistante. Les performances sur TrashNet ne garantissent pas celles de votre webcam.

- [ ] IMG-04 réussi manuellement.

<a id="img-05"></a>

### IMG-05 — Évaluer les images — Niveau 2

**Objectif :** lire les résultats sur la partie mise de côté. **Prérequis :** IMG-04 ; projet/snapshot d'origine conservé. **Durée :** 5–10 min.

1. Ouvrez `Evaluate` ; choisissez votre modèle dans le sélecteur `Trained model` de l'évaluation d'images.
2. Cliquez `Evaluate model` et attendez la fin du comptage des images.
3. Lisez `Performance Overview`, `Baseline comparison`, `Detailed Metrics`, `Visual Analysis`, `Error Analysis` et `Recommendations`.
4. Dans la matrice, cliquez une cellule hors diagonale ; vérifiez les exemples réels correspondants. Essayez `Row-normalized percentages`, puis revenez aux effectifs.
5. Notez accuracy, macro F1, rappel de chaque classe et effectifs. Passez à FUN-04 pour exporter un rapport.

**Résultat attendu :** nombres compatibles avec les images évaluées et absence d'exemples inventés. La diagonale correspond aux bonnes réponses. Un rappel faible pour `plastic` signifie que beaucoup de vrais plastiques ont été manqués.

**Problèmes / solutions :** un modèle importé sans sa source exacte peut prédire mais ne peut pas produire un nouveau test local. Des résultats `exploratory` après consultations répétées sont normaux. Ne fixez pas un objectif obligatoire de 90 % : une mauvaise accuracy peut être un résultat ML valide, pas un bug logiciel.

- [ ] IMG-05 réussi manuellement.

<a id="img-06"></a>

### IMG-06 — Prédire une image puis un petit lot — Niveau 2

**Objectif :** appliquer le modèle à de nouveaux fichiers. **Prérequis :** IMG-04 ; trois images de réserve ; modèle chargé. **Durée :** 5–10 min.

1. Cliquez `Predict`. Dans `Model Selection`, choisissez le bon `Trained model`.
2. Dans `Input Data`, choisissez une image réservée de papier, puis `Predict image`.
3. Notez le nom du modèle, la classe, tous les scores, `Abstention threshold` et la durée. Déplacez le seuil de **0.70** à **0.95** : les mêmes scores peuvent être présentés comme `Uncertain` ; déplacer le seuil ne réentraîne pas le modèle.
4. Recommencez avec une image de métal et de plastique. Une erreur est possible ; notez-la sans la corriger dans les fichiers de réserve.
5. Dans `Batch Predictions`, choisissez trois images réservées. Vérifiez `inputs ready` et l'absence de résultats avant de cliquer `Run batch predictions`.
6. Vérifiez les trois lignes dans l'ordre de sélection, puis `Download batch results CSV`.

**Résultat attendu :** scores réels, classe ou incertitude explicite, latence ; lot avec nombre de succès/échecs. Le CSV de résultats ne contient ni fichiers ni noms d'images. La caméra est testée séparément dans FUN-02.

**Problèmes / solutions :** une mauvaise classe sur une photo très différente de TrashNet n'est pas une panne d'import. Un fichier invalide doit avoir un message ou une erreur par ligne. N'utilisez pas les résultats de la réserve pour modifier sans cesse les réglages et annoncer ensuite un score indépendant.

- [ ] IMG-06 réussi manuellement.

<a id="img-07"></a>

### IMG-07 — Terminer le cycle sauvegarde et réouverture — Niveau 2

**Objectif :** vérifier les étapes 14–19 du workflow image. **Prérequis :** IMG-06. **Durée :** 10–20 min.

1. Faites **CYC-01 à CYC-05**, en utilisant la ligne `Image Classification` du tableau de la section 9.
2. Pour la comparaison avant/après, réutilisez exactement l'image de réserve de IMG-06 et le même seuil.
3. Notez séparément « modèle rechargé », « classes identiques », « scores comparés », « projet source retrouvé » et « carte téléchargée ».

**Résultat attendu :** modèle sauvegardé, Model Card, ZIP exporté/importé, prédiction cohérente et projet retrouvé après actualisation. Aucun nouvel entraînement n'est nécessaire pour restaurer des poids sauvegardés.

**Problèmes / solutions :** une miniature de projet retrouvée ne prouve pas que le modèle a été sauvegardé ; contrôlez la copie dans la bibliothèque. Les détails et solutions du cycle commun s'appliquent ici.

- [ ] IMG-07 réussi manuellement.

## 5. Classification de tableau : Bank Marketing

<a id="tab-01"></a>

### TAB-01 — Obtenir le bon CSV bancaire — Niveau 2

**Objectif :** apprendre une catégorie `yes/no` avec des données réelles. **Prérequis :** téléchargement UCI de la section 3. **Durée :** 5–10 min.

1. Téléchargez le ZIP Bank Marketing ; faites `Extraire tout`. Extrayez également le fichier `bank.zip` trouvé à l'intérieur.
2. Repérez **`bank.csv`**, la petite version. N'utilisez pas `bank-full.csv`, trop volumineux en lignes pour un import complet.
3. Exécutez l'annexe B dans une deuxième fenêtre PowerShell. Elle crée `bank-manual.csv` avec 1 000 lignes réelles et un en-tête, sans modifier l'original.
4. Dans `My Projects`, ouvrez/créez `MANUEL - Bank` de type `Tabular Classification`.

**Résultat attendu :** fichier UTF-8 prêt à importer ; cible nommée `y`, valeurs `yes` et `no`.

**Problèmes / solutions :** `bank-additional.csv` est une autre variante et n'a pas toutes les mêmes colonnes, notamment `balance`. Reprenez `bank.csv`. Le sous-ensemble initial est destiné à la recette, pas à une estimation représentative de toutes les campagnes.

- [ ] TAB-01 réussi manuellement.

<a id="tab-02"></a>

### TAB-02 — Importer et explorer — Niveau 2

**Objectif :** vérifier les colonnes et les avertissements avant d'apprendre. **Prérequis :** TAB-01. **Durée :** 5–10 min.

1. `Import Data` → `Data Import` → `File format options` : `Delimiter` = `Comma`, `Decimal format` = `Point` pour `bank-manual.csv`. Pour `bank.csv` original, ce serait `Semicolon`.
2. Dans `Drop a CSV here or choose a file`, sélectionnez `bank-manual.csv` et attendez le message d'acceptation.
3. Dans `Overview`, vérifiez 1 000 lignes et les colonnes. Dans `Data Preview`, recherchez `yes`, changez page et tri, puis retirez la recherche.
4. Dans `Data Quality`, consultez valeurs manquantes, doublons, distributions et alertes de type/identifiant.
5. Constatez que `unknown` est une valeur textuelle présente dans ce jeu ; ce n'est pas automatiquement une cellule vide.

**Résultat attendu :** chaque colonne est séparée et les lignes correspondent au fichier. Des classes déséquilibrées sont plausibles ; le logiciel ne doit pas fabriquer un équilibre 50/50.

**Problèmes / solutions :** une seule grande colonne signifie souvent mauvais séparateur. Si un CSV est déjà présent, choisissez `Keep current data` ou confirmez uniquement un remplacement intentionnel du projet de test. Ne remplacez pas un projet personnel.

- [ ] TAB-02 réussi manuellement.

<a id="tab-03"></a>

### TAB-03 — Choisir cible, entrées et préparation — Niveau 2

**Objectif :** donner uniquement des informations utilisables avant la réponse. **Prérequis :** TAB-02. **Durée :** 5–10 min.

1. `Prepare Data` → `Labels and Features`. Dans `Target`, choisissez **`y`**. Laissez décochée la confirmation des catégories encodées numériquement : ici les réponses sont déjà des mots.
2. Cochez seulement **`age`, `balance`, `job`, `marital`, `education`, `housing`, `loan`**. Si d'autres entrées sont cochées, décochez-les. Ne cochez jamais `y` comme entrée.
3. Excluez **`duration`** : c'est la durée de l'appel, inconnue avant cet appel, donc une fuite d'information pour une prédiction préalable. Laissez aussi les autres colonnes non sélectionnées pour ce premier essai ; ce n'est pas une affirmation qu'elles sont toutes inutiles.
4. Ouvrez `Preparation` → `Optional cleaning, preprocessing and split settings`. Choisissez `Numerical imputation` = `median`, `Scaling` = `standard`, `Unknown categories` = `Reserved unknown bucket with warning`, `Group column` = `None`.
5. Gardez `Train ratio` 0.70, `Validation ratio` 0.15, `Test ratio` 0.15, `Split seed` 42. Laissez les exclusions vides et le retrait des doublons désactivé pour commencer ; les copies liées restent groupées lors de la partition.
6. Cliquez `Generate partitions & prepare`, vérifiez les effectifs/classes et `Continue to Training`.

**Résultat attendu :** préparation figée, `y` séparé des entrées, pas de test utilisé pour calculer les transformations. Les effectifs suivent approximativement 70/15/15 en respectant les groupes/classes.

**Problèmes / solutions :** pour une colonne mal reconnue, `Type override` permet `number` ou `category` ; ne transformez pas arbitrairement des mots en nombres. Trop peu d'exemples d'une classe ou un conflit de réponses doit être examiné, pas masqué par un changement de seed répété.

- [ ] TAB-03 réussi manuellement.

<a id="tab-04"></a>

### TAB-04 — Entraîner et comparer — Niveau 2

**Objectif :** obtenir une première référence simple et comparer sans utiliser le test final. **Prérequis :** TAB-03. **Durée :** 3–15 min.

1. `Train Model` → carte `Logistic Regression`, même si la recommandation suggère une forêt.
2. `Training Configuration` → cochez `Advanced mode — show supported settings` → ouvrez `Advanced model settings (optional)`.
3. Vérifiez `Learning rate` **0.1**, `Maximum iterations` **500**, `L2 regularization` **0.001**, `Convergence tolerance` **0.0000001**.
4. Cliquez `Train tabular model`. Attendez la fin et la sauvegarde ; notez validation accuracy, macro F1 et la baseline.
5. Pour une deuxième expérience, choisissez `Decision Tree`, `Maximum depth` **6**, `Minimum split samples` **2**, `Minimum leaf samples` **1**, puis entraînez. Ne changez pas les données préparées entre les deux.
6. Dans `Experiment History`, cochez `Compare` pour ces deux runs ; lisez `Model Comparison`. Sélectionnez une expérience, renseignez `Experiment name`, puis `Save experiment name` si vous voulez la reconnaître.
7. Cliquez `Select model & continue to Evaluation` sur l'expérience choisie. Pour tester les trois algorithmes automatiquement, utilisez plutôt FUN-01 après avoir libéré les places de modèles.

**Résultat attendu :** IDs distincts, mesures réelles de validation, comparaison autorisée sur le même snapshot. L'arbre n'affiche pas de fausses epochs. Une forte accuracy obtenue en répondant toujours `no` peut être peu utile : regardez le rappel de `yes`.

**Problèmes / solutions :** `Loaded-model capacity is full` signifie sauvegarder puis décharger un modèle, pas supprimer le projet. Une limite d'itérations atteinte est un diagnostic à examiner, pas automatiquement une panne.

- [ ] TAB-04 réussi manuellement.

<a id="tab-05"></a>

### TAB-05 — Évaluer le oui/non — Niveau 2

**Objectif :** voir quelles réponses sont manquées. **Prérequis :** TAB-04 et source d'origine inchangée. **Durée :** 5–10 min.

1. Dans `Evaluate`, choisissez `Evaluation model`, puis `Evaluate reserved test`.
2. Regardez accuracy, macro F1, `Baseline comparison` et le support de chaque classe dans `Detailed Metrics`.
3. Dans la matrice `Visual Analysis`, cliquez la ligne `yes` / colonne `no` : ce sont les souscriptions réelles manquées. Les noms peuvent être dans un autre ordre ; lisez les en-têtes.
4. Dans `Error Analysis`, essayez `Prediction status` = `Incorrect`, puis `Correct` et `All`. Retirez les filtres avant de comparer les effectifs.
5. Notez les avertissements de faible support et essayez FUN-04 pour le rapport.

**Résultat attendu :** métriques cohérentes avec les effectifs ; détails liés au bon snapshot. Aucun score minimal n'est garanti. Une baseline élevée sur un corpus déséquilibré est normale.

**Problèmes / solutions :** ne confondez pas precision et recall : la première décrit la justesse des réponses annoncées, le second les vrais exemples retrouvés. Des résultats historiques ne doivent pas être illustrés par les lignes d'une nouvelle source sans rapport.

- [ ] TAB-05 réussi manuellement.

<a id="tab-06"></a>

### TAB-06 — Prédiction structurée et CSV de lot — Niveau 2

**Objectif :** prédire une catégorie sans fournir la réponse. **Prérequis :** TAB-04 ; exemple et CSV de l'annexe E. **Durée :** 5–10 min.

1. `Predict` → `Model Selection` → `Loaded model` : choisissez le modèle voulu.
2. Dans `Input Data`, saisissez : `age` **40**, `balance` **1500**, `job` **technician**, `marital` **married**, `education` **secondary**, `housing` **yes**, `loan` **no**. Si une catégorie n'est pas proposée dans ce modèle, choisissez une valeur connue affichée et notez-la.
3. Cliquez `Predict structured input`. Notez modèle, entrée exacte, label et scores. **Aucun champ `y` ne doit être demandé.**
4. Dans `Batch Predictions`, choisissez `CSV delimiter` = `Comma`, puis le fichier `bank-predict.csv` créé en annexe E.
5. Vérifiez le nombre d'entrées prêtes avant de cliquer `Run batch predictions`. Examinez succès/échecs et ordre, puis `Download batch results CSV`.
6. Gardez ces résultats pour CYC-03 ; ne modifiez pas les entrées entre original et modèle importé.

**Résultat attendu :** `yes` ou `no` et scores, sans promesse de quelle classe sera choisie. Les deux lignes valides du lot sont traitées ; la réponse ne sert pas à réapprendre.

**Problèmes / solutions :** le formulaire dépend des **colonnes du modèle sélectionné**, pas des réglages actuels du projet. Une autre liste de champs indique souvent un autre modèle chargé. Des valeurs hors plage peuvent générer un avertissement tout en produisant une sortie.

- [ ] TAB-06 réussi manuellement.

<a id="tab-07"></a>

### TAB-07 — Sauvegarde complète du parcours bancaire — Niveau 2

**Objectif :** terminer sauvegarde, carte, ZIP, import, comparaison et actualisation. **Prérequis :** TAB-06. **Durée :** 10–15 min.

1. Exécutez CYC-01 à CYC-05 avec la ligne `Tabular Classification`.
2. Réutilisez les sept valeurs de TAB-06 pour comparer original, importé et restauré.
3. Vérifiez après actualisation le CSV, les colonnes sélectionnées et les expériences de votre projet bancaire original.

**Résultat attendu :** même classe et scores cohérents sans entraînement supplémentaire ; projet et modèle sauvegardés séparément.

**Problèmes / solutions :** si vous venez d'ouvrir un projet de test d'import vide, revenez au projet original pour contrôler les données. L'import du modèle ne doit pas importer artificiellement ses données d'apprentissage.

- [ ] TAB-07 réussi manuellement.

## 6. Régression : immobilier

<a id="reg-01"></a>

### REG-01 — Préparer un CSV immobilier compatible — Niveau 2

**Objectif :** disposer d'un petit tableau réel de prix. **Prérequis :** ZIP Real Estate Valuation de la section 3. **Durée :** 5–15 min.

1. Téléchargez et extrayez le ZIP. Repérez `Real estate valuation data set.xlsx`.
2. Utilisez l'annexe C pour le convertir localement, avec les outils Windows déjà présents, en `housing-manual.csv`.
3. Vérifiez les 414 lignes annoncées par le script ; les colonnes deviennent `row_id`, `transaction_date`, `house_age`, `distance_mrt`, `stores`, `latitude`, `longitude`, `price`.
4. Ouvrez/créez `MANUEL - Immobilier`, type `Regression`.

**Résultat attendu :** CSV UTF-8 à virgules, nombres avec point, original XLSX conservé.

**Problèmes / solutions :** renommer `.xlsx` en `.csv` ne convertit pas le fichier. Si vous avez déjà Excel, vous pouvez aussi enregistrer la feuille en CSV UTF-8, puis conserver les noms originaux et utiliser la correspondance de l'annexe C. N'installez pas un tableur ou Python pour cette recette.

- [ ] REG-01 réussi manuellement.

<a id="reg-02"></a>

### REG-02 — Importer et explorer les prix — Niveau 2

**Objectif :** vérifier que la réponse est un nombre et repérer les valeurs extrêmes. **Prérequis :** REG-01. **Durée :** 5–8 min.

1. `Import Data` → `Data Import` → `File format options` : `Comma`, `Point`.
2. Choisissez `housing-manual.csv` et vérifiez 414 lignes / 8 colonnes.
3. Dans `Data Preview`, cherchez une ligne, triez un nombre et changez de page.
4. Dans `Data Quality`, examinez distributions, nombres manquants, constantes, corrélations et valeurs atypiques.
5. Notez les avertissements sans supprimer automatiquement les prix élevés ou bas.

**Résultat attendu :** valeurs numériques lisibles, aucune unité monétaire convertie automatiquement. Une alerte d'outlier signifie « à examiner », pas « donnée à effacer ».

**Problèmes / solutions :** si tous les nombres sont devenus des mots, revérifiez le séparateur et le point décimal. N'interprétez pas une corrélation comme une preuve de causalité.

- [ ] REG-02 réussi manuellement.

<a id="reg-03"></a>

### REG-03 — Choisir le prix et préparer — Niveau 2

**Objectif :** apprendre un montant, pas une catégorie. **Prérequis :** REG-02. **Durée :** 5–8 min.

1. `Prepare Data` → `Labels and Features` : `Numerical target` = **`price`**.
2. Dans `Display unit`, saisissez **`10 000 TWD/ping`**. C'est une annotation, pas une conversion : le jeu mesure un prix par unité locale de surface.
3. Cochez seulement **`house_age`, `distance_mrt`, `stores`, `latitude`, `longitude`**. Excluez `row_id` (numéro de ligne), `transaction_date` (date, laissée de côté pour simplifier) et `price` des entrées.
4. Dans `Preparation` → `Optional cleaning, preprocessing and split settings`, gardez `Numerical imputation` = `median`, `Feature scaling` = `standard`, `Target scaling` = `standard`, `Group column` = `None`, ratios **0.70 / 0.15 / 0.15**, seed **42**.
5. Cliquez `Prepare regression dataset`, inspectez les effectifs puis `Continue to Training`.

**Résultat attendu :** target et transformations figées à partir du train ; validation/test séparés. La cible n'est pas transformée en classes.

**Problèmes / solutions :** des cibles vides ou non numériques nécessitent une correction/exclusion explicite. La valeur d'un prix et les bornes observées ne constituent pas des limites imposées à toutes les prédictions futures.

- [ ] REG-03 réussi manuellement.

<a id="reg-04"></a>

### REG-04 — Entraîner Linear puis Ridge — Niveau 2

**Objectif :** comparer deux modèles de nombres. **Prérequis :** REG-03 ; deux places libres pour garder les deux en mémoire. **Durée :** 3–10 min.

1. `Train Model` → carte `Linear Regression`.
2. Activez `Advanced mode — show supported settings`, ouvrez `Advanced model settings (optional)` et gardez `Fit intercept (not penalized)` coché, `Rank tolerance` **0.0000000001**.
3. Cliquez `Train regression model`, puis attendez `completed` et la sauvegarde.
4. Choisissez la carte `Ridge Regression`, gardez l'intercept, `Rank tolerance` **0.0000000001**, `Ridge alpha` **1**, puis entraînez à nouveau.
5. Dans `Experiment History`, cochez ces deux expériences et lisez `Model Comparison` : comparez la **validation RMSE**, pas le test final.
6. Sélectionnez l'expérience choisie, puis `Select model & continue to Evaluation`.

**Résultat attendu :** MAE/RMSE de validation et coefficient R² réels. Linear/Ridge sont des ajustements directs : pas d'epochs ni de learning rate à inventer. La RMSE la plus faible sur la même validation est descriptive, pas une garantie de meilleur modèle en production.

**Problèmes / solutions :** des colonnes dépendantes peuvent déclencher un diagnostic de rang ; Ridge peut aider à comparer. Un R² négatif ou indéfini n'est pas une « précision négative » ni forcément un bug. FUN-01 teste aussi `Random Forest Regression`.

- [ ] REG-04 réussi manuellement.

<a id="reg-05"></a>

### REG-05 — Évaluer et comprendre les résidus — Niveau 2

**Objectif :** mesurer les écarts entre prix prédit et réel. **Prérequis :** REG-04. **Durée :** 5–10 min.

1. `Evaluate` → `Evaluation model` → `Evaluate regression test`.
2. Lisez MAE et RMSE dans les unités de la cible, R² comme coefficient et la baseline de prédiction moyenne.
3. Dans `Visual Analysis`, examinez réel/prédit et les graphiques de résidus. Un résidu exprime l'écart à la réponse réelle ; les vues historiques peuvent n'avoir que des agrégats.
4. Dans `Error Analysis`, cliquez `Show all evaluated examples`, puis testez `Minimum absolute error` pour voir les erreurs les plus importantes.
5. Si nécessaire, utilisez la sous-section `Residual Analysis` pour les vues propres à la régression. Testez le rapport avec FUN-04.

**Résultat attendu :** métriques finies ou indication claire d'une valeur non définie ; aucune accuracy de classification ni matrice de confusion.

**Problèmes / solutions :** une estimation très loin du prix réel peut être une faiblesse du modèle. Une erreur de calcul, un nombre `NaN` présenté comme prix valide ou une unité fictivement convertie serait un bug.

- [ ] REG-05 réussi manuellement.

<a id="reg-06"></a>

### REG-06 — Estimer un nouveau prix et un lot — Niveau 2

**Objectif :** obtenir une valeur dans l'unité déclarée. **Prérequis :** REG-04 ; annexe E. **Durée :** 5–10 min.

1. `Predict` → `Loaded model` : choisissez votre modèle immobilier.
2. Renseignez `house_age` **20**, `distance_mrt` **500**, `stores` **5**, `latitude` **24.97**, `longitude` **121.54**.
3. Cliquez `Predict structured input` ; notez valeur, unité, avertissements et latence. Aucun champ `price` ne doit être demandé.
4. Préparez `housing-predict.csv` de l'annexe E ; dans `Batch Predictions`, choisissez `Comma`, le fichier, puis `Run batch predictions`.
5. Contrôlez les deux sorties et téléchargez le CSV. Conservez le premier exemple comme référence d'export/import.

**Résultat attendu :** un nombre fini, pas une catégorie ni un pourcentage de certitude. Une valeur de l'ordre des prix présents dans le jeu serait plausible ; le logiciel ne garantit ni intervalle, ni prix de vente, ni résultat positif dans tous les cas.

**Problèmes / solutions :** une latitude écrite `24,97` alors que le modèle utilise le point peut être rejetée. Saisissez les valeurs avec `.`. Ne multipliez pas la sortie par une unité différente sans conversion volontaire hors de l'application.

- [ ] REG-06 réussi manuellement.

<a id="reg-07"></a>

### REG-07 — Sauvegarder et retrouver la régression — Niveau 2

**Objectif :** terminer les étapes de sauvegarde et de réutilisation. **Prérequis :** REG-06. **Durée :** 10–15 min.

1. Faites CYC-01 à CYC-05, ligne `Regression`.
2. Utilisez exactement les cinq nombres de REG-06 pour comparer valeur et unité avant/après import et actualisation.
3. Retournez au projet original pour contrôler source, colonnes et historique ; le projet vide d'import est distinct.

**Résultat attendu :** valeur cohérente sans réentraîner et historique original retrouvé.

**Problèmes / solutions :** ne comparez pas la valeur d'une forêt avec celle d'un modèle linéaire comme test de ZIP ; comparez le même modèle exporté. Suivez les tolérances de CYC-03.

- [ ] REG-07 réussi manuellement.

## 7. Classification de texte : SMS

<a id="txt-01"></a>

### TXT-01 — Convertir les SMS réels en CSV — Niveau 2

**Objectif :** obtenir deux colonnes utilisables : texte et catégorie. **Prérequis :** ZIP SMS UCI de la section 3. **Durée :** 5–15 min.

1. Téléchargez et extrayez le ZIP ; conservez son README.
2. Repérez le fichier **`SMSSpamCollection`**, sans extension. Chaque ligne contient un label, une tabulation puis un message.
3. Utilisez l'annexe D pour créer `sms-manual.csv`, au plus 1 000 messages réels avec les en-têtes `label,text`. Le script garde l'original et choisit des textes suffisamment longs pour le premier essai.
4. Ouvrez/créez `MANUEL - SMS`, type `Text Classification`.

**Résultat attendu :** CSV UTF-8 correctement échappé, même si le texte contient des virgules ou guillemets. Les labels `ham` (message ordinaire) et `spam` (indésirable) doivent être présents ; consultez le comptage affiché par le script.

**Problèmes / solutions :** ne choisissez pas le fichier sans en-tête dans l'import CSV. Renommer l'extension ne crée pas les deux colonnes. Les SMS peuvent contenir numéros ou données personnelles publiques : ne les republiez pas inutilement dans un rapport.

- [ ] TXT-01 réussi manuellement.

<a id="txt-02"></a>

### TXT-02 — Importer et inspecter les documents — Niveau 2

**Objectif :** vérifier que les messages n'ont pas été découpés en colonnes accidentelles. **Prérequis :** TXT-01. **Durée :** 5–10 min.

1. `Import Data` → `Data Import`, options `Comma`, `Point`, puis choisissez `sms-manual.csv`.
2. Vérifiez deux colonnes, et le nombre de lignes affiché par votre script.
3. `Prepare Data` → `Labels and Features` : `Text column` = **`text`**, `Label column` = **`label`**. Dans `Declared language`, vous pouvez écrire `English` et dans `Declared domain`, `SMS` ; ce sont des déclarations, pas une nouvelle compréhension linguistique du moteur.
4. Revenez à `Data Preview` et cherchez un mot, consultez longueur/texte/label, puis retirez la recherche.
5. Dans `Data Quality`, examinez textes vides, doublons normalisés, conflits de labels et distribution ham/spam.

**Résultat attendu :** le texte seul sert d'entrée ; `label` n'est pas inclus dans les mots d'apprentissage. Une distribution déséquilibrée est plausible.

**Problèmes / solutions :** si des conflits normalisés sont signalés, examinez-les avant préparation ; retirer les doublons n'est pas une correction de labels contradictoires. Le script initial limite les collisions simples mais ne remplace pas l'analyse du tokenizer de l'app.

- [ ] TXT-02 réussi manuellement.

<a id="txt-03"></a>

### TXT-03 — Nettoyer et préparer le vocabulaire — Niveau 2

**Objectif :** figer le traitement des mots sur l'apprentissage seulement. **Prérequis :** TXT-02. **Durée :** 5–10 min.

1. Sous `Prepare Data`, ouvrez le sous-onglet du moteur `Text Preprocessing` ; les boutons Dataset Studio `Labels and Features` / `Preparation` restent disponibles plus bas pour les autres étapes.
2. Dans `Optional text normalization and tokenization settings`, gardez `lowercase` et `whitespace` cochés, `normalization` = `NFC`, `punctuation` = `keep`, `numbers` = `keep`, `urls` = `replace`, `html` = `remove`, `stopWords` = `none`, `ngrams` = `unigram`, `arabicNormalization` décoché. Ne saisissez pas de custom stop words.
3. Dans `Preparation` → `Optional cleaning, preprocessing and split settings`, gardez ratios **0.70 / 0.15 / 0.15**, seed **42**, `Term frequency` = `count`, `L2 vector normalization` cochée. Conservez les limites de vocabulaire par défaut affichées (maximum 5 000, minDF 1, maxDF 1).
4. Cochez `dropDuplicates` pour retirer explicitement les copies normalisées identiques. Laissez `dropEmpty` / `dropMissingTargets` décochés si les contrôles n'en signalent pas ; sinon examinez/excluez les lignes concernées avec leur numéro d'origine avant de préparer.
5. Cliquez `Prepare text dataset`. Examinez les comptes de partitions et de vocabulaire ; visitez `Vocabulary & TF-IDF` pour les termes réellement appris, puis `Continue to Training`.

**Résultat attendu :** dictionnaire/IDF appris sur le train, sans ajout des mots du test. Un mot inconnu en prédiction n'agrandira pas ce vocabulaire.

**Problèmes / solutions :** pour une normalisation qui regroupe des textes avec labels opposés, revoyez les lignes dans une copie de test et utilisez les corrections de labels/exclusions de FUN-08. Si vous ne pouvez pas trancher, laissez ce test bloqué avec l'alerte exacte plutôt que d'inventer un label. Une limite de vocabulaire n'est pas une erreur de stockage.

- [ ] TXT-03 réussi manuellement.

<a id="txt-04"></a>

### TXT-04 — Entraîner les deux algorithmes de texte — Niveau 2

**Objectif :** comparer deux façons de classer les mêmes messages. **Prérequis :** TXT-03 ; deux places de modèles. **Durée :** 3–15 min.

1. `Train Model` → carte **`Multinomial Naive Bayes`**.
2. Activez les paramètres avancés ; dans `Advanced model settings (optional)`, gardez `Smoothing alpha` **1**, `Prior` = **`empirical`**. L'identifiant technique correspondant est `tfidf-naive-bayes`.
3. Cliquez `Train text model`, attendez la fin et la sauvegarde.
4. Choisissez la carte `Logistic Regression` ; laissez ses valeurs par défaut : learningRate **0.5**, maxIterations **200**, regularization **0.001**, tolerance **0.0000001**. Les champs de cette branche reprennent ces noms techniques ; vérifiez `Current configuration` avant de lancer `Train text model`.
5. Cochez les deux runs dans `Experiment History` → `Model Comparison`. Lisez macro F1 de validation et baseline, puis sélectionnez l'expérience voulue → `Select model & continue to Evaluation`.

**Résultat attendu :** runs séparés sur le même vocabulaire/partitions. Naive Bayes ne doit pas inventer de courbe d'epochs ; la logistique peut afficher ses itérations réelles.

**Problèmes / solutions :** un bon taux global avec peu de spam reconnu peut masquer le déséquilibre. Les performances en anglais ne prouvent rien pour un SMS français, arabe ou tunisien. FUN-01 permet la comparaison automatique des deux defaults.

- [ ] TXT-04 réussi manuellement.

<a id="txt-05"></a>

### TXT-05 — Évaluer les SMS — Niveau 2

**Objectif :** distinguer spam manqué et message ordinaire faussement bloqué. **Prérequis :** TXT-04 et source d'origine. **Durée :** 5–10 min.

1. `Evaluate` → `Evaluation model` → `Evaluate text test`.
2. Lisez accuracy, macro F1, rappel de spam et baseline de classe majoritaire.
3. Dans la matrice, cliquez `ham` réel / `spam` prédit pour les faux positifs, puis `spam` réel / `ham` prédit pour les faux négatifs.
4. Dans `Error Analysis`, affichez les erreurs et consultez les documents de la bonne source. Pour les outils supplémentaires, la sous-section `Error Analysis` historique propose aussi `Low coverage only`.
5. Testez FUN-04 sans exporter le contenu privé des messages par défaut.

**Résultat attendu :** résultats réels et traces de vocabulaire/coverage disponibles ; aucune génération de message ou justification de type LLM.

**Problèmes / solutions :** des scores extrêmes peuvent provenir du modèle ; ils ne prouvent pas une confiance calibrée. Des résultats historiques d'un CSV modifié ne doivent pas être affichés comme une nouvelle évaluation sur cette nouvelle source.

- [ ] TXT-05 réussi manuellement.

<a id="txt-06"></a>

### TXT-06 — Classer de nouveaux textes et un lot — Niveau 2

**Objectif :** appliquer le vocabulaire figé. **Prérequis :** TXT-04 et annexe E. **Durée :** 5–10 min.

1. `Predict` → `Loaded model`, sélectionnez le bon run.
2. Dans `New text`, saisissez **`Hi, are we still meeting for lunch tomorrow?`**, puis `Classify text`.
3. Recommencez avec **`Congratulations! You won a cash prize. Call now to claim your reward.`**. Notez label, scores, coverage et latence. `ham` pour le premier et `spam` pour le second seraient intuitifs, sans être garantis.
4. Essayez **`zzqvxw nnnqqzz`** : une coverage nulle ou faible et une sortie basée sur les paramètres/prior sont attendues ; le vocabulaire ne doit pas être réappris.
5. Dans `Batch Predictions`, `CSV delimiter` = `Comma`, choisissez `sms-predict.csv` de l'annexe E : une seule colonne `text` suffit. Cliquez ensuite `Run batch predictions` et téléchargez les résultats.

**Résultat attendu :** deux sorties valides dans le lot, aucune colonne label requise ; avertissement de couverture pour un texte inconnu. L'outil classe, il ne rédige pas une réponse au SMS.

**Problèmes / solutions :** un texte vide doit être bloqué. Le champ est limité à 10 000 caractères ; une limitation de saisie n'est pas un bug. Un lot à une seule colonne demande un séparateur explicitement choisi, ce que `Comma` fournit ici.

- [ ] TXT-06 réussi manuellement.

<a id="txt-07"></a>

### TXT-07 — Sauvegarder le modèle de texte — Niveau 2

**Objectif :** retrouver le même vocabulaire et les mêmes sorties sans réapprentissage. **Prérequis :** TXT-06. **Durée :** 10–15 min.

1. Faites CYC-01 à CYC-05, ligne `Text Classification`.
2. Comparez exactement les deux phrases de TXT-06 avant/après import ; gardez ponctuation et espaces identiques.
3. Après actualisation du projet original, vérifiez CSV, réglages, vocabulaire préparé et historique. Restaurez explicitement le modèle si nécessaire.

**Résultat attendu :** classes et scores cohérents ; aucun nouveau vocabulaire appris pendant la restauration ou la prédiction.

**Problèmes / solutions :** si vous avez modifié les labels du CSV, les anciens modèles restent des modèles de l'ancienne source. Ne les réévaluez pas sur les documents modifiés en prétendant reproduire le test initial.

- [ ] TXT-07 réussi manuellement.

## 8. Clustering : clients grossistes

<a id="clu-01"></a>

### CLU-01 — Télécharger les clients — Niveau 2

**Objectif :** trouver des groupes sans réponse à apprendre. **Prérequis :** Wholesale Customers, section 3. **Durée :** 3–8 min.

1. Téléchargez le ZIP officiel et faites `Extraire tout`.
2. Repérez `Wholesale customers data.csv`, 440 lignes de clients.
3. Ouvrez le projet `MANUEL - Wholesale renommé` de SYS-05, ou créez `MANUEL - Wholesale` de type `Clustering`.
4. Conservez le CSV original et sa notice de provenance/licence.

**Résultat attendu :** jeu directement compatible, sans conversion ni ajout de cible.

**Problèmes / solutions :** `Channel` et `Region` sont des métadonnées de catégories ; ne les utilisez pas comme nombres de distance simplement parce qu'elles sont codées en chiffres. Le rôle « Target » de Region dans la fiche UCI ne s'applique pas à notre essai non supervisé.

- [ ] CLU-01 réussi manuellement.

<a id="clu-02"></a>

### CLU-02 — Importer et observer les dépenses — Niveau 2

**Objectif :** vérifier données et échelles avant de calculer des distances. **Prérequis :** CLU-01. **Durée :** 5–8 min.

1. `Import Data` → `Data Import`, options `Comma`, `Point`, puis choisissez le CSV.
2. Dans `Overview`, vérifiez 440 lignes. Dans `Data Preview`, triez par `Fresh`, puis par `Milk` ; changez de page.
3. Dans `Data Quality`, regardez distributions, corrélations et valeurs extrêmes.
4. Notez que les dépenses ont des amplitudes très différentes ; ne supprimez pas automatiquement les gros clients.

**Résultat attendu :** montants numériques lisibles ; pas de colonne de réponse inventée. Une queue de distribution très longue est possible.

**Problèmes / solutions :** l'absence de classes est normale. Des avertissements sur les gros montants justifient de lire les données et d'utiliser une échelle adaptée, pas de réclamer une accuracy de classification.

- [ ] CLU-02 réussi manuellement.

<a id="clu-03"></a>

### CLU-03 — Choisir les six dépenses et préparer — Niveau 2

**Objectif :** définir ce qui rend deux clients similaires. **Prérequis :** CLU-02. **Durée :** 5–8 min.

1. `Prepare Data` → `Labels and Features` / `Feature Selection` : cochez seulement **`Fresh`, `Milk`, `Grocery`, `Frozen`, `Detergents_Paper`, `Delicassen`**. Respectez l'orthographe exacte `Delicassen` du CSV.
2. Décochez `Channel`, `Region` et tout éventuel identifiant. Il n'y a **aucune cible** à sélectionner.
3. Dans `Preparation` → `Optional cleaning, preprocessing and split settings`, choisissez `Protocol` = **`Exploratory: fit preprocessing and centroids on all eligible rows`**.
4. Choisissez `imputation` = `median`, `scaling` = `standard`, `unknown` = `bucket`, `Split seed` **42**, `Group column` = `None`. Gardez les exclusions vides pour le premier essai.
5. Cliquez `Prepare clustering dataset`, puis contrôlez les comptes et `Continue to Training`.

**Résultat attendu :** tous les clients admissibles servent à l'ajustement exploratoire, et zéro ligne à une partition de validation séparée. Ce n'est pas un test final indépendant.

**Problèmes / solutions :** pour un essai séparé avec validation, choisissez **`Held-out validation: fit preprocessing/centroids on fitting rows only`**, `Fitting fraction` **0.8**, puis préparez à nouveau ; cela crée un autre protocole à noter. Ne comparez pas ses scores comme s'ils venaient du même snapshot.

- [ ] CLU-03 réussi manuellement.

<a id="clu-04"></a>

### CLU-04 — Ajuster K-Means et comparer K — Niveau 2

**Objectif :** apprendre trois centres puis inspecter d'autres choix. **Prérequis :** CLU-03. **Durée :** 3–12 min.

1. `Train Model` → carte `K-Means` ; `Number of clusters K` = **3**.
2. Si vous activez `Advanced mode — show supported settings`, gardez `Initialization` = `K-Means++ (recommended squared-distance weighting)` ; les valeurs techniques par défaut dans `Current configuration` sont `nInit:5`, `maxIterations:100`, `tolerance:0.0001`, `seed:42`.
3. Cliquez `Train K-Means`. Attendez la convergence ou le message réel de limite et la sauvegarde.
4. Notez l'inertie, les tailles des groupes et les itérations dans `Experiment History`.
5. Cliquez `Explore a few K values`. Dans `Cluster Count Analysis`, mettez `Candidate K values` = **`2,3,4`**, puis `Analyze K candidates`.
6. Comparez les mesures internes et la forme de la courbe. Revenez au run sauvegardé et `Select model & continue to Evaluation`.

**Résultat attendu :** ajustement réel, pas d'accuracy/F1. L'inertie baisse souvent quand K augmente ; cela ne suffit pas pour choisir le « meilleur » K. L'analyse K n'est pas un Quick Compare supervisé ni une conversion automatique du modèle courant en un autre K.

**Problèmes / solutions :** K supérieur aux vecteurs distincts peut être refusé normalement. Les IDs de cluster peuvent changer entre modèles ; ce sont des numéros arbitraires, pas des catégories vérifiées.

- [ ] CLU-04 réussi manuellement.

<a id="clu-05"></a>

### CLU-05 — Analyser groupes et profils — Niveau 2

**Objectif :** lire les groupes sans inventer de bonnes/mauvaises classes. **Prérequis :** CLU-04 et source d'origine. **Durée :** 5–12 min.

1. `Evaluate` → choisissez `Evaluation model` → `Analyze clusters`.
2. Lisez inertie, distances, tailles et silhouette, avec la portée du calcul (`exploratory` ou validation) et l'éventuel échantillonnage.
3. Cliquez `Open selected-axis cluster scatter`. Choisissez deux axes numériques affichés et observez le nuage ; les calculs utilisent toujours toutes les entrées préparées, pas seulement les deux axes visibles.
4. Revenez à Evaluate puis `Inspect cluster profiles` : regardez les distributions et exemples proches des centres.
5. Essayez un `Interpretive name` pour un groupe seulement comme note humaine. Dans les outils de profil, `Export clustered CSV` partage explicitement des lignes sources ; laissez `Include all original metadata columns in raw CSV export` décoché pour l'essai initial.

**Résultat attendu :** groupes interprétables à examiner, distance/silhouette réelles ou valeur non définie expliquée. Aucun tableau « bonnes/mauvaises prédictions », aucune matrice de confusion supervisée.

**Problèmes / solutions :** silhouette peut être faible ou indéfinie ; ce n'est pas une faute du logiciel à elle seule. « Gros clients » est une interprétation de votre part, pas une vérité découverte et certifiée par K-Means.

- [ ] CLU-05 réussi manuellement.

<a id="clu-06"></a>

### CLU-06 — Affecter un nouveau client et un lot — Niveau 2

**Objectif :** affecter aux centres figés sans les recalculer. **Prérequis :** CLU-04 ; annexe E. **Durée :** 5–10 min.

1. `Predict` → choisissez `Loaded model`.
2. Saisissez **Fresh 12000, Milk 5000, Grocery 7000, Frozen 2000, Detergents_Paper 1500, Delicassen 1000**.
3. Cliquez `Predict structured input`, notez numéro/nom de cluster, distance au centre et les distances de `Distances to all frozen centroids`.
4. Dans `Batch Predictions`, choisissez `Comma`, `wholesale-predict.csv`, puis `Run batch predictions`. Téléchargez les sorties.
5. Refaites le premier exemple sans changer le modèle : l'affectation et les distances doivent rester cohérentes.

**Résultat attendu :** un ID de groupe et des distances finies. Aucune garantie sur le numéro du groupe ; aucune probabilité de classe. Une prédiction ne déplace pas les centres.

**Problèmes / solutions :** une entrée loin du corpus peut rester affectée au centre le plus proche : l'outil ne promet pas un détecteur d'anomalies. Confondre les virgules de séparation CSV avec les décimales peut rendre l'import invalide.

- [ ] CLU-06 réussi manuellement.

<a id="clu-07"></a>

### CLU-07 — Sauvegarder les centres et retrouver le projet — Niveau 2

**Objectif :** terminer le workflow de réutilisation sans nouvel ajustement. **Prérequis :** CLU-06. **Durée :** 10–15 min.

1. Faites CYC-01 à CYC-05, ligne `Clustering`.
2. Réutilisez exactement les six dépenses de CLU-06 pour comparer les distances et l'ID de groupe du même modèle avant/après import.
3. Après actualisation du projet original, vérifiez CSV, sélection de colonnes, protocole et expériences. Chargez explicitement le modèle sauvegardé pour réaffecter un client.

**Résultat attendu :** centres et transformation conservés par le modèle, affectation cohérente sans réajustement.

**Problèmes / solutions :** comparer deux modèles entraînés indépendamment peut donner des IDs de groupes différents ; le contrôle d'export/import porte sur le même ZIP, pas sur des modèles réentraînés.

- [ ] CLU-07 réussi manuellement.

## 9. Cycle de sauvegarde, import et persistance des cinq moteurs

**Répétez CYC-01 à CYC-05 séparément pour chaque moteur.** Chaque passage doit avoir sa propre ligne de résultats dans la checklist. Vous terminez ainsi les étapes 14–19 demandées pour chaque workflow.

| Moteur | Bouton de sauvegarde dans `Export` | Restauration dans cet écran | Décharger seulement les poids | Entrée de référence |
| --- | --- | --- | --- | --- |
| Image Classification | `Save locally` dans `Save a loaded model` | `Restore & select` | `Unload selected runtime head` | Même fichier de réserve et même `Abstention threshold` |
| Tabular Classification | `Save / retry tabular model` | `Restore tabular model` | `Unload tabular model` ou Playground `Unload selected model` | TAB-06 |
| Regression | `Save / retry regression model` | `Restore regression model` | `Unload regression model` ou Playground `Unload selected model` | REG-06 |
| Text Classification | `Save / retry text model` | `Restore text model` | `Unload text model` ou Playground `Unload selected model` | TXT-06 |
| Clustering | `Save / retry clustering model` | `Restore clustering model` | `Unload clustering model` ou Playground `Unload selected model` | CLU-06 |

<a id="cyc-01"></a>

### CYC-01 — Vérifier la sauvegarde durable du modèle — Niveau 2, à refaire ×5

**Objectif :** distinguer modèle chargé et copie sauvegardée. **Prérequis :** modèle entraîné du moteur et projet d'origine ouvert. **Durée :** 3–6 min/moteur.

1. Attendez `Saved locally` du projet, puis ouvrez `Train Model` → `Experiment History` et notez nom/ID, algorithme et statut de poids (`Loaded` / `Saved — restore to use` / `Weights unavailable`).
2. Ouvrez `Export` et cherchez la copie sauvegardée liée au run. Les nouveaux runs terminés essaient de sauvegarder automatiquement ; **n'enregistrez pas inutilement une deuxième copie si la première est déjà confirmée**.
3. Si la sauvegarde a échoué ou s'il n'existe pas de copie, utilisez le bouton de sauvegarde du tableau ci-dessus. Pour l'image, choisissez le modèle dans `Save a loaded model` puis `Save locally`.
4. Ouvrez `Model Library` et cliquez `Refresh library`. Repérez la bonne copie par nom, type, algorithme, date et projet ; notez son nom pour les tests suivants.

**Résultat attendu :** copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul ne prouve pas la sauvegarde des poids.

**Problèmes / solutions :** stockage indisponible/plein → gardez l'onglet et les poids, exportez un ZIP du modèle puis notez le problème ; ne videz pas le stockage. Ne déchargez pas un run marqué sans poids sauvegardés sans avoir un export utilisable.

- [ ] CYC-01 réussi manuellement pour le moteur noté : __________.

<a id="cyc-02"></a>

### CYC-02 — Générer une Model Card — Niveau 2, à refaire ×5

**Objectif :** décrire le modèle sans exporter les exemples sources. **Prérequis :** CYC-01. **Durée :** 3–6 min/moteur.

1. `Model Library` → cherchez la copie → `Model Card`.
2. Dans `Intended use`, écrivez `Recette locale, données publiques, pas de décision réelle`.
3. Dans `Known limitations`, écrivez une limite observée, ou `Limites à vérifier manuellement` si vous n'en avez pas mesuré.
4. Dans `Dataset / model license`, indiquez la source/licence **des données utilisées** et précisez qu'il s'agit de votre déclaration ; ne prétendez pas que la carte vérifie juridiquement la licence de tous les composants.
5. Cliquez `Download JSON`, puis `Download MD`. Ouvrez le JSON dans Bloc-notes ; le Markdown peut aussi se lire comme texte.
6. Vérifiez séparation des faits et notes utilisateur, tâche, algorithme, schémas et métriques disponibles. Cherchez un nom de fichier source ou un message complet : ils ne doivent pas être copiés automatiquement dans la carte.

**Résultat attendu :** cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'origine, dictionnaire appris ni embeddings dans la nouvelle carte.

**Problèmes / solutions :** les notes sont utilisées pour **ce téléchargement**, pas comme éditeur d'annotations persistant. Le ZIP existant possède sa propre carte générée par le sérialiseur ; les notes de cette boîte de dialogue ne sont pas automatiquement intégrées dans ce ZIP.

- [ ] CYC-02 réussi manuellement pour le moteur noté : __________.

<a id="cyc-03"></a>

### CYC-03 — Exporter, prévisualiser, importer et comparer — Niveau 2, à refaire ×5

**Objectif :** réutiliser un modèle autonome, même sans CSV/images du projet d'origine. **Prérequis :** CYC-01, prédiction de référence enregistrée, place de modèle libre et place pour un projet vide de test. **Durée :** 5–12 min/moteur.

1. Dans `Model Library`, sur la bonne copie, cliquez `Export ZIP`. Rangez le fichier avec un nom explicite, par exemple `MANUEL-Bank-modele-original.zip`.
2. Créez un **nouveau projet vide du même type**, nommé `MANUEL - Import - <moteur>`. Ne lui importez aucune donnée source et n'entraînez rien.
3. Retournez à `Model Library`, `Import model ZIP` : choisissez le ZIP. Attendez `Review validated model ZIP`. Vérifiez tâche, nom, algorithme et date. Une prévisualisation ne doit pas déjà charger/exécuter le modèle.
4. Cliquez `Confirm model import`, puis `Refresh library` si nécessaire. Sur la **nouvelle copie importée**, cliquez `Load & test`.
5. Dans Playground, vérifiez la sélection et réutilisez exactement l'entrée du tableau. Notez label/valeur/scores/distances et seuil d'images.
6. Comparez avec l'original : classe et ID de groupe du même modèle identiques ; pour scores, écart absolu au plus **0.001** comme contrôle pratique. Pour un prix ou une distance, comparez les détails numériques : les vérifications automatiques sont plus précises ; tout écart visible inexpliqué mérite une investigation, surtout selon l'unité. Une simple latence différente est normale.
7. N'exigez pas une nouvelle évaluation finale sur le projet vide : l'absence de la source d'origine doit être expliquée. Retournez ensuite au projet d'origine pour la persistance.

**Résultat attendu :** import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécute pas les scripts fournis par une archive.

**Problèmes / solutions :** mauvaise tâche → refus normal. Trois modèles chargés → déchargez une copie sauvegardée, sans supprimer ses fichiers. Deux entrées différentes ou deux runs différents ne constituent pas un test d'équivalence. Ne partagez pas un modèle en supposant qu'aucune information sensible ne peut être révélée par ses paramètres.

- [ ] CYC-03 réussi manuellement pour le moteur noté : __________.

<a id="cyc-04"></a>

### CYC-04 — Actualiser puis fermer/rouvrir le navigateur — Niveau 2, à refaire ×5

**Objectif :** retrouver données, historique et modèle sans réentraîner. **Prérequis :** CYC-01 ; sauvegarde/export vérifiés. **Durée :** 5–8 min/moteur.

1. Revenez au **projet original** via `My Projects` → `Open project`.
2. Attendez `Saved locally` ; en cas d'attente, utilisez `Save now / retry` et attendez le résultat. Notez nombre de lignes/images, colonnes/classes, réglages et IDs d'expériences.
3. Appuyez sur `F5`. Attendez la restauration puis ouvrez le même projet si nécessaire.
4. Vérifiez les données et réglages dans Dataset Studio, le snapshot s'il est encore compatible et les runs de `Experiment History`. Dans Evaluate, choisissez `Stored evaluation history` pour revoir les mesures enregistrées sans lancer un nouveau test.
5. Chargez explicitement le modèle sauvegardé avec le bouton du tableau ou `Model Library` → `Load & test`, puis refaites la prédiction de référence.
6. Après sauvegarde, fermez cet onglet. Rouvrez le navigateur **dans le même profil**, à la même adresse, et vérifiez à nouveau `My Projects` et une restauration de modèle.

**Résultat attendu :** sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de page/recherche temporaires peuvent se réinitialiser. Une opération interrompue ne reprend pas automatiquement.

**Problèmes / solutions :** serveur arrêté → relancez SYS-01, sans changer de port. Source introuvable dans un projet vide d'import → revenez au projet d'origine. Aucune de ces vérifications ne nécessite de vider IndexedDB.

- [ ] CYC-04 réussi manuellement pour le moteur noté : __________.

<a id="cyc-05"></a>

### CYC-05 — Gestion de la copie et retour entre écrans — Niveau 2, à refaire ×5

**Objectif :** gérer un modèle sans effacer son historique ni son projet. **Prérequis :** ZIP de sécurité ; copie importée de CYC-03. **Durée :** 3–8 min/moteur.

1. Dans `Model Library`, recherchez la copie importée et testez `Filter by task`, puis retirez le filtre avec `All engines`.
2. Cliquez `Rename`, saisissez un nom commençant par `JETABLE - Modèle importé`, puis `Save model name`.
3. Cliquez `Load & test`. Déchargez uniquement cette copie via le contrôle du tableau de la section 9. Vérifiez qu'elle existe encore dans `Model Library` et peut être restaurée.
4. Pour essayer la suppression, restez sur **la copie de test**, cliquez `Delete copy`, puis `Cancel` ; rien ne doit disparaître.
5. Une suppression confirmée peut être refusée parce que la copie est liée à un projet : c'est une protection normale. Si vous souhaitez réellement supprimer cette seule copie, ouvrez son projet d'import → `Export` → bouton `Unlink ...` correspondant, puis revenez à la bibliothèque et `Confirm model deletion`. Ne déliez jamais le modèle original pour ce test.
6. Revenez au projet original : `Evaluate` → `Continue to Playground`, puis `Open Model Library`, puis `My Projects`. Vérifiez qu'aucune navigation ne déclenche d'apprentissage ou ne remplace la source.

**Résultat attendu :** renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Les poids chargés peuvent survivre à la suppression d'une copie disque : ce sont deux ressources distinctes.

**Problèmes / solutions :** la liste n'est pas un chargement automatique de tous les poids. Gardez l'original lié et son ZIP. Si le bouton de déliaison diffère, utilisez exactement la ligne moteur : `Unlink tabular copy`, `Unlink regression copy`, `Unlink text model`, `Unlink clustering model`, ou image `Unlink from current project`.

- [ ] CYC-05 réussi manuellement pour le moteur noté : __________.

## 10. Fonctions complémentaires

<a id="fun-01"></a>

### FUN-01 — Quick Compare supervisé et alternatives — Niveau 2

**Objectif :** lancer une petite comparaison explicitement confirmée. **Prérequis :** projet préparé ; aucune opération active ; modèles importants sauvegardés. **Durée :** 5–20 min/type.

1. Dans `Train Model`, sauvegardez puis déchargez vos modèles de test chargés pour disposer de **trois places libres** (Bank/Regression) ou **deux** (SMS), tous moteurs confondus.
2. Dans `Training Configuration`, ouvrez `Optional Quick Compare` → `Review Quick Compare`.
3. Vérifiez les choix : Bank = Logistic Regression / Decision Tree / Random Forest ; immobilier = Linear / Ridge / Random Forest Regression ; SMS = Naive Bayes / Logistic Regression.
4. Constatez qu'aucun run ne démarre avant `Confirm Quick Compare`. Essayez d'abord `Keep current model`, puis recommencez et confirmez.
5. Observez les runs **séquentiels**, leur sauvegarde indépendante et le compteur. Dans `Experiment History`, cochez les runs terminés puis `Model Comparison`.
6. Lisez l'ordre sur la validation du même snapshot ; le test final ne doit pas classer ces modèles. Faites l'annulation dans FUN-09 si vous souhaitez l'essayer.

**Résultat attendu :** trois ou deux expériences au plus selon le moteur, aucune suppression automatique d'un ancien modèle. Images : pas de Quick Compare, utilisez IMG-04. Clustering : `Explore a few K values`, voir CLU-04.

**Problèmes / solutions :** bouton bloqué avec des places occupées = comportement attendu. Des expériences de sources/partitions différentes peuvent être montrées sans classement commun. Ne libérez pas de place en supprimant un projet personnel.

- [ ] FUN-01 réussi manuellement ; moteurs vérifiés : __________.

<a id="fun-02"></a>

### FUN-02 — Webcam physique, autorisation et arrêt — Niveau 3

**Objectif :** vérifier votre vrai matériel et l'arrêt effectif des captures. **Prérequis :** modèle d'images sauvegardé/chargé, caméra disponible, adresse locale sécurisée acceptée par le navigateur. **Durée :** 10–20 min.

1. Ouvrez `Predict` du projet d'images et choisissez le modèle. Arrêtez toute autre opération.
2. Dans `Optional webcam`, laissez décochée l'option d'enregistrement des sorties caméra. Cliquez `Start camera` et accordez l'autorisation vidéo si vous êtes d'accord.
3. Vérifiez aperçu, statut, compteur de frames et fréquence. Présentez un papier puis une canette ; notez les réponses sans exiger qu'elles soient correctes.
4. Cliquez `Stop camera`. Vérifiez que le compteur se stabilise et que l'indicateur caméra du navigateur/système s'éteint.
5. Si plusieurs caméras existent, cliquez `List cameras`, choisissez `Camera`, puis redémarrez et arrêtez. Les noms peuvent rester anonymes avant autorisation.
6. Redémarrez ; testez successivement changement de modèle, navigation vers `My Projects`, changement de projet et masquage de l'onglet. À chaque essai, vérifiez arrêt/cleanup avant de redémarrer volontairement.
7. Facultatif : cochez `Explicitly record bounded camera outputs in session history (never frames; never persistent)`, démarrez brièvement, arrêtez, puis actualisez : aucune sortie caméra ne doit être restaurée, même si l'historique ordinaire persiste.

**Résultat attendu :** demande explicite de permission, frames traitées séquentiellement, aucune capture cachée après arrêt/navigation. Aucun fichier vidéo ni frame conservé par l'historique. La fréquence est une mesure, pas une promesse de fluidité.

**Problèmes / solutions :** caméra occupée → fermez l'autre application puis réessayez ; aucune caméra → cas non testable sur cet appareil. La caméra peut partager un voyant avec une autre application : vérifiez aussi l'état des permissions du site. ERR-09 couvre le refus. Le comportement de vraies photos est à distinguer des tests automatiques avec un flux synthétique.

- [ ] FUN-02 réussi manuellement ; appareil/navigateur : __________.

<a id="fun-03"></a>

### FUN-03 — Historique de prédiction et confidentialité — Niveau 2

**Objectif :** contrôler ce qui est gardé et pendant combien de temps. **Prérequis :** modèle de test chargé, quelques sorties non sensibles ; ne touchez pas aux anciennes préférences sans les noter. **Durée :** 8–15 min.

1. Notez l'état initial de `Explicitly persist non-camera output history in this browser` dans `Prediction History`. Si des sorties précieuses existent, ne testez pas leur suppression ; utilisez un profil séparé dédié à la recette si nécessaire.
2. Avec la persistance désactivée, faites deux prédictions ; retrouvez leurs sorties et références de modèle, mais pas le texte/les nombres d'entrée ni les images.
3. Activez `Show all model references` ; changez de modèle et vérifiez le filtre. Revenez au modèle de test.
4. Actualisez avec persistance désactivée : cet historique de session ne doit pas revenir. Restaurez le modèle sauvegardé sans le réentraîner.
5. Activez la persistance explicitement, prédisez une entrée non sensible, actualisez : les sorties ordinaires doivent revenir.
6. Désactivez la persistance et actualisez : ces sorties persistées ne doivent plus revenir. Cela ne supprime pas le projet ni le modèle.
7. Sur des sorties de test seulement, essayez `Delete output record`, puis `Clear prediction history` et sa confirmation. Le maximum conservé est 100 sorties ; les lots n'enregistrent des sorties que si leur propre case est cochée.

**Résultat attendu :** opt-in clair, historique borné, sorties uniquement ; caméra jamais persistée. Les labels/scores eux-mêmes peuvent être sensibles. Une erreur de quota doit être visible sans prétendre à une écriture réussie.

**Problèmes / solutions :** ne videz pas localStorage à la main : utilisez les contrôles de l'app. La désactivation ne vide pas nécessairement les sorties déjà en mémoire avant l'actualisation, mais enlève leur persistance. Restaurer des images en mémoire n'est pas une restauration d'historique de caméra.

- [ ] FUN-03 réussi manuellement.

<a id="fun-04"></a>

### FUN-04 — Télécharger les rapports d'évaluation — Niveau 2

**Objectif :** exporter des mesures lisibles avec des exemples privés exclus par défaut. **Prérequis :** une évaluation enregistrée ; à répéter au moins en classification, régression et clustering. **Durée :** 5–10 min/type.

1. `Evaluate` → sélectionnez modèle ou `Stored evaluation history`.
2. Dans `Evaluation Report`, laissez décochée l'inclusion d'exemples privés. Cliquez `Download evaluation JSON`, `Download evaluation CSV`, `Download evaluation HTML`.
3. Ouvrez JSON/CSV dans Bloc-notes et HTML dans le navigateur. Comparez métriques, effectifs, modèle, date et protocole avec l'écran.
4. Cliquez `Open print-friendly report`, vérifiez la mise en page puis annulez l'impression ; aucune imprimante n'est nécessaire.
5. Dans `Error Analysis`, choisissez **un seul exemple de test public** avec `Select for optional export`, puis cochez `Explicitly include only ... individually selected examples ...` et téléchargez à nouveau.
6. Vérifiez qu'un seul exemple choisi est ajouté ; aucune image binaire n'est ajoutée. Décochez ensuite l'inclusion et recontrôlez l'export par défaut.

**Résultat attendu :** mesures égales aux mesures enregistrées, pas de lignes/textes/images/vocabulaire par défaut. Une valeur non définie doit rester signalée, pas devenir un faux zéro de performance garanti.

**Problèmes / solutions :** bloqueur de pop-up → autoriser seulement la fenêtre de rapport locale. Un ancien résultat peut ne plus posséder d'exemples individuels : les agrégats restent consultables et le manque d'exemples doit être expliqué.

- [ ] FUN-04 réussi manuellement ; types vérifiés : __________.

<a id="fun-05"></a>

### FUN-05 — Source backup et restauration indépendante — Niveau 2

**Objectif :** récupérer sources et réglages sans écraser le projet original. **Prérequis :** un projet `MANUEL -` sauvegardé ; son modèle ZIP gardé séparément ; place pour une copie. **Durée :** 8–15 min/type.

1. Notez le nom original, effectif, colonnes/classes et réglages, puis attendez `Saved locally`.
2. `Settings & privacy` → `Project source backup` → `Back up current project sources`.
3. Lisez l'avertissement : données brutes privées et noms de fichiers inclus ; **modèles, préparation, expériences et évaluations exclus**. Cliquez `Generate private source backup` seulement si vous souhaitez ce fichier local.
4. Gardez le ZIP distinct d'un modèle, par exemple `MANUEL-SMS-sources.zip`.
5. Dans `Preview project backup ZIP`, choisissez ce fichier. Vérifiez nom/type/effectif et annonce d'une nouvelle identité. Essayez d'abord `Cancel` : pas de copie à créer.
6. Recommencez et cliquez `Confirm independent source restoration` alors que l'original existe encore.
7. `My Projects` → `Refresh projects & storage` → ouvrez le projet dont le nom finit par `(restored)`. Vérifiez sources, labels/groupes ou colonnes/réglages.
8. Vérifiez que ce nouveau projet n'a pas de préparation, modèle ou historique artificiellement restaurés. Actualisez et rouvrez-le. Vérifiez que l'original reste intact.
9. Pour prédire sans réentraîner dans cette copie, importez **séparément** votre ZIP de modèle avec CYC-03. Pour de nouveaux entraînements, préparez d'abord à nouveau.

**Résultat attendu :** restauration atomique indépendante, sources et réglages conservés, contenu non pris en charge annoncé. Un projet d'images peut dépasser 8 MiB même avec moins de 500 images : refus normal, sans omission silencieuse de fichiers.

**Problèmes / solutions :** ne confondez pas les deux ZIP. Si la sauvegarde d'images est trop grande, gardez les originaux et le modèle ZIP ; pour tester la restauration image, créez un petit projet de sources distinct, éventuellement non préparé. Ne réduisez pas le vrai projet pour faire passer le test.

- [ ] FUN-05 réussi manuellement ; types vérifiés : __________.

<a id="fun-06"></a>

### FUN-06 — Benchmark sans inventer une performance cible — Niveau 2

**Objectif :** lire les durées locales et distinguer chargement, préparation et prédiction. **Prérequis :** modèles sauvegardés ; pas de caméra active ; alimentation stable conseillée. **Durée :** 5–20 min/type.

1. Dans le workflow, ouvrez `Advanced tools & diagnostics` → `Benchmark`.
2. Tableau : `Measure warm tabular inference` ; régression : `Measure regression inference` ; texte : `Measure text inference` ; clustering : `Measure clustering inference`. Lancez le bouton du moteur courant puis lisez médiane/P95 ou détails mesurés.
3. Images : dans `Predict`, essayez d'abord `Benchmark image (1 warm-up + 5 measured)` avec une image choisie. Dans l'écran `Benchmark diagnostics`, choisissez une `Benchmark reference image`, mettez `Measured iterations` à **20** et `Excluded warm-ups` à **1**, puis `Run full inference benchmark`.
4. Notez moteur, algorithme, nombre d'exemples, appareil, navigateur, backend et durées. Une chauffe exclue ne doit pas être comptée comme mesure froide.
5. Pour les images, `Download benchmark JSON` exporte les mesures. Laissez les scénarios 300/500 images pour un essai de charge séparé ; n'utilisez pas `Run dataset benchmark` comme remplacement de l'entraînement fonctionnel.

**Résultat attendu :** mesures issues de votre machine, pas une constante fabriquée ni une garantie de rapidité. Une médiane inférieure au P95 est généralement cohérente ; ne comparez pas des tâches/données différentes comme si elles avaient la même difficulté.

**Problèmes / solutions :** les métriques « warm » excluent préparation/chargement. Les petits benchmarks synchrones peuvent finir avant qu'une annulation soit possible ; ce n'est pas une fausse annulation. Le cache et le backend peuvent changer fortement les temps.

- [ ] FUN-06 réussi manuellement ; types vérifiés : __________.

<a id="fun-07"></a>

### FUN-07 — Exemple d'intégration autonome du ZIP — Niveau 2

**Objectif :** utiliser le modèle exporté sans React ni données d'entraînement. **Prérequis :** ZIP de CYC-03, Node déjà disponible ; ne faites cet essai qu'avec votre propre ZIP exporté. **Durée :** 5–15 min/moteur.

1. Extrayez **votre ZIP exporté par DataLab** dans un dossier neuf hors du dossier source de l'application. Gardez ses sous-dossiers et fichiers inchangés.
2. Lisez son `README.md`. N'ouvrez/exécutez pas les scripts d'une archive reçue d'un tiers pour ce test.
3. Dans une nouvelle fenêtre PowerShell, placez-vous dans ce dossier et utilisez le mini-serveur de l'annexe F, qui emploie uniquement Node déjà installé.
4. Ouvrez `http://127.0.0.1:5180/example/`. Un double-clic en `file://` peut empêcher le chargement ; ce n'est pas un bug du modèle.
5. Donnez les mêmes entrées qu'en CYC-03. Pour les tableaux, le formulaire de l'exemple attend des features JSON ; l'annexe E donne les noms/valeurs. Pour le texte, collez la même phrase ; pour l'image, choisissez le même fichier.
6. Comparez classe/valeur/distances/scores au résultat original, puis `Ctrl+C` dans le terminal de ce mini-serveur.

**Résultat attendu :** inférence autonome cohérente sans réentraîner. L'exemple d'images a besoin du backbone MobileNet et peut télécharger ses dépendances publiques ; le fichier de tête seul ne transforme pas une image brute.

**Problèmes / solutions :** port 5180 occupé → arrêtez seulement votre ancien mini-serveur ou notez le conflit ; ne tuez pas un processus inconnu. Le protocole de fichier et un blocage réseau des dépendances d'images peuvent empêcher le démarrage. Aucun export ONNX/Python/API cloud n'est implémenté ici.

- [ ] FUN-07 réussi manuellement ; types vérifiés : __________.

<a id="fun-08"></a>

### FUN-08 — Exclusions, correction de labels et remplacement protégé — Niveau 2

**Objectif :** vérifier les outils Dataset Studio sans altérer un corpus personnel. **Prérequis :** copie `JETABLE -` d'un projet de test ; original/export conservés. **Durée :** 8–15 min.

1. Dans `Data Preview` de la copie CSV, sélectionnez une ligne et `Exclude selected rows` ; confirmez. Notez son numéro d'origine.
2. Filtrez les lignes exclues, puis utilisez `Data Quality` → `Restore all excluded rows`. Vérifiez que l'original n'a pas été réécrit silencieusement et que les effectifs reviennent.
3. Sur une copie SMS, sélectionnez un message, saisissez `New label for selected documents` et cliquez `Apply label change` ; utilisez un label de test clairement identifié.
4. Dans `Text quality and labels`, testez `Existing text label` / `Replacement label` → `Review label rename`. Sauvegardez le CSV proposé, puis annulez ; ne confirmez un renommage réel que sur la copie jetable.
5. Dans `Data Import`, choisissez un autre CSV valide : la boîte `Replace the editable CSV?` doit apparaître. Cliquez `Keep current data` et contrôlez source/réglages conservés.
6. Images, dans une copie : sélectionnez un exemple → `Exclude selected images (unlabel)`. Pour le restaurer, ouvrez `Data Import`, choisissez sa classe dans `Import / batch target class`, revenez à `Data Preview`, sélectionnez de nouveau cette image et cliquez `Apply target class`. Si une confirmation est demandée, elle doit concerner seulement l'image choisie.

**Résultat attendu :** exclusions réversibles ; changements explicites créant une nouvelle version et invalidant la préparation. Les anciens modèles gardent leurs anciennes classes/provenances ; ils ne sont pas réentraînés automatiquement.

**Problèmes / solutions :** annuler un remplacement conserve la source actuelle. Une correction de label ne garantit pas la validité d'une ancienne évaluation ; gardez le projet original pour reproduire ses résultats. Une duplication initiale n'emporte pas les anciens modèles comme nouvel historique.

- [ ] FUN-08 réussi manuellement.

<a id="fun-09"></a>

### FUN-09 — Annuler préparation, apprentissage et lot — Niveau 3

**Objectif :** interrompre à une frontière sûre sans perdre les sources ni les anciens modèles. **Prérequis :** projets de test, modèle de référence sauvegardé et exporté ; opérations suffisamment longues. **Durée :** 10–20 min.

1. Images : lancez une vraie préparation dans un projet de test puis cliquez `Cancel` pendant l'avancement. Vérifiez les originaux, puis relancez `Prepare dataset`.
2. Dans `Train Model`, démarrez une nouvelle formation de test, puis `Cancel training`. Attendez le nettoyage et un état arrêté/annulé ; ne fermez pas le navigateur pour simuler le bouton.
3. Vérifiez qu'une expérience annulée n'est pas présentée comme un modèle terminé valide. Restaurez votre ancien modèle et refaites sa prédiction.
4. Pour Quick Compare, annulez après au moins un run terminé : les runs terminés/sauvegardés doivent rester ; la séquence ne reprend pas automatiquement.
5. Dans `Batch Predictions`, utilisez un lot de 20 images ou jusqu'à 100 lignes, `Run batch predictions` puis `Cancel batch predictions`. Notez succès, erreurs et non traités ; le résultat en vol après annulation doit être ignoré.
6. Testez également la navigation hors du Playground pendant un lot : aucun ancien résultat ne doit apparaître comme sortie d'un nouveau modèle/projet.

**Résultat attendu :** arrêt sûr, sources conservées, anciens poids utilisables, aucune prétendue réussite de travail non terminé. Les sorties avant annulation peuvent être exportées, pas les échantillons non traités.

**Problèmes / solutions :** un calcul court peut finir avant votre clic : notez « terminé trop vite », pas « annulation validée ». Certaines évaluations synchrones bornées n'ont pas de bouton d'annulation intermédiaire ; l'interface le précise. Ne forcez pas une erreur de stockage pour ralentir le test.

- [ ] FUN-09 réussi manuellement.

<a id="fun-10"></a>

### FUN-10 — Confidentialité du CSV de prédictions — Niveau 2

**Objectif :** distinguer sorties exportées et conservation volontaire des entrées. **Prérequis :** modèle Bank/Regression/SMS/Clustering de test ; CSV de prédiction annexe E. **Durée :** 5–10 min.

1. Dans `Batch Predictions`, laissez décochées `Explicitly retain private batch input values in this session for optional export` et l'inclusion dans l'export. Importez le CSV et lancez le lot.
2. Téléchargez `Download batch results CSV`, ouvrez-le dans **Bloc-notes**, et vérifiez IDs/ordre/sorties sans les valeurs sources. Pour SMS, cherchez une phrase entière du lot : elle doit être absente.
3. Rechargez le fichier de test : le compteur de traitement doit repartir à zéro et aucune prédiction ne doit démarrer seule.
4. Avant de relancer, cochez explicitement la conservation des entrées. Lancez, puis cochez séparément `Explicitly include retained private inputs in downloaded CSV` et téléchargez.
5. Vérifiez la présence de la colonne `explicitly_included_input` uniquement dans l'export volontaire ; ne partagez pas ce fichier sans le relire. Les entrées retenues sont de session, pas des enregistrements de l'historique de prédiction.
6. Sur un lot d'images, vérifiez que l'export d'entrées n'est pas disponible : fichiers, frames et noms d'images ne sont pas ajoutés. Pour des labels commençant par une formule de tableur, contrôlez leur neutralisation en texte ; n'exécutez pas de macro ni de contenu téléchargé pour ce test.

**Résultat attendu :** export privé par défaut, deux consentements distincts pour retenir puis inclure des entrées structurées, aucune exportation implicite d'images.

**Problèmes / solutions :** cocher l'inclusion après un run où rien n'a été retenu ne recrée pas rétroactivement les entrées ; rechargez et relancez volontairement. Un fichier de sortie consulté dans Excel peut être interprété différemment : Bloc-notes permet d'inspecter le contenu exact sans calcul de formules.

- [ ] FUN-10 réussi manuellement.

## 11. Erreurs et limites

**Tous ces essais utilisent `JETABLE - ...`, jamais une source personnelle.** Un refus expliqué, sans perte de l'état valide, est une réussite du contrôle de validation. Une erreur ML (mauvaise classe ou prix peu précis) n'est pas automatiquement une erreur logicielle.

<a id="err-01"></a>

### ERR-01 — Fichier non pris en charge et fichier vide — Niveau 3

**Objectif :** refuser un faux import sans changer la source précédente. **Prérequis :** fichiers sûrs de l'annexe E ; projet jetable avec source valide. **Durée :** 3–6 min.

1. Dans `Data Import`, essayez `pas-un-csv.txt` par glisser-déposer si le sélecteur masque cette extension.
2. Essayez `vide.csv` (zéro octet), puis `entete-seule.csv` (en-tête sans exemple).
3. Si une confirmation de remplacement apparaît pour un fichier non vide, confirmez uniquement dans ce projet jetable pour déclencher la validation.
4. Vérifiez message et effectif/source inchangés. Images : essayez `fausse-image.png`, qui est du texte avec une extension d'image.

**Résultat attendu :** refus explicite ou erreur de décodage ; aucun faux succès, aucune perte de la source déjà sauvegardée. Un mélange d'images valides/invalides peut accepter les valides et compter les rejets.

**Problèmes / solutions :** extension filtrée par Windows = utilisez le glisser-déposer, pas un changement des filtres de sécurité du navigateur. Un sélecteur ne laissant pas choisir le fichier invalide constitue déjà une prévention, mais ne remplace pas le test de validation interne.

- [ ] ERR-01 réussi manuellement.

<a id="err-02"></a>

### ERR-02 — Doublons et labels contradictoires — Niveau 3

**Objectif :** détecter les copies et empêcher une partition trompeuse. **Prérequis :** copie jetable ; `doublons.csv` de l'annexe E et/ou copies d'une image de test. **Durée :** 5–10 min.

1. Importez le CSV de doublons dans un nouveau projet tabulaire jetable ; cible `label`, entrée `x`.
2. Consultez `Data Quality`. Vérifiez que copies exactes et réponses contradictoires sont identifiées ; tentez la préparation et lisez le message.
3. Pour les images, importez deux fois le même fichier, éventuellement une copie renommée ; vérifiez détection par contenu, pas seulement par nom.
4. Attribuez volontairement la copie au mauvais label, toujours dans le projet jetable. Vérifiez l'alerte de conflit.
5. Pour le texte, essayez deux textes se normalisant de la même manière avec des labels différents. Ne prétendez pas réparer le conflit avec le seul `dropDuplicates`.

**Résultat attendu :** doublons examinables/groupés ou explicitement exclus selon le réglage ; conflits bloquants expliqués. Des copies ne doivent pas être comptées comme exemples indépendants dans des partitions différentes.

**Problèmes / solutions :** le petit CSV d'erreur n'a pas forcément assez d'exemples pour former toutes les partitions : plusieurs refus peuvent être corrects. Notez chaque message. Pour reprendre le parcours normal, rouvrez le projet valide au lieu de fabriquer des groupes artificiels.

- [ ] ERR-02 réussi manuellement.

<a id="err-03"></a>

### ERR-03 — Valeur d'entrée manquante et cible manquante — Niveau 3

**Objectif :** distinguer un nombre manquant d'une réponse inconnue. **Prérequis :** copie de test du CSV immobilier, ou `manquants.csv` de l'annexe E. **Durée :** 5–10 min.

1. Dans une copie externe du CSV immobilier, videz une cellule `house_age` d'une ligne ; conservez son prix. Importez cette copie dans un projet jetable, configurez les mêmes champs et `median`.
2. Examinez `Data Quality` puis préparez. L'entrée numérique manquante peut être imputée ; elle ne doit pas supprimer silencieusement la ligne.
3. Dans une autre copie, videz le **prix** de la même ligne. Essayez de préparer sans cocher d'exclusion : l'application doit expliquer la cible manquante/invalide.
4. Après examen, essayez `Exclude missing or invalid targets` dans la régression et préparez de nouveau. Notez le nombre de lignes explicitement exclues.
5. Dans Playground du modèle initial, laissez un champ numérique vide : le formulaire explique l'utilisation de la valeur d'imputation figée. La cible reste absente du formulaire.

**Résultat attendu :** imputation de feature et exclusion explicite de cible traitées différemment ; pas de prix réel inventé pour entraîner.

**Problèmes / solutions :** un petit CSV contenant surtout des cellules vides peut manquer d'exemples valides et être refusé. Gardez assez de lignes réelles ; ne mélangez pas les colonnes cible et entrée pour faire passer le contrôle.

- [ ] ERR-03 réussi manuellement.

<a id="err-04"></a>

### ERR-04 — Cible ou réglage incorrect — Niveau 3

**Objectif :** bloquer une configuration incohérente avant l'apprentissage. **Prérequis :** projet jetable avec CSV importé. **Durée :** 5–8 min.

1. Sans cible sélectionnée, essayez de préparer un projet de classification ou de régression.
2. En régression, essayez une colonne textuelle comme cible : message de valeurs non numériques attendu.
3. En classification tabulaire, essayez un identifiant numérique presque unique comme cible, sans cocher la confirmation des codes : ne confirmez pas une interprétation artificielle pour contourner l'alerte.
4. Avec une configuration correcte, saisissez temporairement des ratios ne totalisant pas 1 et essayez de préparer ; remettez 0.70/0.15/0.15.
5. Images, paramètres avancés : essayez `Epochs` = **1** ou `Learning rate` = **0**, constatez le blocage/diagnostic, puis remettez **5** et **0.001** sans lancer le mauvais réglage.
6. Clustering : vérifiez qu'aucune cible n'est demandée et qu'un K non admissible est refusé.

**Résultat attendu :** configuration invalide signalée ; pas de run terminé fictif. Les contrôles HTML peuvent aussi empêcher une saisie hors limites.

**Problèmes / solutions :** les limites d'epochs concernent les images ; elles ne s'appliquent pas à Linear Regression ou à un arbre. Revenez aux cartes d'algorithmes/defaults si vous avez perdu les réglages de départ.

- [ ] ERR-04 réussi manuellement.

<a id="err-05"></a>

### ERR-05 — Trop peu d'images ou de groupes indépendants — Niveau 3

**Objectif :** comprendre le minimum requis pour une évaluation séparée. **Prérequis :** nouveau projet d'images jetable, photos de test publiques. **Durée :** 5–12 min.

1. Créez deux classes et importez seulement cinq images par classe, correctement étiquetées.
2. Essayez `Generate split` / `Prepare dataset` et lisez l'explication d'effectifs insuffisants.
3. Sur un autre petit projet de test suffisamment fourni, donnez à **toutes** les images le même `Shared group ID` avec `Assign group`.
4. Essayez de générer une partition et de préparer ; il ne doit pas être possible de répartir un seul groupe indépendant entre train, validation et test.
5. Rouvrez votre projet d'images valide pour continuer ; ne modifiez pas les groupes réels de ce projet pour contourner le refus.

**Résultat attendu :** refus clair si moins de 30 images uniques valides par classe ou indépendance insuffisante. Copier 30 fois une photo ne remplit pas le minimum.

**Problèmes / solutions :** un effectif brut élevé ne suffit pas. Les copies et groupes liés réduisent le nombre d'exemples indépendants. Ajoutez de vraies sources distinctes ou laissez le test bloqué avec la cause exacte.

- [ ] ERR-05 réussi manuellement.

<a id="err-06"></a>

### ERR-06 — Entrée de prédiction incorrecte ou inconnue — Niveau 3

**Objectif :** produire une erreur locale ou un avertissement conforme à la transformation figée. **Prérequis :** modèle de test chargé. **Durée :** 5–10 min/type.

1. Dans un champ numérique de Playground, saisissez `abc`, puis `Predict structured input` : refus attendu, pas un prix `NaN` ou une ligne annoncée réussie.
2. Essayez ensuite un nombre fini hors plage observée, par exemple `age` **200** pour Bank : avertissement possible et prédiction non garantie.
3. Pour une catégorie, choisissez `Unseen category (test unknown policy)`. Avec `bucket`, attendez une sortie avec avertissement ; avec un **modèle préparé/entraîné** en politique `reject`, attendez un refus. Modifier le projet courant ne reconfigure pas un ancien modèle chargé.
4. Texte : essayez une chaîne vide, puis le texte inconnu de TXT-06. La première est refusée ; le second peut produire une sortie avec faible couverture.
5. Dans un lot, remplacez un nombre par `abc`, au milieu de deux lignes valides. Lancez le lot : l'erreur doit rester attachée à sa ligne, sans empêcher les lignes valides de continuer.

**Résultat attendu :** contrôle par champ/ligne, modèle conservé, reprise possible après correction. Un avertissement hors plage n'impose pas nécessairement un refus total.

**Problèmes / solutions :** une borne observée n'est pas une règle métier universelle. Pour tester une autre politique, il faut réellement préparer/entraîner un autre modèle ; gardez la première copie comme référence.

- [ ] ERR-06 réussi manuellement ; types vérifiés : __________.

<a id="err-07"></a>

### ERR-07 — Archive corrompue, mauvaise tâche et mauvais type de ZIP — Niveau 3

**Objectif :** refuser un import dangereux/incompatible avant enregistrement. **Prérequis :** ZIP original gardé intact ; fichiers factices de l'annexe E. **Durée :** 5–10 min.

1. Notez le nombre de copies de test dans `Model Library` et le nombre de projets dans `My Projects`.
2. Dans un projet de régression vide de test, essayez `Import model ZIP` avec un ZIP tabulaire : incompatibilité de tâche attendue, sans confirmation de sauvegarde utilisable.
3. Essayez `modele-corrompu.zip` de l'annexe E, qui est un texte ordinaire renommé : refus d'archive attendu.
4. Essayez un vrai **source backup ZIP** dans l'import de modèle : refus de format attendu. Inversement, essayez un ZIP de modèle dans `Preview project backup ZIP` de Settings.
5. Facultatif, sur **une copie** du ZIP de modèle : extrayez, modifiez un nombre dans `model.json` ou `weights.bin`, recompressez les fichiers à la racine et tentez l'import. Un refus de checksum/format est attendu ; ne lancez jamais les scripts de cette archive altérée.
6. Revenez aux listes et confirmez qu'aucune copie importée/projet partiel n'a été ajouté après l'échec. Réimportez votre ZIP original sain pour vérifier la récupération.

**Résultat attendu :** intégrité/compatibilité contrôlées ; aucun script importé exécuté, aucune copie corrompue présentée comme modèle valide.

**Problèmes / solutions :** les outils de recompression peuvent modifier l'organisation du ZIP et provoquer un autre refus que le checksum : cela reste un refus sûr, notez sa cause exacte. Pour un test précis de corruption binaire, les tests automatiques sont plus reproductibles ; ne modifiez pas l'archive de sécurité originale.

- [ ] ERR-07 réussi manuellement.

<a id="err-08"></a>

### ERR-08 — Annulation d'import ou de remplacement — Niveau 3

**Objectif :** conserver la dernière source valide. **Prérequis :** projet jetable avec un CSV sauvegardé et une copie externe. **Durée :** 3–8 min.

1. Notez fichier/effectif/colonnes, choisissez un autre CSV, puis `Keep current data` dans la confirmation : la source doit rester la même.
2. Recommencez avec un CSV de test assez grand mais sous les limites, confirmez intentionnellement le remplacement et cliquez `Cancel CSV import` si la lecture est encore active.
3. Lisez le message exact et vérifiez la source affichée ; rechargez seulement après fin de l'opération et sauvegarde.
4. Si la sauvegarde atomique avait déjà commencé, elle peut terminer le remplacement : vérifiez une source **complète**, jamais un mélange partiel de l'ancienne et de la nouvelle.

**Résultat attendu :** annulation avant commit conservant l'ancien état, ou commit atomique complet déjà engagé explicitement expliqué. Pas de demi-source ni de faux état « prêt ».

**Problèmes / solutions :** un petit fichier peut finir trop vite ; notez « annulation non exercée ». Ne créez pas de fichier au-delà des limites pour rendre volontairement l'app instable.

- [ ] ERR-08 réussi manuellement.

<a id="err-09"></a>

### ERR-09 — Refuser l'autorisation caméra — Niveau 3

**Objectif :** vérifier une erreur compréhensible et une récupération possible. **Prérequis :** caméra physique, modèle d'images chargé, réglage de permission du site connu. **Durée :** 5–8 min.

1. Dans `Predict`, cliquez `Start camera`, puis choisissez `Bloquer` / `Refuser` dans la demande du navigateur.
2. Attendez le statut d'erreur et vérifiez qu'aucune image n'est capturée ni compteur incrémenté.
3. Cliquez `Stop camera` si l'action est disponible ; quittez l'écran et revenez pour vérifier l'absence de capture cachée.
4. Pour réessayer, ouvrez seulement les **permissions de caméra de ce site** depuis l'icône près de l'adresse, autorisez la caméra puis actualisez et restaurez le modèle. Ne choisissez aucune commande d'effacement des données du site.
5. Reprenez un bref démarrage/arrêt selon FUN-02, puis remettez votre préférence d'autorisation initiale si vous le souhaitez.

**Résultat attendu :** refus géré, pas de boucle de demandes automatiques ni de capture après navigation. L'app ne contourne pas une permission refusée.

**Problèmes / solutions :** certains navigateurs conservent le refus sans redemander ; cela se règle dans les permissions, pas dans IndexedDB. Pas de caméra physique = `Not tested`, pas une validation matérielle automatique.

- [ ] ERR-09 réussi manuellement.

<a id="err-10"></a>

### ERR-10 — Préparation devenue ancienne — Niveau 3

**Objectif :** empêcher un entraînement présenté comme actuel avec d'anciens réglages. **Prérequis :** projet `JETABLE -` avec source valide et préparation terminée. **Durée :** 5–10 min.

1. Notez l'ID/version du snapshot, sans changer le projet original de référence.
2. Dans `Labels and Features`, retirez une feature, ou dans `Data Preview`, excluez explicitement une ligne de la copie de test.
3. Revenez à `Train Model` : préparation absente/ancienne et action bloquée ou explication de retour à Dataset Studio attendue.
4. Ouvrez `Preparation`, préparez à nouveau, vérifiez un nouvel état compatible et relancez un entraînement seulement si souhaité.
5. Si ce projet de test avait déjà un modèle/une évaluation, vérifiez qu'ils restent historiques et ne deviennent pas silencieusement des mesures du nouveau jeu.

**Résultat attendu :** invalidation de la préparation actuelle après changement de source/réglages, anciens résultats conservant leur provenance.

**Problèmes / solutions :** le modèle chargé peut encore prédire avec ses entrées **anciennes et figées** : c'est normal. Une modification de l'écran de préparation ne change pas rétroactivement ses paramètres.

- [ ] ERR-10 réussi manuellement.

<a id="err-11"></a>

### ERR-11 — Limites de lots et de fichiers — Niveau 3

**Objectif :** vérifier les bornes sans saturer le stockage. **Prérequis :** fichiers générés en annexe E ; modèles de test. **Durée :** 5–10 min.

1. Dans Playground de régression, choisissez `lot-101.csv` (101 lignes) : refus avant prédiction ; aucun nouveau résultat annoncé comme traité.
2. Images : sélectionnez 21 petits fichiers dans un seul dossier de test pour le lot ; refus attendu au-delà de 20, avant inférence.
3. Dans un projet CSV jetable, essayez `trop-de-lignes.csv` (10 001 lignes) : message de limite de source attendu.
4. Si vous possédez déjà un fichier de plus de 10 MB ou une image dépassant la limite individuelle, essayez-le dans le projet jetable ; ne créez pas plusieurs centaines de MB pour ce test.
5. Après chaque refus, choisissez un petit fichier valide et vérifiez que l'app peut repartir.

**Résultat attendu :** rejet borné, aucune éviction des anciens projets ou modèles. Les seuils de source, batch et source backup sont différents et doivent être lus séparément.

**Problèmes / solutions :** ne cherchez pas à remplir le quota réel du navigateur. Les stress 300/500 images sont facultatifs, sur un projet de test, après exports et avec temps/mémoire surveillés ; ne sont pas nécessaires pour valider ce cas de limites.

- [ ] ERR-11 réussi manuellement.

<a id="err-12"></a>

### ERR-12 — Trois modèles chargés et récupération après refus — Niveau 3

**Objectif :** vérifier une limite mémoire explicite sans détruire les copies disque. **Prérequis :** trois copies de modèles **de test déjà sauvegardées/exportées** et une quatrième à charger ; pas de run actif. **Durée :** 5–10 min.

1. Chargez trois modèles compatibles avec vos projets de test, sans en créer inutilement de nouveaux.
2. Essayez d'en restaurer un quatrième ou de lancer un Quick Compare nécessitant plus de places disponibles.
3. Vérifiez le message de capacité ; les trois modèles précédents doivent rester utilisables, et aucune copie persistante ne doit être effacée automatiquement.
4. Déchargez **un seul modèle sauvegardé** avec le bouton du tableau de la section 9, puis restaurez le quatrième.
5. Revenez à `Model Library` : la copie déchargée doit toujours exister. Restaurez-la ultérieurement quand une place est libre.

**Résultat attendu :** limite partagée de trois respectée et récupération après déchargement. Une copie liée à un projet peut aussi refuser sa suppression : comportement normal de protection.

**Problèmes / solutions :** `Delete copy` n'est pas `Unload`. N'effacez pas une expérience ou un projet pour ce test. Sans quatre copies de test existantes, marquez le cas non exercé au lieu de remplir la bibliothèque artificiellement.

- [ ] ERR-12 réussi manuellement.

## 12. Annexes : fichiers de test et préparation locale

Ces commandes sont **des instructions à exécuter volontairement par vous**, pas des opérations déjà effectuées. Elles créent des fichiers de recette dans un **nouveau** dossier de vos téléchargements ; elles ne modifient pas le code ni le stockage du navigateur et n'installent aucune dépendance. N'exécutez pas les annexes dans la fenêtre PowerShell qui fait tourner Vite : ouvrez une deuxième fenêtre.

### A0 — Dossier de travail commun

Dans cette deuxième fenêtre, exécutez une fois :

```powershell
$recetteDir = Join-Path $env:USERPROFILE ('Downloads\DataLab-Recette-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
if (Test-Path -LiteralPath $recetteDir) { throw 'Ce dossier existe déjà : attendez une seconde et relancez ce bloc.' }
New-Item -ItemType Directory -Path $recetteDir | Out-Null
Write-Output $recetteDir
```

Notez ce chemin. Les annexes suivantes utilisent `$recetteDir` dans **la même fenêtre**. Si vous la fermez, restaurez la variable avec cette commande et collez le chemin noté sans ajouter de guillemets :

```powershell
$recetteDir = Read-Host 'Chemin du dossier DataLab-Recette déjà créé'
if (-not (Test-Path -LiteralPath $recetteDir -PathType Container)) { throw 'Dossier introuvable.' }
```

Pour les fichiers téléchargés, cliquez dans la barre d'adresse de l'Explorateur pour copier le chemin d'un dossier ; pour un fichier, utilisez `Copier en tant que chemin` et enlevez les guillemets externes si nécessaire. Les blocs suivants les retirent aussi à leurs entrées.

### A — Sous-ensemble TrashNet sans déplacer les originaux

Saisissez le **dossier `dataset-resized` extrait**, pas le ZIP ni le dossier parent de toute l'archive. Ce bloc réserve 40 images pour import et les 10 suivantes pour prédiction, pour chacune des trois classes.

```powershell
$trashRoot = (Read-Host 'Chemin du dossier dataset-resized extrait').Trim('"')
$imageImport = Join-Path $recetteDir 'images-import'
$imageReserve = Join-Path $recetteDir 'images-reserve'
if ((Test-Path -LiteralPath $imageImport) -or (Test-Path -LiteralPath $imageReserve)) {
    throw 'Sous-ensemble déjà créé : utilisez les dossiers existants ou un nouveau dossier de recette.'
}
foreach ($classe in @('paper','plastic','metal')) {
    $sourceClasse = Join-Path $trashRoot $classe
    if (-not (Test-Path -LiteralPath $sourceClasse -PathType Container)) { throw "Dossier manquant : $sourceClasse" }
    $photos = @(Get-ChildItem -LiteralPath $sourceClasse -File |
        Where-Object { $_.Extension -match '^\.(jpg|jpeg|png|webp)$' } |
        Sort-Object Name)
    if ($photos.Count -lt 50) { throw "Il faut au moins 50 images dans $classe." }
    $destImport = Join-Path $imageImport $classe
    $destReserve = Join-Path $imageReserve $classe
    New-Item -ItemType Directory -Path $destImport -Force | Out-Null
    New-Item -ItemType Directory -Path $destReserve -Force | Out-Null
    $photos | Select-Object -First 40 | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination $destImport
    }
    $photos | Select-Object -Skip 40 -First 10 | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination $destReserve
    }
}
Write-Output "Importer seulement : $imageImport"
Write-Output "Réserve non importée : $imageReserve"
```

Ce choix par nom n'est pas un échantillonnage scientifique et ne prouve pas l'indépendance des objets photographiés. Inspectez doublons et groupes dans l'application. Pour le lot de trois images, vous pouvez choisir trois fichiers d'une seule classe dans `images-reserve` ; testez aussi d'autres classes en prédiction individuelle.

### B — Bank : petit CSV et colonnes

Après avoir extrait `bank.zip`, donnez le chemin complet de **`bank.csv`** :

```powershell
$bankFile = (Read-Host 'Chemin complet de bank.csv extrait').Trim('"')
if (-not (Test-Path -LiteralPath $bankFile -PathType Leaf)) { throw 'bank.csv introuvable.' }
$bankRows = @(Import-Csv -LiteralPath $bankFile -Delimiter ';' -Encoding UTF8)
if ($bankRows.Count -eq 0 -or -not ($bankRows[0].PSObject.Properties.Name -contains 'balance')) {
    throw 'Ce fichier ne ressemble pas au bank.csv demandé. Ne choisissez pas bank-additional.csv.'
}
$bankSmall = @($bankRows | Select-Object -First 1000)
$bankOut = Join-Path $recetteDir 'bank-manual.csv'
if (Test-Path -LiteralPath $bankOut) { throw 'bank-manual.csv existe déjà ; ne pas écraser une recette annotée.' }
$bankSmall | Export-Csv -LiteralPath $bankOut -NoTypeInformation -Encoding UTF8 -Delimiter ','
$bankSmall | Group-Object y | Select-Object Name,Count
Write-Output $bankOut
```

Les guillemets du CSV sont gérés par PowerShell. Ils ne sont pas à enlever à la main. `duration` n'est pas retenue dans les features : avant l'appel, sa durée finale n'est pas connue. Gardez le CSV original, même si le sous-ensemble semble suffisant.

### C — XLSX immobilier vers CSV sans Excel ni installation

Le fichier officiel contient huit colonnes, dans cet ordre : numéro, date de transaction, âge, distance au MRT, commerces, latitude, longitude, prix par unité de surface. Le script lit seulement la feuille numérique du fichier XLSX connu ; **ce n'est pas un importeur XLSX général de DataLab**. Il refuse une structure inattendue au lieu de deviner des valeurs.

| Colonne du fichier UCI | Nouveau nom dans `housing-manual.csv` |
| --- | --- |
| `No` | `row_id` — exclure des entrées |
| `X1 transaction date` | `transaction_date` — laisser de côté au premier essai |
| `X2 house age` | `house_age` |
| `X3 distance to the nearest MRT station` | `distance_mrt` |
| `X4 number of convenience stores` | `stores` |
| `X5 latitude` | `latitude` |
| `X6 longitude` | `longitude` |
| `Y house price of unit area` | `price` — cible, unité source `10 000 TWD/ping` |

```powershell
$housingXlsx = (Read-Host 'Chemin complet de Real estate valuation data set.xlsx extrait').Trim('"')
if (-not (Test-Path -LiteralPath $housingXlsx -PathType Leaf)) { throw 'XLSX introuvable.' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$housingZip = [System.IO.Compression.ZipFile]::OpenRead($housingXlsx)
try {
    $sheet = $housingZip.GetEntry('xl/worksheets/sheet1.xml')
    if ($null -eq $sheet) { throw 'Feuille attendue absente. Vérifiez le fichier UCI officiel.' }
    $sheetReader = [System.IO.StreamReader]::new($sheet.Open())
    try { [xml]$sheetXml = $sheetReader.ReadToEnd() }
    finally { $sheetReader.Dispose() }
} finally { $housingZip.Dispose() }
$columns = @('row_id','transaction_date','house_age','distance_mrt','stores','latitude','longitude','price')
$housingRows = @(
    foreach ($row in $sheetXml.SelectNodes("//*[local-name()='sheetData']/*[local-name()='row']")) {
        if ([int]$row.r -le 1) { continue }
        $cells = @{}
        foreach ($cell in $row.SelectNodes("./*[local-name()='c']")) {
            $letter = [string]$cell.r -replace '[0-9]',''
            if ($letter -notmatch '^[A-H]$') { continue }
            $v = $cell.SelectSingleNode("./*[local-name()='v']")
            if ($null -ne $v) {
                if ($cell.t -in @('s','str','inlineStr')) { throw 'Cellule non numérique inattendue après en-tête.' }
                $cells[$letter] = $v.InnerText
            }
        }
        if (-not $cells.ContainsKey('A')) { continue }
        $item = [ordered]@{}
        for ($i = 0; $i -lt 8; $i++) {
            $letter = [string][char](65 + $i)
            if (-not $cells.ContainsKey($letter)) { throw "Cellule manquante : $letter, ligne $($row.r)." }
            $item[$columns[$i]] = $cells[$letter]
        }
        [pscustomobject]$item
    }
)
if ($housingRows.Count -ne 414) { throw "414 observations attendues ; obtenu $($housingRows.Count). Vérifiez le fichier avant import." }
$housingOut = Join-Path $recetteDir 'housing-manual.csv'
if (Test-Path -LiteralPath $housingOut) { throw 'housing-manual.csv existe déjà ; utilisez un nouveau dossier pour recommencer.' }
$housingRows | Export-Csv -LiteralPath $housingOut -NoTypeInformation -Encoding UTF8 -Delimiter ','
Write-Output "414 lignes converties : $housingOut"
```

Si vous utilisez déjà Excel à la place : ouvrez le XLSX, gardez les données numériques, renommez les huit en-têtes selon le tableau, enregistrez une **copie** CSV UTF-8, puis contrôlez le séparateur et le point/virgule décimal dans DataLab. Le script ci-dessus évite les changements automatiques de dates/décimales de certains tableurs.

### D — SMS sans en-tête vers `label,text`

Le script découpe à la **première tabulation**, conserve le message, crée un CSV échappé et garde les premiers messages suffisamment longs. Il enlève les doublons de texte identiques après minuscules/espaces et écarte les groupes ainsi détectés avec labels contradictoires. **Cette petite sélection est transformée pour la recette et n'est pas le corpus intégral ni un benchmark publié.** L'analyse de normalisation propre à DataLab reste à examiner.

```powershell
$smsFile = (Read-Host 'Chemin complet du fichier SMSSpamCollection extrait').Trim('"')
if (-not (Test-Path -LiteralPath $smsFile -PathType Leaf)) { throw 'Fichier SMS introuvable.' }
$smsSourceOrder = 0
$smsCandidates = @(
    foreach ($line in [System.IO.File]::ReadLines($smsFile,[System.Text.Encoding]::UTF8)) {
        $smsSourceOrder++
        $separatorAt = $line.IndexOf("`t")
        if ($separatorAt -lt 1) { continue }
        $label = $line.Substring(0,$separatorAt).Trim()
        $message = $line.Substring($separatorAt + 1)
        if ($label -notin @('ham','spam') -or $message.Length -lt 40 -or $message.Length -gt 10000) { continue }
        $key = ($message.Normalize().ToLowerInvariant() -replace '\s+',' ').Trim()
        [pscustomobject]@{ label=$label; text=$message; key=$key; order=$smsSourceOrder }
    }
)
$smsSmall = @(
    $smsCandidates | Group-Object key | ForEach-Object {
        $labels = @($_.Group.label | Sort-Object -Unique)
        if ($labels.Count -eq 1) { $_.Group | Select-Object -First 1 }
    } | Sort-Object order | Select-Object -First 1000 | Select-Object label,text
)
if (@($smsSmall | Group-Object label).Count -ne 2) { throw 'Les deux classes ne sont pas présentes : vérifiez le fichier original.' }
$smsOut = Join-Path $recetteDir 'sms-manual.csv'
if (Test-Path -LiteralPath $smsOut) { throw 'sms-manual.csv existe déjà ; ne pas écraser une copie annotée.' }
$smsSmall | Export-Csv -LiteralPath $smsOut -NoTypeInformation -Encoding UTF8 -Delimiter ','
$smsSmall | Group-Object label | Select-Object Name,Count
Write-Output "Documents conservés : $($smsSmall.Count)"
Write-Output $smsOut
```

Pour une deuxième séance, gardez ce CSV exact : refaire une autre sélection ou changer les labels invalide la comparaison avec le modèle précédent. Si les partitions manquent d'exemples indépendants, augmentez le sous-ensemble après examen ou laissez le cas bloqué ; ne promettez pas une performance sur tout SMS réel.

### E — Exemples de lots et erreurs, sans tableur

Ce bloc crée seulement de **nouveaux fichiers de test** dans `csv-lots`. Les nombres/messages ci-dessous sont des entrées de démonstration pour la prédiction et la validation, pas des jeux de données réels d'entraînement ni des résultats mesurés. L'original réel pour chaque moteur reste celui de la section 3.

```powershell
$lotsDir = Join-Path $recetteDir 'csv-lots'
if (Test-Path -LiteralPath $lotsDir) { throw 'csv-lots existe déjà : utilisez les fichiers existants ou un nouveau dossier de recette.' }
New-Item -ItemType Directory -Path $lotsDir | Out-Null

@'
age,balance,job,marital,education,housing,loan
40,1500,technician,married,secondary,yes,no
30,2500,management,single,tertiary,no,no
'@ | Set-Content -LiteralPath (Join-Path $lotsDir 'bank-predict.csv') -Encoding UTF8

@'
house_age,distance_mrt,stores,latitude,longitude
20,500,5,24.97,121.54
10,1000,3,24.98,121.53
'@ | Set-Content -LiteralPath (Join-Path $lotsDir 'housing-predict.csv') -Encoding UTF8

@'
text
"Hi, are we still meeting for lunch tomorrow?"
"Congratulations! You won a cash prize. Call now to claim your reward."
'@ | Set-Content -LiteralPath (Join-Path $lotsDir 'sms-predict.csv') -Encoding UTF8

@'
Fresh,Milk,Grocery,Frozen,Detergents_Paper,Delicassen
12000,5000,7000,2000,1500,1000
5000,12000,18000,1500,6000,800
'@ | Set-Content -LiteralPath (Join-Path $lotsDir 'wholesale-predict.csv') -Encoding UTF8

@'
house_age,distance_mrt,stores,latitude,longitude
20,500,5,24.97,121.54
abc,500,5,24.97,121.54
10,1000,3,24.98,121.53
'@ | Set-Content -LiteralPath (Join-Path $lotsDir 'housing-erreur-ligne.csv') -Encoding UTF8

@'
x,label
1,A
1,A
1,B
2,B
'@ | Set-Content -LiteralPath (Join-Path $lotsDir 'doublons.csv') -Encoding UTF8

@'
x,price
1,10
,20
3,
4,40
'@ | Set-Content -LiteralPath (Join-Path $lotsDir 'manquants.csv') -Encoding UTF8

[System.IO.File]::WriteAllBytes((Join-Path $lotsDir 'vide.csv'),[byte[]]@())
'x,label' | Set-Content -LiteralPath (Join-Path $lotsDir 'entete-seule.csv') -Encoding UTF8
'Ceci est un texte, pas un CSV.' | Set-Content -LiteralPath (Join-Path $lotsDir 'pas-un-csv.txt') -Encoding UTF8
'Ceci ne contient aucune image.' | Set-Content -LiteralPath (Join-Path $lotsDir 'fausse-image.png') -Encoding UTF8
'Ceci ne contient pas de ZIP.' | Set-Content -LiteralPath (Join-Path $lotsDir 'modele-corrompu.zip') -Encoding UTF8

$centUneLignes = @('house_age,distance_mrt,stores,latitude,longitude') +
    @(1..101 | ForEach-Object { '20,500,5,24.97,121.54' })
$centUneLignes | Set-Content -LiteralPath (Join-Path $lotsDir 'lot-101.csv') -Encoding UTF8
$tropDeLignes = @('x,label') + @(1..10001 | ForEach-Object { "$_,A" })
$tropDeLignes | Set-Content -LiteralPath (Join-Path $lotsDir 'trop-de-lignes.csv') -Encoding UTF8
Write-Output $lotsDir
```

Attendus : `housing-erreur-ligne.csv` donne **deux succès et une erreur** avec le modèle immobilier configuré ci-dessus, dans cet ordre. `lot-101.csv` est rejeté avant traitement. Un CSV source à une seule classe peut aussi être refusé pour la classe unique ; pour ERR-11, la limite de lignes peut être le premier refus. Ne supposez pas qu'un message de validation précis doit être le seul possible quand plusieurs règles sont violées.

Pour entrer les features dans l'exemple autonome tabulaire, utilisez par exemple :

```json
{"age":40,"balance":1500,"job":"technician","marital":"married","education":"secondary","housing":"yes","loan":"no"}
```

Régression :

```json
{"house_age":20,"distance_mrt":500,"stores":5,"latitude":24.97,"longitude":121.54}
```

Clustering :

```json
{"Fresh":12000,"Milk":5000,"Grocery":7000,"Frozen":2000,"Detergents_Paper":1500,"Delicassen":1000}
```

### F — Servir votre export autonome avec Node existant

1. Extrayez votre propre ZIP de modèle dans un dossier neuf.
2. Ouvrez une **troisième** fenêtre PowerShell. Utilisez `Set-Location -LiteralPath 'CHEMIN_DU_DOSSIER_MODELE_EXTRAIT'` en remplaçant ce chemin ; la racine doit contenir le README et le sous-dossier `example`.
3. Collez ce bloc. Il n'installe rien et sert seulement les fichiers du dossier courant à votre PC, sur le port 5180. Ne le lancez pas à la racine de votre disque ou du dossier utilisateur.

```powershell
@'
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
if (!fs.existsSync(path.join(root,'example','index.html'))) {
  throw Error('Placez-vous dans la racine du modèle exporté contenant example/index.html.');
}
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.json':'application/json','.bin':'application/octet-stream','.md':'text/plain; charset=utf-8'};
http.createServer((req,res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    let name = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    if (name.endsWith('/')) name += 'index.html';
    const file = path.resolve(root,'.' + name);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); res.end('Not found'); return;
    }
    res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
    if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(400); res.end('Bad request'); }
}).listen(5180,'127.0.0.1',() => console.log('Ouvrez http://127.0.0.1:5180/example/ ; Ctrl+C pour arrêter.'));
'@ | node
```

4. Ouvrez l'adresse annoncée et faites FUN-07. Laissez le serveur de DataLab sur 5173 dans sa propre fenêtre.
5. À la fin, `Ctrl+C` dans cette troisième fenêtre arrête seulement l'exemple autonome.

## 13. Résultats automatiques, compte rendu et checklist

### Ce qui était déjà vérifié automatiquement

Le fichier [phase-06-verification.json](phase-06-verification.json), enregistré le 18 décembre 2026, rapporte **233 tests existants + 18 tests ciblés = 251 réussis**, huit modes navigateur, TypeScript/ESLint/build réussis et zéro échec natif. C'est un relevé d'exécution antérieur, **pas une nouvelle exécution dans le cadre de cette documentation**, ni la preuve que vos tests manuels ont réussi.

| Domaine | Automatisation enregistrée | Ce qu'il faut encore vérifier vous-même |
| --- | --- | --- |
| Navigation et projets | `--platform` : cinq types, recherche/filtre, renommage/copie/suppression, retour navigateur, clavier/menu mobile | Lisibilité réelle, actions sur vos projets de test, matériel/navigateur habituels |
| Cinq moteurs | Tests natifs + `--tabular`, `--regression`, `--nlp`, `--clustering`, `--persistence`, `--playground` | Jeux réels de ce guide, pertinence des features et des réponses ; pas d'accuracy promise |
| Playground et lots | Formulaires réels, ordre, erreurs par ligne, bornes/annulation, prétraitement/poids inchangés sur les fixtures | Choix de fichiers Windows, vos entrées, messages lisibles et cas limites |
| ZIP, rechargement et exemples autonomes | Même classe/valeur/distances ; différence numérique maximale mesurée **0 sur les fixtures testées** | Refaire la comparaison avec vos exports et entrées exactes ; ne pas généraliser à tout matériel/donnée |
| Evaluation Studio | `--evaluation-studio` : métriques, historique, rapports, provenance, passage au Playground, poids d'images inchangés | Compréhension des résultats, inspection et impression sur votre navigateur |
| Historique et cartes | Consentement, filtrage des sorties, borne, cartes sans données sources dans les tests | Préférences réelles, contenu téléchargé, distinction faits/notes, confidentialité des labels |
| Source backup | Cinq types, nouvelles identités, intégrité, reprise/rechargement et rollback injecté en milieu de transaction | Vrais fichiers, taille, original préservé, vérification du périmètre sources/réglages seulement |
| Webcam | Cycle et nettoyage testés avec un **MediaStream synthétique**, plus contrôles natifs | **Caméra physique, permission réelle, sélection d'appareil, voyant et arrière-plan** |
| Performance | Durées locales sur fixtures ; build avec avertissement de bundle volumineux existant | Temps sur votre PC/téléphone, gros corpus, CPU/GPU/réseau ; pas de seuil de vitesse garanti |

Les résultats automatiques ne doivent pas précocher la colonne manuelle. Les captures d'émulation ne prouvent pas une validation complète sur téléphone réel. Aucun entraînement sur TrashNet/Bank/SMS/Wholesale/immobilier réel n'est déclaré effectué par ce travail documentaire.

Vérification documentaire de cette livraison : 70 cas structurés, 90 lignes de recette en déclinant le cycle commun sur cinq moteurs ; liens internes et exemples JSON contrôlés. Les huit blocs PowerShell ont été analysés syntaxiquement **sans les exécuter**, sans télécharger de données et sans lancer d'opération sur vos projets. Cela ne remplace pas votre exécution manuelle ni une validation des transferts réseau de fichiers binaires.

### Que noter si un test échoue ?

1. ID du test, date, navigateur/version, adresse complète et profil utilisé.
2. Nom **du projet de test**, moteur, algorithme, ID du run/modèle et snapshot si disponibles.
3. Fichier/version importé, réglages, action exacte et message complet.
4. Résultat attendu versus observé ; capture sans données privées inutiles.
5. Après une erreur de sauvegarde, laissez la page ouverte et conservez originaux/ZIP ; ne videz pas le stockage pour « réessayer ».
6. Si le calcul termine trop vite pour tester une annulation ou si vous n'avez pas de caméra, notez `Not tested` avec cette limite. Un vrai bug est notamment une perte de source validée, un succès fictif, une capture cachée persistante ou une sortie numérique invalide annoncée valide.

### Décision avant Phase 7

Le smoke test doit fonctionner ; les cinq parcours et exports doivent être vérifiés ; tout échec bloquant de sauvegarde, import, confidentialité ou navigation doit être documenté avant de poursuivre. La caméra physique et la lisibilité sur appareil réel restent des cases manuelles. La limite « source backup sans historique/modèles » est une limite déclarée, pas une sauvegarde complète à valider artificiellement. Ce document ne déclenche ni mise en production ni Phase 7.

### Checklist finale complète

Toutes les cases manuelles commencent à `Not tested`. Pour CYC-01 à CYC-05, cinq lignes distinctes rendent visible la vérification de chaque moteur. Le fichier [MANUAL-TESTING-CHECKLIST.md](MANUAL-TESTING-CHECKLIST.md) reprend cette grille sans les longues instructions, pour la remplir plus facilement.

#### Niveau 1

| Test ID | Feature | Expected result | Actual result | Passed / Failed / Not tested | Notes |
| --- | --- | --- | --- | --- | --- |
| [SYS-01](#sys-01) | Démarrer depuis PowerShell | interface lisible, pas de page blanche ou d'erreur bloquante. Un chargement initial du moteur d'images est norma… | — | Not tested | — |
| [SYS-02](#sys-02) | Retrouver les projets déjà sauvegardés | données et réglages restaurés. Des poids absents de la mémoire après réouverture sont normaux ; ils se restauren… | — | Not tested | — |
| [SYS-03](#sys-03) | Accueil, barre latérale et retour navigateur | le bon écran apparaît, le focus est visible et aucun projet n'est effacé par la navigation. | — | Not tested | — |
| [SYS-04](#sys-04) | Créer un projet de chaque type | cinq cartes distinctes ; aucun entraînement automatique. Les anciens projets restent présents. | — | Not tested | — |
| [SYS-05](#sys-05) | Recherche, filtre, tri et renommage | filtre et recherche ne suppriment rien ; le projet renommé conserve ses données. | — | Not tested | — |
| [SYS-06](#sys-06) | Dupliquer puis supprimer uniquement une copie jetable | copie indépendante, annulation sans suppression, puis suppression limitée à la copie confirmée. | — | Not tested | — |
| [SYS-07](#sys-07) | Workflow, bibliothèque et réglages | boutons indisponibles expliqués si aucune préparation/aucun modèle ; affichage local du stockage sans promesse d… | — | Not tested | — |

#### Niveau 2

| Test ID | Feature | Expected result | Actual result | Passed / Failed / Not tested | Notes |
| --- | --- | --- | --- | --- | --- |
| [IMG-01](#img-01) | Télécharger et isoler les images | 120 fichiers à importer dans trois classes ; réserve séparée ; originaux conservés. La réserve aide à essayer de… | — | Not tested | — |
| [IMG-02](#img-02) | Importer, voir les images et vérifier les classes | images lisibles et correctement étiquetées ; environ 120 importées si tous les fichiers sont acceptés. Des rejet… | — | Not tested | — |
| [IMG-03](#img-03) | Créer les partitions et préparer | partitions sans chevauchement de groupes, features MobileNet finies, préparation prête. Les ratios sont des obje… | — | Not tested | — |
| [IMG-04](#img-04) | Entraîner et comparer deux expériences | un nouvel ID par apprentissage, métriques réelles, sélection de checkpoint sur la validation. Les résultats peuv… | — | Not tested | — |
| [IMG-05](#img-05) | Évaluer les images | nombres compatibles avec les images évaluées et absence d'exemples inventés. La diagonale correspond aux bonnes … | — | Not tested | — |
| [IMG-06](#img-06) | Prédire une image puis un petit lot | scores réels, classe ou incertitude explicite, latence ; lot avec nombre de succès/échecs. Le CSV de résultats n… | — | Not tested | — |
| [IMG-07](#img-07) | Terminer le cycle sauvegarde et réouverture | modèle sauvegardé, Model Card, ZIP exporté/importé, prédiction cohérente et projet retrouvé après actualisation.… | — | Not tested | — |
| [TAB-01](#tab-01) | Obtenir le bon CSV bancaire | fichier UTF-8 prêt à importer ; cible nommée y, valeurs yes et no. | — | Not tested | — |
| [TAB-02](#tab-02) | Importer et explorer | chaque colonne est séparée et les lignes correspondent au fichier. Des classes déséquilibrées sont plausibles ; … | — | Not tested | — |
| [TAB-03](#tab-03) | Choisir cible, entrées et préparation | préparation figée, y séparé des entrées, pas de test utilisé pour calculer les transformations. Les effectifs su… | — | Not tested | — |
| [TAB-04](#tab-04) | Entraîner et comparer | IDs distincts, mesures réelles de validation, comparaison autorisée sur le même snapshot. L'arbre n'affiche pas … | — | Not tested | — |
| [TAB-05](#tab-05) | Évaluer le oui/non | métriques cohérentes avec les effectifs ; détails liés au bon snapshot. Aucun score minimal n'est garanti. Une b… | — | Not tested | — |
| [TAB-06](#tab-06) | Prédiction structurée et CSV de lot | yes ou no et scores, sans promesse de quelle classe sera choisie. Les deux lignes valides du lot sont traitées ;… | — | Not tested | — |
| [TAB-07](#tab-07) | Sauvegarde complète du parcours bancaire | même classe et scores cohérents sans entraînement supplémentaire ; projet et modèle sauvegardés séparément. | — | Not tested | — |
| [REG-01](#reg-01) | Préparer un CSV immobilier compatible | CSV UTF-8 à virgules, nombres avec point, original XLSX conservé. | — | Not tested | — |
| [REG-02](#reg-02) | Importer et explorer les prix | valeurs numériques lisibles, aucune unité monétaire convertie automatiquement. Une alerte d'outlier signifie « à… | — | Not tested | — |
| [REG-03](#reg-03) | Choisir le prix et préparer | target et transformations figées à partir du train ; validation/test séparés. La cible n'est pas transformée en … | — | Not tested | — |
| [REG-04](#reg-04) | Entraîner Linear puis Ridge | MAE/RMSE de validation et coefficient R² réels. Linear/Ridge sont des ajustements directs : pas d'epochs ni de l… | — | Not tested | — |
| [REG-05](#reg-05) | Évaluer et comprendre les résidus | métriques finies ou indication claire d'une valeur non définie ; aucune accuracy de classification ni matrice de… | — | Not tested | — |
| [REG-06](#reg-06) | Estimer un nouveau prix et un lot | un nombre fini, pas une catégorie ni un pourcentage de certitude. Une valeur de l'ordre des prix présents dans l… | — | Not tested | — |
| [REG-07](#reg-07) | Sauvegarder et retrouver la régression | valeur cohérente sans réentraîner et historique original retrouvé. | — | Not tested | — |
| [TXT-01](#txt-01) | Convertir les SMS réels en CSV | CSV UTF-8 correctement échappé, même si le texte contient des virgules ou guillemets. Les labels ham (message or… | — | Not tested | — |
| [TXT-02](#txt-02) | Importer et inspecter les documents | le texte seul sert d'entrée ; label n'est pas inclus dans les mots d'apprentissage. Une distribution déséquilibr… | — | Not tested | — |
| [TXT-03](#txt-03) | Nettoyer et préparer le vocabulaire | dictionnaire/IDF appris sur le train, sans ajout des mots du test. Un mot inconnu en prédiction n'agrandira pas … | — | Not tested | — |
| [TXT-04](#txt-04) | Entraîner les deux algorithmes de texte | runs séparés sur le même vocabulaire/partitions. Naive Bayes ne doit pas inventer de courbe d'epochs ; la logist… | — | Not tested | — |
| [TXT-05](#txt-05) | Évaluer les SMS | résultats réels et traces de vocabulaire/coverage disponibles ; aucune génération de message ou justification de… | — | Not tested | — |
| [TXT-06](#txt-06) | Classer de nouveaux textes et un lot | deux sorties valides dans le lot, aucune colonne label requise ; avertissement de couverture pour un texte incon… | — | Not tested | — |
| [TXT-07](#txt-07) | Sauvegarder le modèle de texte | classes et scores cohérents ; aucun nouveau vocabulaire appris pendant la restauration ou la prédiction. | — | Not tested | — |
| [CLU-01](#clu-01) | Télécharger les clients | jeu directement compatible, sans conversion ni ajout de cible. | — | Not tested | — |
| [CLU-02](#clu-02) | Importer et observer les dépenses | montants numériques lisibles ; pas de colonne de réponse inventée. Une queue de distribution très longue est pos… | — | Not tested | — |
| [CLU-03](#clu-03) | Choisir les six dépenses et préparer | tous les clients admissibles servent à l'ajustement exploratoire, et zéro ligne à une partition de validation sé… | — | Not tested | — |
| [CLU-04](#clu-04) | Ajuster K-Means et comparer K | ajustement réel, pas d'accuracy/F1. L'inertie baisse souvent quand K augmente ; cela ne suffit pas pour choisir … | — | Not tested | — |
| [CLU-05](#clu-05) | Analyser groupes et profils | groupes interprétables à examiner, distance/silhouette réelles ou valeur non définie expliquée. Aucun tableau « … | — | Not tested | — |
| [CLU-06](#clu-06) | Affecter un nouveau client et un lot | un ID de groupe et des distances finies. Aucune garantie sur le numéro du groupe ; aucune probabilité de classe.… | — | Not tested | — |
| [CLU-07](#clu-07) | Sauvegarder les centres et retrouver le projet | centres et transformation conservés par le modèle, affectation cohérente sans réajustement. | — | Not tested | — |
| [CYC-01-IMG](#cyc-01) | Vérifier la sauvegarde durable du modèle / Images | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-01-TAB](#cyc-01) | Vérifier la sauvegarde durable du modèle / Bank | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-01-REG](#cyc-01) | Vérifier la sauvegarde durable du modèle / Immobilier | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-01-TXT](#cyc-01) | Vérifier la sauvegarde durable du modèle / SMS | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-01-CLU](#cyc-01) | Vérifier la sauvegarde durable du modèle / Wholesale | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-02-IMG](#cyc-02) | Générer une Model Card / Images | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-02-TAB](#cyc-02) | Générer une Model Card / Bank | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-02-REG](#cyc-02) | Générer une Model Card / Immobilier | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-02-TXT](#cyc-02) | Générer une Model Card / SMS | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-02-CLU](#cyc-02) | Générer une Model Card / Wholesale | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-03-IMG](#cyc-03) | Exporter, prévisualiser, importer et comparer / Images | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-03-TAB](#cyc-03) | Exporter, prévisualiser, importer et comparer / Bank | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-03-REG](#cyc-03) | Exporter, prévisualiser, importer et comparer / Immobilier | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-03-TXT](#cyc-03) | Exporter, prévisualiser, importer et comparer / SMS | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-03-CLU](#cyc-03) | Exporter, prévisualiser, importer et comparer / Wholesale | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-04-IMG](#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / Images | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-04-TAB](#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / Bank | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-04-REG](#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / Immobilier | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-04-TXT](#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / SMS | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-04-CLU](#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / Wholesale | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-05-IMG](#cyc-05) | Gestion de la copie et retour entre écrans / Images | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [CYC-05-TAB](#cyc-05) | Gestion de la copie et retour entre écrans / Bank | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [CYC-05-REG](#cyc-05) | Gestion de la copie et retour entre écrans / Immobilier | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [CYC-05-TXT](#cyc-05) | Gestion de la copie et retour entre écrans / SMS | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [CYC-05-CLU](#cyc-05) | Gestion de la copie et retour entre écrans / Wholesale | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [FUN-01](#fun-01) | Quick Compare supervisé et alternatives | trois ou deux expériences au plus selon le moteur, aucune suppression automatique d'un ancien modèle. Images : p… | — | Not tested | — |
| [FUN-03](#fun-03) | Historique de prédiction et confidentialité | opt-in clair, historique borné, sorties uniquement ; caméra jamais persistée. Les labels/scores eux-mêmes peuven… | — | Not tested | — |
| [FUN-04](#fun-04) | Télécharger les rapports d'évaluation | mesures égales aux mesures enregistrées, pas de lignes/textes/images/vocabulaire par défaut. Une valeur non défi… | — | Not tested | — |
| [FUN-05](#fun-05) | Source backup et restauration indépendante | restauration atomique indépendante, sources et réglages conservés, contenu non pris en charge annoncé. Un projet… | — | Not tested | — |
| [FUN-06](#fun-06) | Benchmark sans inventer une performance cible | mesures issues de votre machine, pas une constante fabriquée ni une garantie de rapidité. Une médiane inférieure… | — | Not tested | — |
| [FUN-07](#fun-07) | Exemple d'intégration autonome du ZIP | inférence autonome cohérente sans réentraîner. L'exemple d'images a besoin du backbone MobileNet et peut télécha… | — | Not tested | — |
| [FUN-08](#fun-08) | Exclusions, correction de labels et remplacement protégé | exclusions réversibles ; changements explicites créant une nouvelle version et invalidant la préparation. Les an… | — | Not tested | — |
| [FUN-10](#fun-10) | Confidentialité du CSV de prédictions | export privé par défaut, deux consentements distincts pour retenir puis inclure des entrées structurées, aucune … | — | Not tested | — |

#### Niveau 3

| Test ID | Feature | Expected result | Actual result | Passed / Failed / Not tested | Notes |
| --- | --- | --- | --- | --- | --- |
| [SYS-08](#sys-08) | Lisibilité, petit écran et clavier | textes lisibles, champs accessibles et focus visible, menu ouvrable/fermable. Les calculs sur téléphone peuvent … | — | Not tested | — |
| [FUN-02](#fun-02) | Webcam physique, autorisation et arrêt | demande explicite de permission, frames traitées séquentiellement, aucune capture cachée après arrêt/navigation.… | — | Not tested | — |
| [FUN-09](#fun-09) | Annuler préparation, apprentissage et lot | arrêt sûr, sources conservées, anciens poids utilisables, aucune prétendue réussite de travail non terminé. Les … | — | Not tested | — |
| [ERR-01](#err-01) | Fichier non pris en charge et fichier vide | refus explicite ou erreur de décodage ; aucun faux succès, aucune perte de la source déjà sauvegardée. Un mélang… | — | Not tested | — |
| [ERR-02](#err-02) | Doublons et labels contradictoires | doublons examinables/groupés ou explicitement exclus selon le réglage ; conflits bloquants expliqués. Des copies… | — | Not tested | — |
| [ERR-03](#err-03) | Valeur d'entrée manquante et cible manquante | imputation de feature et exclusion explicite de cible traitées différemment ; pas de prix réel inventé pour entr… | — | Not tested | — |
| [ERR-04](#err-04) | Cible ou réglage incorrect | configuration invalide signalée ; pas de run terminé fictif. Les contrôles HTML peuvent aussi empêcher une saisi… | — | Not tested | — |
| [ERR-05](#err-05) | Trop peu d'images ou de groupes indépendants | refus clair si moins de 30 images uniques valides par classe ou indépendance insuffisante. Copier 30 fois une ph… | — | Not tested | — |
| [ERR-06](#err-06) | Entrée de prédiction incorrecte ou inconnue | contrôle par champ/ligne, modèle conservé, reprise possible après correction. Un avertissement hors plage n'impo… | — | Not tested | — |
| [ERR-07](#err-07) | Archive corrompue, mauvaise tâche et mauvais type de ZIP | intégrité/compatibilité contrôlées ; aucun script importé exécuté, aucune copie corrompue présentée comme modèle… | — | Not tested | — |
| [ERR-08](#err-08) | Annulation d'import ou de remplacement | annulation avant commit conservant l'ancien état, ou commit atomique complet déjà engagé explicitement expliqué.… | — | Not tested | — |
| [ERR-09](#err-09) | Refuser l'autorisation caméra | refus géré, pas de boucle de demandes automatiques ni de capture après navigation. L'app ne contourne pas une pe… | — | Not tested | — |
| [ERR-10](#err-10) | Préparation devenue ancienne | invalidation de la préparation actuelle après changement de source/réglages, anciens résultats conservant leur p… | — | Not tested | — |
| [ERR-11](#err-11) | Limites de lots et de fichiers | rejet borné, aucune éviction des anciens projets ou modèles. Les seuils de source, batch et source backup sont d… | — | Not tested | — |
| [ERR-12](#err-12) | Trois modèles chargés et récupération après refus | limite partagée de trois respectée et récupération après déchargement. Une copie liée à un projet peut aussi ref… | — | Not tested | — |
