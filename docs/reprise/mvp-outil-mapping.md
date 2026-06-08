# Plan d'implémentation — MVP de l'outil de mapping de reprise

> **Périmètre MVP** : permettre à un opérateur HEUREKA, en binôme avec un agent du service urbanisme, de **déclarer une source**, **lister ses champs**, **choisir leur cible** dans HEUREKA (colonne typée, clef jsonb, quarantaine, ignoré), **tester à blanc** sur un échantillon Silver, **versionner** le mapping et **rejouer** l'import.
>
> **Hors périmètre MVP** (reportés en V2) : éditeur d'énumérations dans l'UI, transformations complexes (DSL), workflow à 2 mains, propagation automatique des changements de mapping aux dossiers déjà importés.
>
> **Pré-requis fonctionnels** : Bronze déjà capturé (fichiers sources stockés immuablement) ; Silver alimenté pour les sources testées (extraction normalisée disponible). Ce plan ne couvre pas la mise en place de Bronze/Silver — il décrit ce qui se branche au-dessus.

---

## 1. Schéma SQL

Cinq tables dans `packages/db/src/schema/`. Toutes les `id` sont des `uuid` ; toutes les tables ont `created_at`, `updated_at`, `created_by` (FK `users`).

### `import_sources`

Une source = un système de données d'une commune sur une période. Une commune peut avoir plusieurs sources (ex. « Operis 2008-2019 » et « Cart@DS 2019-aujourd'hui »).

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid pk | |
| `commune_id` | text | FK `communes.code_insee` |
| `name` | text | « Operis Next 2018-2024 » |
| `kind` | enum | `ged_operis` / `ged_cartads` / `ged_gnau` / `registre_excel` / `scans_pdf` / `partage_fichiers` / `autre` |
| `period_start` | date | nullable |
| `period_end` | date | nullable |
| `notes` | text | |
| `status` | enum | `discovery` / `mapping` / `dry_run_ok` / `production` / `archived` |

### `import_source_fields`

Un champ tel qu'il existe dans la source. Soit auto-détecté depuis l'échantillon Silver, soit saisi manuellement, soit importé depuis le template Markdown.

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid pk | |
| `source_id` | uuid | FK `import_sources` |
| `source_name` | text | libellé exact dans la source (« NUM_DOSS ») |
| `source_path` | text | chemin si imbriqué (ex. JSON path / xpath) |
| `source_type` | text | type apparent observé (`text`, `date`, `int`, `decimal`, `enum`, `bool`) |
| `sample_values` | jsonb | 5-10 exemples |
| `fill_rate` | numeric(5,2) | % de remplissage sur l'échantillon |
| `legal_obligation` | text | nullable, référence légale si pertinent |

Unique `(source_id, source_name, source_path)`.

### `import_field_mappings`

La décision de mapping pour un champ source. Versionnée : on ne modifie pas, on insère une nouvelle ligne.

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid pk | |
| `source_field_id` | uuid | FK `import_source_fields` |
| `version` | int | incrémenté à chaque modification, unique avec `source_field_id` |
| `decision` | enum | `promu` / `herite` / `quarantaine` / `ignore` |
| `target_kind` | enum | nullable. `column` / `metadata_key` — requis si `decision = promu` ou `herite` |
| `target_table` | text | nullable. ex. `dossiers`, `decisions` — requis si `target_kind = column` |
| `target_column` | text | nullable. ex. `numero`, `date_depot` — requis si `target_kind = column` |
| `target_metadata_path` | text | nullable. ex. `taxes.taxe_amenagement.montant` — requis si `target_kind = metadata_key` |
| `transform_name` | text | nullable. nom d'une transformation enregistrée (`identity`, `parse_date_fr`, `split_parcelle`, `normalize_siret`…) |
| `transform_params` | jsonb | nullable. paramètres de la transformation |
| `notes` | text | motif de la décision |
| `is_active` | bool | une seule version active par `source_field_id` à la fois |

### `import_runs`

Une exécution d'import — dry-run ou production.

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid pk | |
| `source_id` | uuid | FK `import_sources` |
| `mode` | enum | `dry_run` / `production` |
| `mapping_snapshot` | jsonb | photo de tous les `import_field_mappings` actifs au moment du run |
| `sample_size` | int | nb de lignes Silver tirées (pour `dry_run`) ; nul = tout |
| `status` | enum | `pending` / `running` / `completed` / `failed` |
| `started_at`, `ended_at` | timestamp | |
| `stats` | jsonb | `{ total, mapped, in_quarantine, errors, by_target_table: {…} }` |
| `report_url` | text | nullable. lien vers le rapport détaillé stocké en object storage |

### `import_run_rows`

Le détail ligne à ligne pour pouvoir auditer un dry-run sans relancer.

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid pk | |
| `run_id` | uuid | FK `import_runs` |
| `silver_row_ref` | text | identifiant Silver d'origine |
| `outcome` | enum | `mapped` / `quarantine` / `error` |
| `gold_preview` | jsonb | ce qui serait écrit dans `dossiers` / `decisions` / `metadata` |
| `quarantine_reason` | text | nullable |
| `error_message` | text | nullable |

### Tables existantes touchées

- `dossiers` : ajouter `legacy_source_id` (uuid, FK `import_sources`, nullable) et `legacy_external_id` (text, nullable, indexé) pour la traçabilité et l'idempotence des rejeux.
- `decisions`, `dossier_pieces_jointes`, `instruction_events` : idem si pertinent (à confirmer dans les tickets de l'itération).

---

## 2. Bibliothèque de transformations nommées (MVP)

Liste fermée et codée en dur dans `packages/ingestion/src/structure/transforms.ts`. L'UI propose un `select` parmi cette liste.

| Nom | Effet | Paramètres |
|---|---|---|
| `identity` | passe la valeur telle quelle | — |
| `trim` | trim + collapse whitespace | — |
| `parse_date_fr` | « 14/03/2021 » → ISO 8601 | `with_time` (bool) |
| `parse_date_iso` | tolère ISO + variantes | — |
| `normalize_siret` | retire espaces, vérifie longueur 14 | — |
| `split_parcelle` | « AB 0042 » → `{ prefixe, section, numero }` | `target_subfield` (`prefixe` / `section` / `numero`) |
| `concat` | concatène N champs source | `separator`, `inputs` |
| `map_enum_static` | dictionnaire valeur source → cible | `mapping` (jsonb), `default` |
| `regex_extract` | extrait via groupe nommé | `pattern`, `group` |
| `to_bool` | « O / N / oui / 1 » → bool | — |

Toute transformation non disponible dans cette liste fait partie de la **V2** : l'UI affiche un avertissement « transformation non standard requise, décision = quarantaine en attendant ».

---

## 3. UI — trois écrans

Route : `apps/web` sous `/admin/reprise/[communeId]`. Accès réservé aux rôles HEUREKA ops.

### Écran 1 — Source & champs

- En-tête : nom de la source, kind, période, statut (badge).
- Action : « Importer depuis le template Markdown » (upload du tableau de la section 2 du template, parse, préremplit `import_source_fields`).
- Tableau dense (≈ 12 colonnes, scroll horizontal contenu) :

| Champ source | Type | Exemples | Taux | Cible (kind) | Cible (clé) | Transformation | Décision | Notes | Version |
|---|---|---|---|---|---|---|---|---|---|

- Chaque ligne est éditable en place. Sauvegarder = créer une nouvelle version (`import_field_mappings`).
- Indicateurs en haut : `X champs au total · Y promus · Z hérités · Q en quarantaine · I ignorés`.
- Filtre rapide : `non décidé`, `promus`, `quarantaine`.

### Écran 2 — Test à blanc

- Bouton « Lancer un dry-run » → choix de la taille d'échantillon (50 / 200 / 1000 / tout).
- Pendant l'exécution : barre de progression.
- À la fin : tableau de bord du `import_run` (les `stats`), avec drill-down par `outcome` :
  - **Mapped** : liste paginée avec pour chaque ligne le `silver_row_ref`, le `gold_preview` (collapsable), et un lien vers le PDF Bronze d'origine.
  - **Quarantine** : liste avec `quarantine_reason`. Action par ligne : « Corriger le mapping de tel champ » (deeplink vers écran 1, filtre sur le champ fautif).
  - **Errors** : liste avec `error_message`.
- Historique des runs (10 derniers) avec mode, date, stats sommaires, lien vers le détail.

### Écran 3 — Production

- Visible seulement quand un `dry_run` récent a un taux d'erreur = 0 et un taux de quarantaine ≤ seuil (paramétrable, défaut 5 %).
- Récap : version de mapping figée, échantillon validé, opérateur signataire.
- Confirmation explicite : « Je confirme que ce mapping a été validé par le service urbanisme de _commune_. » + checkbox.
- L'import bascule en `production`, crée les `dossiers` Gold avec `legacy_source_id` et `legacy_external_id`.
- **Idempotence** : une seconde exécution sur les mêmes lignes Silver met à jour les Gold existantes (upsert sur `(legacy_source_id, legacy_external_id)`). Aucune duplication.

---

## 4. Parcours utilisateur type

1. **Création de la source** par l'ops HEUREKA dans l'écran 1. Statut = `discovery`.
2. **Préparation amont** avec le service : remplissage du template Markdown (cf. `inventaire-champs-template.md`).
3. **Import du template** → préremplit `import_source_fields`. Statut passe à `mapping`.
4. **Mapping ligne à ligne** dans l'écran 1, en binôme service + ops. Sauvegarde itérative.
5. **Premier dry-run** sur 50 lignes. Lecture des quarantaines. Correction des mappings. Itération.
6. **Dry-run élargi** (1000 lignes ou tout) une fois le taux de quarantaine acceptable. Statut → `dry_run_ok`.
7. **Validation explicite par le service** (signature dans l'écran 3 ou bon de commande externe selon ce qu'on retient contractuellement).
8. **Import production**. Statut → `production`.
9. **Vie courante** : si un champ Hérité doit être promu plus tard, on modifie le mapping (nouvelle version), on relance un import production qui upsert. Les Gold existantes sont enrichies sans réimporter Bronze.

---

## 5. Découpage en tickets (proposition)

Ordre suggéré pour livrer du valuable tôt :

1. **Schéma SQL + migrations** (`packages/db`)
2. **Bibliothèque de transformations + tests** (`packages/ingestion`)
3. **Moteur de mapping** : prend un `import_source_id`, lit Silver, applique les mappings actifs, écrit `import_run_rows` (dry-run) ou Gold (production). Idempotent.
4. **Parseur du template Markdown** vers `import_source_fields`.
5. **Écran 1** (Source & champs)
6. **Écran 2** (Test à blanc)
7. **Écran 3** (Production) + signature
8. **Première reprise pilote** sur Ballan-Miré (ou autre commune désignée).

Chaque ticket sort une démo isolée. Le ticket 8 valide l'ensemble en condition réelle.

---

## 6. Ce qu'on n'a pas tranché

- **Qui signe côté service** (écran 3) ? Un agent ? Le DGS ? Forme légale de l'engagement.
- **Seuil de quarantaine acceptable** pour autoriser le passage en production (défaut proposé : 5 %, mais à valider avec un service).
- **Politique de rétention** des `import_run_rows` (dry-runs anciens) — utiles pour audit, mais volumineux.
- **Multi-tenant** : visibilité des sources et mappings entre communes d'un même EPCI. À clarifier avec le modèle de rôles existant (`rolePermissions`, `userCommunes`, `serviceCommunes`).
- **V2** : éditeur d'énumérations, workflow à 2 mains, transformations custom, propagation auto des modifs de mapping aux dossiers déjà importés.
