// Joint à une release déjà publiée le paquet construit sur le commit de son tag (contrats QUA-350 à QUA-355).
// Lancé par .github/workflows/paquet-release.yml ; le tag arrive par la variable TAG, jamais dans une ligne de commande
// écrite par le workflow. Chaque commande part sans shell, arguments séparés.
// Usage : TAG=vX.Y.Z GITHUB_REPOSITORY=<propriétaire>/<dépôt> node .github/scripts/paquet-release.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { testedJob } from "../../.githooks/acceptance-sheet.mjs";

const PAQUET = "packages/drwil";
const CI = "ia-first.yml";
const PAUSE = 30_000;
// La CI d'un tag dure de 7 à 17 minutes ; au-delà, une machine Windows ou macOS manque.
const LIMITE = 90 * 60_000;

/** Raison de ne rien joindre, dite telle quelle : le job échoue. */
export class Refus extends Error {}

const lancer = (commande, args, options = {}) =>
  execFileSync(commande, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"], ...options });

/** Systèmes dont un job de la suite du kit a réellement joué ses tests avec succès ; un job sauté ou rapporté ne compte pas. */
export function systemesVerts(jobs) {
  const verts = jobs.filter((j) => j.name.startsWith("kit-tests (") && testedJob(j));
  return new Set(verts.flatMap((j) => j.labels ?? []));
}

/** Où en est la CI du tag : { etat: "verte" | "attente" | "rouge", detail }. Un doute n'est jamais « verte ». */
export function etatCi({ api, depot, tag, commit, exiges }) {
  const { workflow_runs: runs } = api(`repos/${depot}/actions/workflows/${CI}/runs?head_sha=${commit}&per_page=100`);
  // Le dernier run du tag lui-même : ceux de la branche principale sur ce commit ne testent qu'Ubuntu (QUA-045).
  const run = runs
    .filter((r) => r.head_branch === tag && r.head_sha === commit)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!run) return { etat: "attente", detail: `aucune CI pour ${tag} sur ${commit}` };
  if (run.status !== "completed") return { etat: "attente", detail: `CI en cours (${run.html_url})` };
  if (run.conclusion !== "success") return { etat: "rouge", detail: `CI du tag non verte (${run.conclusion}) : ${run.html_url}` };
  const verts = systemesVerts(api(`repos/${depot}/actions/runs/${run.id}/jobs?per_page=100`).jobs);
  const manquants = exiges.filter((os) => !verts.has(os));
  if (manquants.length) return { etat: "rouge", detail: `suite du kit non jouée sur ${manquants.join(", ")} : ${run.html_url}` };
  return { etat: "verte", detail: run.html_url };
}

/** Attend la CI du tag ; rend la main si elle est verte, refuse si elle est rouge ou si la limite est atteinte. */
async function attendreCi(lecture, { dire, pause, maintenant }) {
  const fin = maintenant() + LIMITE;
  let precedent;
  for (;;) {
    let ci;
    try {
      ci = etatCi(lecture);
    } catch (e) {
      // Une lecture manquée se retente : elle ne vaut ni vert ni rouge.
      ci = { etat: "attente", detail: `CI illisible (${e.message.split("\n")[0]})` };
    }
    if (ci.etat === "verte") return dire(`CI du tag verte sur ${lecture.exiges.join(", ")} : ${ci.detail}`);
    if (ci.etat === "rouge") throw new Refus(ci.detail);
    if (maintenant() >= fin) throw new Refus(`CI du tag toujours pas verte après ${LIMITE / 60_000} minutes : ${ci.detail}`);
    if (ci.detail !== precedent) dire(`Attente : ${ci.detail}`);
    precedent = ci.detail;
    await pause(PAUSE);
  }
}

/** Le paquet construit dans une copie neuve du commit, sans le jeton de la release : npm y lance du code. */
function construire({ run, racine, commit, dossier, nom }) {
  const { GH_TOKEN: _gh, GITHUB_TOKEN: _github, ...env } = process.env;
  const source = join(dossier, "source");
  run("git", ["worktree", "add", "--detach", source, commit], { cwd: racine });
  try {
    run("npm", ["ci"], { cwd: source, env });
    const args = ["pack", "--silent", "--workspace", PAQUET, "--pack-destination", dossier];
    const produit = run("npm", args, { cwd: source, env }).trim().split("\n").pop();
    if (produit !== nom) throw new Refus(`npm pack a produit ${JSON.stringify(produit)}, attendu ${nom}`);
    return join(dossier, nom);
  } finally {
    run("git", ["worktree", "remove", "--force", source], { cwd: racine });
  }
}

/** Joint le paquet à la release du tag. Rend « joint » ou « présent » ; toute autre issue est une erreur. */
export async function joindrePaquet({
  tag,
  depot,
  racine,
  run = lancer,
  dire = console.log,
  pause = (ms) => new Promise((r) => setTimeout(r, ms)),
  maintenant = Date.now,
}) {
  // Forme vérifiée avant tout usage : une saisie qui commence par « - » serait lue comme une option.
  if (!/^v\d+\.\d+\.\d+$/.test(tag ?? ""))
    throw new Refus(
      `le tag ${JSON.stringify(tag ?? "")} n'est pas une version vX.Y.Z (le paquet d'une candidate est joint par create-release.mjs)`,
    );
  const api = (chemin) => JSON.parse(run("gh", ["api", chemin]));
  const exiges = JSON.parse(readFileSync(join(racine, ".drwil", "ia-first.json"), "utf8")).release?.requiredOs;
  if (!Array.isArray(exiges) || !exiges.length)
    throw new Refus("release.requiredOs est vide dans .drwil/ia-first.json : aucun système à prouver");

  const commit = run("git", ["rev-parse", "--verify", `refs/tags/${tag}^{commit}`], { cwd: racine }).trim();
  const { version } = JSON.parse(run("git", ["show", `${commit}:${PAQUET}/package.json`], { cwd: racine }));
  if (tag !== `v${version}`) throw new Refus(`le tag ${tag} ne correspond pas à la version ${version} de ${PAQUET}/package.json`);

  const nom = `drwil-${version}.tgz`;
  const dejaJoint = () => {
    const present = api(`repos/${depot}/releases/tags/${tag}`).assets.find((a) => a.name === nom);
    if (!present) return false;
    // Un envoi interrompu laisse un fichier non téléchargeable à ce nom : le retirer est un geste humain.
    if (present.state !== "uploaded") throw new Refus(`${nom} est sur la release mais son envoi est resté incomplet (${present.state})`);
    dire(`${nom} est déjà sur la release ${tag} : rien n'est modifié (${present.digest ?? "empreinte inconnue"})`);
    return true;
  };
  if (dejaJoint()) return "présent";

  await attendreCi({ api, depot, tag, commit, exiges }, { dire, pause, maintenant });

  const dossier = mkdtempSync(join(tmpdir(), "paquet-release-"));
  try {
    const fichier = construire({ run, racine, commit, dossier, nom });
    dire(`${nom}, commit ${commit}, sha256:${createHash("sha256").update(readFileSync(fichier)).digest("hex")}`);
    // Relu après l'attente : quelqu'un a pu joindre le paquet entre-temps. Sans --clobber, gh refuse aussi un doublon.
    if (dejaJoint()) return "présent";
    run("gh", ["release", "upload", tag, fichier, "--repo", depot]);
    dire(`${nom} joint à la release ${tag}`);
    return "joint";
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const racine = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  try {
    await joindrePaquet({ tag: process.env.TAG, depot: process.env.GITHUB_REPOSITORY, racine });
  } catch (e) {
    console.error(`::error::Aucun paquet joint : ${e.message.replaceAll("\n", " ")}`);
    process.exitCode = 1;
  }
}
