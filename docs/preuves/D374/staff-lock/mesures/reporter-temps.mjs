// Reporter de mesure HORS DEPOT (copie dans node_modules/, ignore par git) : pour chaque fichier de test, ses durees de collecte, de mise en place, de chargement d'environnement, de preparation et d'execution.
import { appendFileSync } from "node:fs";
const BARRE = String.fromCharCode(92);
export default class TempsParFichier {
  onFinished(files) {
    const sortie = process.env.ZW_TEMPS_SORTIE;
    if (!sortie) return;
    const lignes = (files ?? []).map((f) => ({
      fichier: String(f.filepath ?? f.name).split(BARRE).join("/").split("/apps/pro/")[1] ?? f.name,
      etat: f.result?.state ?? null,
      collecte_ms: f.collectDuration ?? null,
      mise_en_place_ms: f.setupDuration ?? null,
      environnement_ms: f.environmentLoad ?? null,
      preparation_ms: f.prepareDuration ?? null,
      execution_ms: f.result?.duration ?? null
    }));
    appendFileSync(sortie, JSON.stringify({ sha: process.env.ZW_SHA ?? null, fichiers: lignes.length, lignes }) + "\n");
  }
}
