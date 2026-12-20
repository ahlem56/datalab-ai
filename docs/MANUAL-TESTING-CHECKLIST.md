# DataLab AI — Checklist de recette manuelle

À remplir par vous. Version : 18 décembre 2026. Instructions détaillées : [guide complet en français](COMPLETE-MANUAL-TESTING-GUIDE-FR.md). **Aucun test manuel n'est prévalidé.**

- Date : __________ ; testeur : __________
- Navigateur/version : __________ ; profil : __________
- URL exacte (hôte et port) : __________
- Machine / caméra / largeur d'écran : __________
- Dossier de fichiers et exports : __________

Utilisez uniquement les projets `MANUEL -` / `JETABLE -`. Ne videz aucun stockage du navigateur et ne supprimez aucun ancien projet. Attendez `Saved locally` et vérifiez aussi la sauvegarde des modèles. Un source backup conserve **sources/réglages seulement**, pas préparation, modèles ou historique : gardez les ZIP de modèles et les originaux séparément.

Dans la colonne de statut, remplacez `Not tested` par `Passed` ou `Failed` seulement après votre essai. En cas de blocage matériel, gardez `Not tested` et notez pourquoi. Les IDs CYC portent un suffixe par moteur : suivez le cas CYC commun une fois pour chaque ligne.

## Résultats automatisés déjà enregistrés

Le [relevé Phase 6](phase-06-verification.json) rapporte **251 tests natifs et huit modes navigateur réussis**, ainsi que TypeScript, ESLint et build. Il n'a pas été réexécuté pour écrire cette documentation. Navigation, cinq moteurs, lots, annulation, historique, cartes, ZIP, reload et source restore ont une couverture automatique générale. Sur les fixtures testées, la différence numérique observée après reload/import/exemple autonome était 0.

**Les cinq jeux réels de ce guide, votre caméra physique et votre appréciation de l'interface restent à tester manuellement.** Le flux webcam automatisé était synthétique ; une émulation mobile ne remplace pas un téléphone réel. Ces résultats automatiques ne remplissent aucune ligne manuelle ci-dessous.

## Comment remplir

Pour chacune des **90 lignes**, ouvrez le lien Test ID, suivez les étapes numérotées, écrivez votre résultat réel et gardez une capture/message d'erreur si nécessaire. Dans Notes, indiquez fichier, algorithme/run, réglages et limitation. Pour CYC-03, notez aussi les deux sorties comparées ; ne comparez pas deux modèles entraînés indépendamment. Le guide contient 70 cas, dont les cinq cas CYC sont répétés pour chacun des cinq moteurs.

#### Niveau 1

| Test ID | Feature | Expected result | Actual result | Passed / Failed / Not tested | Notes |
| --- | --- | --- | --- | --- | --- |
| [SYS-01](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#sys-01) | Démarrer depuis PowerShell | interface lisible, pas de page blanche ou d'erreur bloquante. Un chargement initial du moteur d'images est norma… | — | Not tested | — |
| [SYS-02](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#sys-02) | Retrouver les projets déjà sauvegardés | données et réglages restaurés. Des poids absents de la mémoire après réouverture sont normaux ; ils se restauren… | — | Not tested | — |
| [SYS-03](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#sys-03) | Accueil, barre latérale et retour navigateur | le bon écran apparaît, le focus est visible et aucun projet n'est effacé par la navigation. | — | Not tested | — |
| [SYS-04](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#sys-04) | Créer un projet de chaque type | cinq cartes distinctes ; aucun entraînement automatique. Les anciens projets restent présents. | — | Not tested | — |
| [SYS-05](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#sys-05) | Recherche, filtre, tri et renommage | filtre et recherche ne suppriment rien ; le projet renommé conserve ses données. | — | Not tested | — |
| [SYS-06](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#sys-06) | Dupliquer puis supprimer uniquement une copie jetable | copie indépendante, annulation sans suppression, puis suppression limitée à la copie confirmée. | — | Not tested | — |
| [SYS-07](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#sys-07) | Workflow, bibliothèque et réglages | boutons indisponibles expliqués si aucune préparation/aucun modèle ; affichage local du stockage sans promesse d… | — | Not tested | — |

#### Niveau 2

| Test ID | Feature | Expected result | Actual result | Passed / Failed / Not tested | Notes |
| --- | --- | --- | --- | --- | --- |
| [IMG-01](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#img-01) | Télécharger et isoler les images | 120 fichiers à importer dans trois classes ; réserve séparée ; originaux conservés. La réserve aide à essayer de… | — | Not tested | — |
| [IMG-02](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#img-02) | Importer, voir les images et vérifier les classes | images lisibles et correctement étiquetées ; environ 120 importées si tous les fichiers sont acceptés. Des rejet… | — | Not tested | — |
| [IMG-03](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#img-03) | Créer les partitions et préparer | partitions sans chevauchement de groupes, features MobileNet finies, préparation prête. Les ratios sont des obje… | — | Not tested | — |
| [IMG-04](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#img-04) | Entraîner et comparer deux expériences | un nouvel ID par apprentissage, métriques réelles, sélection de checkpoint sur la validation. Les résultats peuv… | — | Not tested | — |
| [IMG-05](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#img-05) | Évaluer les images | nombres compatibles avec les images évaluées et absence d'exemples inventés. La diagonale correspond aux bonnes … | — | Not tested | — |
| [IMG-06](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#img-06) | Prédire une image puis un petit lot | scores réels, classe ou incertitude explicite, latence ; lot avec nombre de succès/échecs. Le CSV de résultats n… | — | Not tested | — |
| [IMG-07](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#img-07) | Terminer le cycle sauvegarde et réouverture | modèle sauvegardé, Model Card, ZIP exporté/importé, prédiction cohérente et projet retrouvé après actualisation.… | — | Not tested | — |
| [TAB-01](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#tab-01) | Obtenir le bon CSV bancaire | fichier UTF-8 prêt à importer ; cible nommée y, valeurs yes et no. | — | Not tested | — |
| [TAB-02](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#tab-02) | Importer et explorer | chaque colonne est séparée et les lignes correspondent au fichier. Des classes déséquilibrées sont plausibles ; … | — | Not tested | — |
| [TAB-03](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#tab-03) | Choisir cible, entrées et préparation | préparation figée, y séparé des entrées, pas de test utilisé pour calculer les transformations. Les effectifs su… | — | Not tested | — |
| [TAB-04](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#tab-04) | Entraîner et comparer | IDs distincts, mesures réelles de validation, comparaison autorisée sur le même snapshot. L'arbre n'affiche pas … | — | Not tested | — |
| [TAB-05](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#tab-05) | Évaluer le oui/non | métriques cohérentes avec les effectifs ; détails liés au bon snapshot. Aucun score minimal n'est garanti. Une b… | — | Not tested | — |
| [TAB-06](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#tab-06) | Prédiction structurée et CSV de lot | yes ou no et scores, sans promesse de quelle classe sera choisie. Les deux lignes valides du lot sont traitées ;… | — | Not tested | — |
| [TAB-07](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#tab-07) | Sauvegarde complète du parcours bancaire | même classe et scores cohérents sans entraînement supplémentaire ; projet et modèle sauvegardés séparément. | — | Not tested | — |
| [REG-01](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#reg-01) | Préparer un CSV immobilier compatible | CSV UTF-8 à virgules, nombres avec point, original XLSX conservé. | — | Not tested | — |
| [REG-02](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#reg-02) | Importer et explorer les prix | valeurs numériques lisibles, aucune unité monétaire convertie automatiquement. Une alerte d'outlier signifie « à… | — | Not tested | — |
| [REG-03](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#reg-03) | Choisir le prix et préparer | target et transformations figées à partir du train ; validation/test séparés. La cible n'est pas transformée en … | — | Not tested | — |
| [REG-04](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#reg-04) | Entraîner Linear puis Ridge | MAE/RMSE de validation et coefficient R² réels. Linear/Ridge sont des ajustements directs : pas d'epochs ni de l… | — | Not tested | — |
| [REG-05](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#reg-05) | Évaluer et comprendre les résidus | métriques finies ou indication claire d'une valeur non définie ; aucune accuracy de classification ni matrice de… | — | Not tested | — |
| [REG-06](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#reg-06) | Estimer un nouveau prix et un lot | un nombre fini, pas une catégorie ni un pourcentage de certitude. Une valeur de l'ordre des prix présents dans l… | — | Not tested | — |
| [REG-07](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#reg-07) | Sauvegarder et retrouver la régression | valeur cohérente sans réentraîner et historique original retrouvé. | — | Not tested | — |
| [TXT-01](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#txt-01) | Convertir les SMS réels en CSV | CSV UTF-8 correctement échappé, même si le texte contient des virgules ou guillemets. Les labels ham (message or… | — | Not tested | — |
| [TXT-02](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#txt-02) | Importer et inspecter les documents | le texte seul sert d'entrée ; label n'est pas inclus dans les mots d'apprentissage. Une distribution déséquilibr… | — | Not tested | — |
| [TXT-03](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#txt-03) | Nettoyer et préparer le vocabulaire | dictionnaire/IDF appris sur le train, sans ajout des mots du test. Un mot inconnu en prédiction n'agrandira pas … | — | Not tested | — |
| [TXT-04](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#txt-04) | Entraîner les deux algorithmes de texte | runs séparés sur le même vocabulaire/partitions. Naive Bayes ne doit pas inventer de courbe d'epochs ; la logist… | — | Not tested | — |
| [TXT-05](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#txt-05) | Évaluer les SMS | résultats réels et traces de vocabulaire/coverage disponibles ; aucune génération de message ou justification de… | — | Not tested | — |
| [TXT-06](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#txt-06) | Classer de nouveaux textes et un lot | deux sorties valides dans le lot, aucune colonne label requise ; avertissement de couverture pour un texte incon… | — | Not tested | — |
| [TXT-07](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#txt-07) | Sauvegarder le modèle de texte | classes et scores cohérents ; aucun nouveau vocabulaire appris pendant la restauration ou la prédiction. | — | Not tested | — |
| [CLU-01](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#clu-01) | Télécharger les clients | jeu directement compatible, sans conversion ni ajout de cible. | — | Not tested | — |
| [CLU-02](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#clu-02) | Importer et observer les dépenses | montants numériques lisibles ; pas de colonne de réponse inventée. Une queue de distribution très longue est pos… | — | Not tested | — |
| [CLU-03](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#clu-03) | Choisir les six dépenses et préparer | tous les clients admissibles servent à l'ajustement exploratoire, et zéro ligne à une partition de validation sé… | — | Not tested | — |
| [CLU-04](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#clu-04) | Ajuster K-Means et comparer K | ajustement réel, pas d'accuracy/F1. L'inertie baisse souvent quand K augmente ; cela ne suffit pas pour choisir … | — | Not tested | — |
| [CLU-05](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#clu-05) | Analyser groupes et profils | groupes interprétables à examiner, distance/silhouette réelles ou valeur non définie expliquée. Aucun tableau « … | — | Not tested | — |
| [CLU-06](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#clu-06) | Affecter un nouveau client et un lot | un ID de groupe et des distances finies. Aucune garantie sur le numéro du groupe ; aucune probabilité de classe.… | — | Not tested | — |
| [CLU-07](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#clu-07) | Sauvegarder les centres et retrouver le projet | centres et transformation conservés par le modèle, affectation cohérente sans réajustement. | — | Not tested | — |
| [CYC-01-IMG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-01) | Vérifier la sauvegarde durable du modèle / Images | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-01-TAB](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-01) | Vérifier la sauvegarde durable du modèle / Bank | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-01-REG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-01) | Vérifier la sauvegarde durable du modèle / Immobilier | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-01-TXT](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-01) | Vérifier la sauvegarde durable du modèle / SMS | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-01-CLU](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-01) | Vérifier la sauvegarde durable du modèle / Wholesale | copie durable retrouvée dans la bibliothèque, ou message clair de sauvegarde refusée. Le statut du projet seul n… | — | Not tested | — |
| [CYC-02-IMG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-02) | Générer une Model Card / Images | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-02-TAB](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-02) | Générer une Model Card / Bank | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-02-REG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-02) | Générer une Model Card / Immobilier | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-02-TXT](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-02) | Générer une Model Card / SMS | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-02-CLU](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-02) | Générer une Model Card / Wholesale | cartes lisibles, annotations marquées non vérifiées, métriques absentes non inventées. Pas de textes/images d'or… | — | Not tested | — |
| [CYC-03-IMG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-03) | Exporter, prévisualiser, importer et comparer / Images | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-03-TAB](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-03) | Exporter, prévisualiser, importer et comparer / Bank | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-03-REG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-03) | Exporter, prévisualiser, importer et comparer / Immobilier | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-03-TXT](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-03) | Exporter, prévisualiser, importer et comparer / SMS | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-03-CLU](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-03) | Exporter, prévisualiser, importer et comparer / Wholesale | import validé avant confirmation, prédiction autonome sans apprentissage, paramètres conservés. L'import n'exécu… | — | Not tested | — |
| [CYC-04-IMG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / Images | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-04-TAB](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / Bank | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-04-REG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / Immobilier | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-04-TXT](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / SMS | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-04-CLU](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-04) | Actualiser puis fermer/rouvrir le navigateur / Wholesale | sources et historique conservés, poids rechargeables, prédiction cohérente sans entraînement. Les sélections de … | — | Not tested | — |
| [CYC-05-IMG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-05) | Gestion de la copie et retour entre écrans / Images | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [CYC-05-TAB](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-05) | Gestion de la copie et retour entre écrans / Bank | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [CYC-05-REG](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-05) | Gestion de la copie et retour entre écrans / Immobilier | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [CYC-05-TXT](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-05) | Gestion de la copie et retour entre écrans / SMS | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [CYC-05-CLU](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#cyc-05) | Gestion de la copie et retour entre écrans / Wholesale | renommage de métadonnées, déchargement distinct de suppression, protection des liens et navigation cohérente. Le… | — | Not tested | — |
| [FUN-01](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-01) | Quick Compare supervisé et alternatives | trois ou deux expériences au plus selon le moteur, aucune suppression automatique d'un ancien modèle. Images : p… | — | Not tested | — |
| [FUN-03](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-03) | Historique de prédiction et confidentialité | opt-in clair, historique borné, sorties uniquement ; caméra jamais persistée. Les labels/scores eux-mêmes peuven… | — | Not tested | — |
| [FUN-04](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-04) | Télécharger les rapports d'évaluation | mesures égales aux mesures enregistrées, pas de lignes/textes/images/vocabulaire par défaut. Une valeur non défi… | — | Not tested | — |
| [FUN-05](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-05) | Source backup et restauration indépendante | restauration atomique indépendante, sources et réglages conservés, contenu non pris en charge annoncé. Un projet… | — | Not tested | — |
| [FUN-06](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-06) | Benchmark sans inventer une performance cible | mesures issues de votre machine, pas une constante fabriquée ni une garantie de rapidité. Une médiane inférieure… | — | Not tested | — |
| [FUN-07](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-07) | Exemple d'intégration autonome du ZIP | inférence autonome cohérente sans réentraîner. L'exemple d'images a besoin du backbone MobileNet et peut télécha… | — | Not tested | — |
| [FUN-08](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-08) | Exclusions, correction de labels et remplacement protégé | exclusions réversibles ; changements explicites créant une nouvelle version et invalidant la préparation. Les an… | — | Not tested | — |
| [FUN-10](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-10) | Confidentialité du CSV de prédictions | export privé par défaut, deux consentements distincts pour retenir puis inclure des entrées structurées, aucune … | — | Not tested | — |

#### Niveau 3

| Test ID | Feature | Expected result | Actual result | Passed / Failed / Not tested | Notes |
| --- | --- | --- | --- | --- | --- |
| [SYS-08](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#sys-08) | Lisibilité, petit écran et clavier | textes lisibles, champs accessibles et focus visible, menu ouvrable/fermable. Les calculs sur téléphone peuvent … | — | Not tested | — |
| [FUN-02](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-02) | Webcam physique, autorisation et arrêt | demande explicite de permission, frames traitées séquentiellement, aucune capture cachée après arrêt/navigation.… | — | Not tested | — |
| [FUN-09](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#fun-09) | Annuler préparation, apprentissage et lot | arrêt sûr, sources conservées, anciens poids utilisables, aucune prétendue réussite de travail non terminé. Les … | — | Not tested | — |
| [ERR-01](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-01) | Fichier non pris en charge et fichier vide | refus explicite ou erreur de décodage ; aucun faux succès, aucune perte de la source déjà sauvegardée. Un mélang… | — | Not tested | — |
| [ERR-02](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-02) | Doublons et labels contradictoires | doublons examinables/groupés ou explicitement exclus selon le réglage ; conflits bloquants expliqués. Des copies… | — | Not tested | — |
| [ERR-03](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-03) | Valeur d'entrée manquante et cible manquante | imputation de feature et exclusion explicite de cible traitées différemment ; pas de prix réel inventé pour entr… | — | Not tested | — |
| [ERR-04](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-04) | Cible ou réglage incorrect | configuration invalide signalée ; pas de run terminé fictif. Les contrôles HTML peuvent aussi empêcher une saisi… | — | Not tested | — |
| [ERR-05](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-05) | Trop peu d'images ou de groupes indépendants | refus clair si moins de 30 images uniques valides par classe ou indépendance insuffisante. Copier 30 fois une ph… | — | Not tested | — |
| [ERR-06](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-06) | Entrée de prédiction incorrecte ou inconnue | contrôle par champ/ligne, modèle conservé, reprise possible après correction. Un avertissement hors plage n'impo… | — | Not tested | — |
| [ERR-07](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-07) | Archive corrompue, mauvaise tâche et mauvais type de ZIP | intégrité/compatibilité contrôlées ; aucun script importé exécuté, aucune copie corrompue présentée comme modèle… | — | Not tested | — |
| [ERR-08](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-08) | Annulation d'import ou de remplacement | annulation avant commit conservant l'ancien état, ou commit atomique complet déjà engagé explicitement expliqué.… | — | Not tested | — |
| [ERR-09](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-09) | Refuser l'autorisation caméra | refus géré, pas de boucle de demandes automatiques ni de capture après navigation. L'app ne contourne pas une pe… | — | Not tested | — |
| [ERR-10](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-10) | Préparation devenue ancienne | invalidation de la préparation actuelle après changement de source/réglages, anciens résultats conservant leur p… | — | Not tested | — |
| [ERR-11](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-11) | Limites de lots et de fichiers | rejet borné, aucune éviction des anciens projets ou modèles. Les seuils de source, batch et source backup sont d… | — | Not tested | — |
| [ERR-12](COMPLETE-MANUAL-TESTING-GUIDE-FR.md#err-12) | Trois modèles chargés et récupération après refus | limite partagée de trois respectée et récupération après déchargement. Une copie liée à un projet peut aussi ref… | — | Not tested | — |

## Bilan avant Phase 7

- Passed : ____ ; Failed : ____ ; Not tested : ____
- IDs bloquants et raisons : ____________________
- Sauvegardes sources + modèles + originaux vérifiées : ____________________
- Caméra physique et appareil réel vérifiés : ____________________
- Décision humaine / problèmes à corriger : ____________________

Une limite annoncée — absence de backup complet d'historique/modèles, de Quick Compare images ou d'accuracy en clustering — n'est pas une réussite fictive à cocher ni un bug en soi. **La Phase 7 ne démarre pas avec ce document.**
