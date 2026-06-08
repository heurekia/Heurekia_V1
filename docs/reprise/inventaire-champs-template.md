# Inventaire des champs — Template de discovery

> **Objectif** : recenser, source par source, l'intégralité des champs présents dans le système d'instruction actuel du service urbanisme, et décider pour chacun s'il devient un champ de premier rang dans HEUREKA, s'il est conservé en données héritées, ou s'il part en quarantaine pour arbitrage.
>
> **À remplir par** : un agent du service urbanisme (référent métier) + un référent HEUREKA, en binôme, sur un échantillon réel de 50 à 100 dossiers.
>
> **Sortie attendue** : un tableau rempli par source (GED Operis, Cart@DS, GNAU, registre Excel, archive papier scannée, partage SMB, etc.), validé et signé par le service.

---

## 1. Identification de la source

| Champ | Réponse |
|---|---|
| Service urbanisme | _(commune ou EPCI)_ |
| Nom de la source | _(ex. « Operis Next 2018-2024 »)_ |
| Type | GED éditeur / GED interne / registre Excel / scans papier / partage de fichiers / autre |
| Période couverte | _(ex. 2008 → aujourd'hui)_ |
| Volume estimé | _(nb de dossiers, nb de pièces, taille)_ |
| Mode d'export disponible | API / export XML / export CSV / dump SQL / copie de fichiers / aucun |
| Référent côté service | _(nom, fonction)_ |
| Référent côté HEUREKA | _(nom)_ |
| Date de l'inventaire | |

---

## 2. Inventaire des champs

Une ligne **par champ source**. Si un champ apparaît sous plusieurs libellés selon les écrans, le déclarer une seule fois et lister les libellés observés en remarque.

| # | Nom du champ (libellé source) | Localisation (table/écran/colonne) | Type apparent | Exemple de valeur | Taux de remplissage estimé | Usage métier quotidien ? (O/N + commentaire) | Recherché / filtré ? (O/N) | Obligation légale ? (O/N + référence) | Décision de mapping | Champ cible HEUREKA | Remarques |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | _ex. Numéro de dossier_ | _table DOSSIER, col NUM_DOSS_ | _texte 13c_ | _PC037 010 24 K0042_ | _100 %_ | _O — clef d'accès_ | _O_ | _O — art. R.* CdU_ | **Promu** | `dossiers.numero` | |
| 2 | | | | | | | | | | | |
| 3 | | | | | | | | | | | |

### Légende — colonne « Décision de mapping »

| Code | Sens | Implication |
|---|---|---|
| **Promu** | Champ de premier rang dans HEUREKA | Colonne typée dans la table cible, indexé si filtré |
| **Hérité** | Conservé dans `dossiers.metadata` (jsonb) sous une clef stable | Affiché en lecture en UI « données héritées », requêtable, promouvable plus tard sans réimport |
| **Quarantaine** | Conflit, ambiguïté, ou valeur non interprétable | Stocké en Silver, listé en back-office pour arbitrage humain |
| **Ignoré** | Champ technique sans valeur métier ni juridique (ex. flags d'UI source) | Documenté ici, non chargé en Silver |

### Grille de promotion (rappel)

Un champ devient **Promu** s'il coche **au moins 2** des 4 critères :

1. Présent dans la majorité des sources (donc reprenable largement chez nos clients)
2. Utilisé dans le workflow d'instruction (l'agent agit dessus)
3. Recherché ou filtré (donc indexable)
4. Soumis à une obligation légale ou de traçabilité

Tout autre champ reste **Hérité**. Aucune donnée n'est jetée.

---

## 3. Champs structurants à vérifier explicitement

Liste des champs presque toujours présents dans une GED d'urbanisme. **Cocher la présence**, indiquer le libellé local, donner un exemple. Un champ absent ici n'est pas un problème — c'est une information précieuse pour ajuster la grille.

### 3.1 Identité du dossier

- [ ] Numéro de dossier — libellé source : _____
- [ ] Type d'acte (PC / DP / CU / PA / PD / PL) — libellé source : _____
- [ ] Sous-type / variante (CUa, CUb, modificatif, transfert…) — libellé source : _____
- [ ] Date de dépôt — libellé source : _____
- [ ] Date d'enregistrement — libellé source : _____
- [ ] Statut administratif (et liste exhaustive des valeurs possibles, à joindre) — libellé source : _____

### 3.2 Pétitionnaire(s)

- [ ] Nom / raison sociale — libellé source : _____
- [ ] Qualité (propriétaire, mandataire, locataire…) — libellé source : _____
- [ ] SIRET / SIREN — libellé source : _____
- [ ] Adresse postale — libellé source : _____
- [ ] Email / téléphone — libellé source : _____
- [ ] Co-pétitionnaires ? Si oui, comment sont-ils modélisés ?
- [ ] Architecte / maître d'œuvre (distinct du pétitionnaire) — n° d'ordre ? — libellé source : _____

### 3.3 Localisation

- [ ] Adresse du projet — libellé source : _____
- [ ] Commune / code INSEE — libellé source : _____
- [ ] Parcelle(s) (préfixe + section + numéro) — libellé source : _____
- [ ] Plusieurs parcelles possibles par dossier ? Si oui, comment ?
- [ ] Rattachement zone PLU — libellé source : _____
- [ ] Servitudes / contraintes appliquées (MH, PPR, SPR, ZAC…) — libellé source : _____

### 3.4 Caractéristiques du projet

- [ ] Description / nature des travaux — libellé source : _____
- [ ] Surface plancher / SHON / SHOB — libellé source : _____
- [ ] Surface terrain — libellé source : _____
- [ ] Emprise au sol — libellé source : _____
- [ ] Nombre de logements créés — libellé source : _____
- [ ] Destination / sous-destination — libellé source : _____

### 3.5 Instruction

- [ ] Instructeur (nom, matricule, service) — libellé source : _____
- [ ] Date de complétude — libellé source : _____
- [ ] Délai d'instruction initial — libellé source : _____
- [ ] Date limite d'instruction (calculée) — libellé source : _____
- [ ] Prorogations (combien, motif, durée) — libellé source : _____
- [ ] Demandes de pièces complémentaires (combien, dates, suspension du délai) — libellé source : _____
- [ ] Avis des PPA (ABF, SDIS, ARS, gestionnaires réseaux, services routiers…) — libellé source : _____
  - Pour chacun : date de saisine, date limite, date de réception, sens (favorable / défavorable / réputé favorable / avec réserves), motif

### 3.6 Décision

- [ ] Sens de la décision — libellé source : _____
- [ ] Date de signature — libellé source : _____
- [ ] Date de notification — libellé source : _____
- [ ] Caractère tacite ? — libellé source : _____
- [ ] Signataire — libellé source : _____
- [ ] Prescriptions / réserves — libellé source : _____

### 3.7 Vie du dossier après décision

- [ ] Affichage en mairie (date) — libellé source : _____
- [ ] Affichage sur le terrain / constat (dates) — libellé source : _____
- [ ] DOC — déclaration d'ouverture de chantier (date) — libellé source : _____
- [ ] DAACT — déclaration attestant l'achèvement (date) — libellé source : _____
- [ ] Conformité (date, sens) — libellé source : _____
- [ ] Recours gracieux (date, suite) — libellé source : _____
- [ ] Recours contentieux TA / CAA / CE (date, n°, suite) — libellé source : _____

### 3.8 Taxes et fiscalité

- [ ] Taxe d'aménagement — base, taux, montant — libellé source : _____
- [ ] RAP (redevance archéologie préventive) — libellé source : _____
- [ ] Versement pour sous-densité — libellé source : _____
- [ ] Exonérations — libellé source : _____

### 3.9 Pièces jointes

- [ ] Nomenclature utilisée (CERFA, interne, libre) — exemple : _____
- [ ] Numérotation des pièces (PC1, PC2… ou autre)
- [ ] Pièces hors CERFA fréquentes (à lister)
- [ ] Format de stockage (PDF, JPG, DWG, fichier propriétaire) — distribution approximative
- [ ] Présence d'OCR existant sur les scans ? — O / N / partiel

### 3.10 Liens entre dossiers

- [ ] Modificatif → dossier initial — libellé source : _____
- [ ] Transfert de bénéficiaire — libellé source : _____
- [ ] Recours / contentieux liés — libellé source : _____
- [ ] DOC / DAACT liés au PC initial — libellé source : _____

---

## 4. Énumérations à joindre

Pour chaque champ à valeurs contraintes, **joindre la liste exhaustive des valeurs possibles** observées dans la source, avec leur fréquence. À minima :

- Statuts administratifs du dossier
- Sens des décisions
- Sens des avis PPA
- Types d'acte / sous-types
- Qualités du pétitionnaire
- Motifs de prorogation / de demande de pièces

Format suggéré : un onglet par énumération si fichier Excel, ou une section par énumération si Markdown.

---

## 5. Cas particuliers à signaler

Liste libre. Tout ce qui sort de la grille standard et mérite arbitrage humain :

- Dossiers multi-parcelles non gérés proprement par la source
- Dossiers avec pétitionnaire incomplet ou anonyme
- Numérotations spéciales (dossiers fictifs, doublons, dossiers test)
- Dossiers en cours au moment de l'export (gel du périmètre à définir)
- Documents papier non scannés (volumétrie, localisation physique)
- Dossiers manquants connus (lacunes d'archives à documenter)

---

## 6. Validation

| Étape | Responsable | Date | Signature |
|---|---|---|---|
| Inventaire renseigné | Service urbanisme | | |
| Mapping proposé | HEUREKA | | |
| Mapping validé | Service urbanisme | | |
| Bon pour engagement de reprise | HEUREKA + service | | |

> **Engagement HEUREKA** : tout champ inventorié dans ce document est garanti reprenable (en Promu ou en Hérité). Un champ non inventorié peut être découvert plus tard et sera, par défaut, conservé en Hérité au moment de l'import — sans nécessiter de nouvelle reprise.
