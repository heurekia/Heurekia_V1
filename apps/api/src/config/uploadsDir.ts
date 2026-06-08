import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

// Répertoire de stockage des pièces jointes.
// En prod (Railway) on monte un volume persistant et on pointe `UPLOADS_DIR`
// dessus — sinon le filesystem est éphémère et les fichiers disparaissent au
// prochain redéploiement, laissant les URLs en base pointer dans le vide.
// En dev on retombe sur `apps/api/uploads`.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIR = path.resolve(__dirname, "../../uploads");

export const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : DEFAULT_DIR;

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
