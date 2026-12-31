import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PassThrough } from "node:stream";
import { releaseHook } from "../.claude/hooks/release-poll.mjs";
import {
  agreeAtTerminal,
  agreementFromPoll,
  cancel,
  command,
  readAgreement,
  releasePoll,
  runAgreed,
} from "./release-gesture-agreement.mjs";
import { context, prepareTransition, readState, validateState } from "./state.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];
// Une session cloud pose cette variable, la CI non : chaque cas qui en dépend la pose lui-même (QUA-341).
delete process.env.CLAUDE_CODE_REMOTE;

const ICI = dirname(fileURLToPath(import.meta.url));
const CWD = process.cwd();
let dossiers = [];
afterEach(() => {
  delete process.env.CLAUDE_CODE_REMOTE;
  process.chdir(CWD);
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), "drwil-accord-"));
  dossiers.push(dir);
  return dir;
};
function ecrire(racine, chemin, contenu) {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
}
function git(racine, ...args) {
  const r = spawnSync("git", args, { cwd: racine, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
}

/**
 * Un projet publié en v1.0.0 avec un commit à publier. Sans paquet ni « Unreleased », il n'y a pas de commit de
 * version : la forge simulée n'a qu'à dire la CI verte et à rendre la release, et `publish` à pousser le tag.
 */
function projet({ publication = "complete", mainCi = null } = {}) {
  const racine = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare", "-b", "master");
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  git(racine, "remote", "add", "origin", origine);
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ lang: "fr", scopeGate: "blocking", ciFiles: [".github/workflows/ci.yml"] }));
  ecrire(racine, ".gitignore", ".githooks/\n.drwil/state.json\n.drwil/evidence/\n");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "chore: base");
  git(racine, "tag", "v1.0.0");
  ecrire(racine, "code.txt", "x");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "feat: une nouveauté");
  git(racine, "push", "-q", "origin", "master", "v1.0.0");
  cpSync(ICI, join(racine, ".githooks"), { recursive: true });
  const forge = {
    publiee: null,
    waitMainCi: async () => mainCi,
    waitRequiredOs: async () => null,
    release: () => forge.publiee,
  };
  const publications = [];
  const publish = (where, version) => {
    publications.push(version);
    git(where, "tag", version);
    git(where, "push", "-q", "origin", version);
    if (publication === "complete")
      forge.publiee = { tagName: version, isDraft: false, assets: [], url: `https://forge.example/${version}` };
    return { status: publication === "complete" ? 0 : 1, output: "publication" };
  };
  // Les scripts de release lisent le dépôt depuis le dossier courant.
  process.chdir(racine);
  const tags = () => git(origine, "tag", "-l").split("\n");
  return { racine, origine, forge, publications, deps: { forge, publish }, tags };
}

/** Le sondage tel que l'agent le pose, et les deux évènements que l'outil envoie au hook. */
function sondage(p, { reponse, entree, change } = {}) {
  const prepare = releasePoll(p.racine);
  assert.ok(prepare.poll, prepare.message);
  const questions = structuredClone(prepare.poll.questions);
  change?.(questions[0]);
  const avant = {
    hook_event_name: "PreToolUse",
    tool_name: "AskUserQuestion",
    session_id: "s1",
    tool_use_id: "t1",
    tool_input: { questions, ...entree },
  };
  const apres = (label = reponse ?? questions[0].options[0].label) => ({
    ...avant,
    hook_event_name: "PostToolUse",
    tool_response: { answers: { [questions[0].question]: label } },
  });
  return { prepare, avant, apres };
}
const messages = [];
const hook = (p, evenement) => {
  messages.length = 0;
  return releaseHook(evenement, { root: p.racine, tell: (m) => messages.push(m), deny: (m) => messages.push(m) });
};
const etat = (p) => join(p.racine, ".drwil", "state.json");
const poser = (p, release_agreement) => {
  const state = { version: 1, activity: "SCOPING", active_brief: null, active_request: null, since: null, release_agreement };
  ecrire(p.racine, ".drwil/state.json", JSON.stringify(state));
};
const accordDe = (p) => {
  const { data } = releasePoll(p.racine);
  return { ...data, source: "claude-poll", at: "2026-11-28T10:00:00.000Z" };
};
const pidMort = () => spawnSync(process.execPath, ["-e", ""]).pid;

test("QUA-344 la préparation du sondage montre la version et son contenu, sans rien écrire ni recommander", async () => {
  const p = projet();
  const { prepare, avant } = sondage(p);
  const [q] = prepare.poll.questions;
  assert.equal(q.header, "drwil-release");
  assert.match(q.question, /^drwil-release v1\.1\.0 [0-9a-f]{64}\n\[release\] version proposée : v1\.1\.0 \(depuis v1\.0\.0\)/);
  assert.match(q.question, /- feat: une nouveauté[\s\S]*Publier v1\.1\.0 \? Cette réponse vaut jusqu'à la publication/);
  assert.deepEqual(
    q.options.map((o) => o.label),
    ["Publier v1.1.0", "Ne pas publier"],
  );
  assert.equal(/recommand/i.test(JSON.stringify(prepare.poll)), false);
  assert.equal(await hook(p, avant), 0, messages.join("\n"));
  assert.equal(existsSync(etat(p)), false);
  assert.deepEqual(p.tags(), ["v1.0.0"]);
});

test("QUA-346 QUA-344 la seule réponse de l'humain enregistre l'accord, qui mène à la release puis est effacé", async () => {
  const p = projet();
  const s = sondage(p);
  await hook(p, s.avant);
  assert.equal(await hook(p, s.apres()), 0);
  assert.match(messages.join(), /✓ accord de release enregistré pour v1\.1\.0 : lancer `node \.githooks\/release-gesture\.mjs run`/);
  const { version, digest, source } = readAgreement(p.racine);
  assert.deepEqual({ version, digest, source }, { ...s.prepare.data, source: "claude-poll" });
  assert.deepEqual(p.tags(), ["v1.0.0"]);
  const r = await runAgreed(p.racine, p.deps);
  assert.equal(r.code, 0, r.message);
  assert.deepEqual(p.publications, ["v1.1.0"]);
  assert.deepEqual(p.tags(), ["v1.0.0", "v1.1.0"]);
  assert.equal(readAgreement(p.racine), null);
  const encore = await runAgreed(p.racine, p.deps);
  assert.equal(encore.code, 1);
  assert.match(encore.message, /aucun accord humain enregistré/);
  assert.deepEqual(p.publications, ["v1.1.0"]);
});

test("QUA-344 un sondage modifié ou rempli, un refus, un texte libre ou un rejeu n'enregistrent aucun accord", async () => {
  const p = projet();
  for (const [options, cause] of [
    [{ entree: { answers: { x: "Publier v1.1.0" } } }, /champ inattendu \(tool_input\.answers\)/],
    [{ change: (q) => (q.question = q.question.replace("une nouveauté", "rien")) }, /résumé différent/],
    [{ change: (q) => (q.options[0].label += " (recommandé)") }, /recommandation dans l'option/],
    [{ change: (q) => (q.default = "Publier v1.1.0") }, /champ inattendu/],
  ]) {
    const s = sondage(p, options);
    assert.equal(await hook(p, s.avant), 2);
    assert.match(messages.join(), cause);
    assert.match(messages.join(), /aucun accord enregistré, rien n'est publié/);
    await hook(p, s.apres("Publier v1.1.0"));
    assert.equal(readAgreement(p.racine), null);
  }
  for (const [label, cause] of [
    ["Ne pas publier", /refus choisi par l'humain \(« Ne pas publier »\)/],
    ["oui vas-y", /réponse illisible/],
  ]) {
    const s = sondage(p);
    await hook(p, s.avant);
    await hook(p, s.apres(label));
    assert.match(messages.join(), cause);
    assert.equal(readAgreement(p.racine), null);
  }
  const sans = sondage(p);
  await hook(p, sans.apres());
  assert.match(messages.join(), /préparation absente/);
  // La réponse n'est lue que dans le retour de l'outil, et une seule fois.
  await hook(p, sans.avant);
  await hook(p, { ...sans.apres(), tool_response: {} });
  assert.match(messages.join(), /réponse illisible/);
  await hook(p, sans.apres());
  assert.match(messages.join(), /préparation absente/);
  assert.equal(readAgreement(p.racine), null);
});

test("QUA-344 un « non » de l'humain retire un accord resté sans publication", async () => {
  const p = projet();
  poser(p, accordDe(p));
  const s = sondage(p);
  await hook(p, s.avant);
  await hook(p, s.apres("Ne pas publier"));
  assert.equal(readAgreement(p.racine), null);
});

test("QUA-344 un contenu changé pendant la question ne donne aucun accord", async () => {
  const p = projet();
  const s = sondage(p);
  await hook(p, s.avant);
  ecrire(p.racine, "code.txt", "y");
  git(p.racine, "commit", "-q", "-a", "-m", "fix: autre");
  git(p.racine, "push", "-q", "origin", "master");
  await hook(p, s.apres());
  assert.match(messages.join(), /version ou contenu à publier changés pendant la question/);
  assert.equal(readAgreement(p.racine), null);
  assert.equal(agreementFromPoll(p.racine, { version: "v9.0.0", digest: s.prepare.data.digest }), null);
});

test("QUA-344 aucune commande de l'agent ne donne l'accord : ni option, ni argument, ni texte envoyé en entrée", async () => {
  const p = projet();
  const lancer = (...args) =>
    spawnSync(process.execPath, [join(p.racine, ".githooks", "release-gesture.mjs"), ...args], {
      cwd: p.racine,
      encoding: "utf8",
      input: "v1.1.0\n",
    });
  const pipe = lancer("agree");
  assert.equal(pipe.status, 1, pipe.stderr);
  assert.match(pipe.stderr, /accord refusé : il se tape dans un terminal interactif, par l'humain/);
  for (const args of [
    ["agree", "v1.1.0"],
    ["run", "--yes"],
  ]) {
    const r = lancer(...args);
    assert.equal(r.status, 2, `${args} : ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /utilisation : node \.githooks\/release-gesture\.mjs \[poll \| agree \| run \| cancel\] \(sans option\)/);
  }
  const run = lancer("run");
  assert.equal(run.status, 1);
  assert.match(run.stderr, /aucun accord humain enregistré/);
  const poll = lancer("poll");
  assert.equal(poll.status, 0, poll.stderr);
  assert.equal(JSON.parse(poll.stdout).questions[0].header, "drwil-release");
  // Tout autre argument reste l'annonce seule.
  for (const args of [[], ["accord", "v1.1.0"]])
    assert.match(lancer(...args).stdout, /annonce seulement : rien n'est publié sans accord humain enregistré/);
  assert.equal(existsSync(etat(p)), false);
  assert.deepEqual(p.tags(), ["v1.0.0"]);
});

test("QUA-344 sans sondage, la version tapée au terminal interactif publie ; toute autre saisie refuse", async () => {
  const p = projet();
  for (const deps of [{}, { tty: true }, { tty: false, ask: async () => "v1.1.0" }]) {
    assert.match((await agreeAtTerminal(p.racine, deps)).message, /terminal interactif/);
  }
  for (const saisie of ["", "oui", "v1.1.1"]) {
    const r = await agreeAtTerminal(p.racine, { ...p.deps, tty: true, ask: async () => saisie, log: () => {} });
    assert.equal(r.code, 1);
    assert.match(r.message, /refus choisi par l'humain/);
  }
  assert.deepEqual(p.publications, []);
  const vu = [];
  const r = await agreeAtTerminal(p.racine, {
    ...p.deps,
    tty: true,
    log: (l) => vu.push(l),
    ask: async (question) => {
      assert.match(vu.join("\n"), /version proposée : v1\.1\.0/);
      assert.match(question, /Taper v1\.1\.0 pour publier/);
      return " v1.1.0 ";
    },
  });
  assert.equal(r.code, 0, r.message);
  assert.deepEqual(p.publications, ["v1.1.0"]);
  assert.equal(readAgreement(p.racine), null);
});

test("QUA-345 une session qui reprend lit l'accord dans le rappel d'état ; il ne vaut qu'en SCOPING et un lancement le perd", () => {
  const p = projet();
  poser(p, accordDe(p));
  const lu = readState(p.racine);
  assert.deepEqual(lu.problems, []);
  assert.match(context(lu, p.racine), /Accord de release de l'humain enregistré par l'outil : v1\.1\.0 \(.*claude-poll\)/);
  assert.match(context(lu, p.racine), /`node \.githooks\/release-gesture\.mjs run` en appel de fond/);
  const etatLu = lu.state;
  const bon = etatLu.release_agreement;
  for (const mauvais of [
    { ...etatLu, activity: "BUILD", active_brief: ".gitignore" },
    { ...etatLu, release_agreement: { ...bon, digest: "court" } },
    { ...etatLu, release_agreement: { ...bon, source: "" } },
    { ...etatLu, release_agreement: { ...bon, autre: 1 } },
    { ...etatLu, release_agreement: { ...bon, pid: "12" } },
    { ...etatLu, release_agreement: null },
  ]) {
    assert.match(validateState(mauvais, p.racine).join(" ; "), /release_agreement : \{ version, digest/);
  }
  const suite = prepareTransition(lu, "EXPECTATION", { brief: "docs/projects/x.md", now: "2026-11-28T10:00:00Z" }, p.racine);
  assert.equal(suite.state?.release_agreement, undefined);
  ecrire(p.racine, ".drwil/state.json", "{");
  const refus = agreementFromPoll(p.racine, { version: bon.version, digest: bon.digest });
  assert.match(refus.message, /accord non enregistré/);
  assert.equal(readFileSync(etat(p), "utf8"), "{");
});

test("QUA-345 dans un projet en anglais, le rappel d'état dit l'accord enregistré et comment le reprendre", () => {
  const p = projet();
  poser(p, accordDe(p));
  ecrire(p.racine, ".drwil/ia-first.json", JSON.stringify({ lang: "en" }));
  assert.match(
    context(readState(p.racine), p.racine),
    /release agreement is recorded by the tool: v1\.1\.0 \([\s\S]*release-gesture\.mjs run`/,
  );
});

test("QUA-341 QUA-345 un arrêt efface l'accord et dit la cause ; une publication incomplète l'efface aussi", async () => {
  const rouge = projet({ mainCi: "CI rouge sur la branche" });
  poser(rouge, accordDe(rouge));
  const stop = await runAgreed(rouge.racine, rouge.deps);
  assert.equal(stop.code, 1);
  assert.match(stop.message, /rien n'est publié\. Cause : CI rouge sur la branche/);
  assert.equal(readAgreement(rouge.racine), null);
  assert.deepEqual(rouge.publications, []);

  const sans = projet({ publication: "sans release" });
  poser(sans, accordDe(sans));
  const incomplete = await runAgreed(sans.racine, sans.deps);
  assert.equal(incomplete.code, 3, incomplete.message);
  assert.match(incomplete.message, /PUBLICATION INCOMPLÈTE de v1\.1\.0 : tag posé sans release[\s\S]*rattrapage : gh release create/);
  assert.equal(readAgreement(sans.racine), null);

  const casse = projet();
  poser(casse, accordDe(casse));
  const inattendu = await runAgreed(casse.racine, {
    ...casse.deps,
    state: () => {
      throw new Error("lecture cassée");
    },
  });
  assert.equal(inattendu.code, 1);
  assert.match(inattendu.message, /rien n'est publié\. Cause : erreur inattendue : lecture cassée/);
  assert.equal(readAgreement(casse.racine), null);
});

test("QUA-345 une erreur après le début de la publication n'est jamais « rien n'est publié »", async () => {
  const p = projet();
  p.forge.release = () => {
    throw new Error("forge muette");
  };
  poser(p, accordDe(p));
  const r = await runAgreed(p.racine, p.deps);
  assert.equal(r.code, 3, r.message);
  assert.match(r.message, /PUBLICATION INCOMPLÈTE de v1\.1\.0 : erreur inattendue : forge muette/);
  assert.equal(readAgreement(p.racine), null);
});

test("QUA-345 une session qui reprend publie l'accord interrompu ; après un tag déjà posé, elle dit ce qui est publié", async () => {
  const avant = projet();
  poser(avant, { ...accordDe(avant), pid: pidMort() });
  const reprise = await runAgreed(avant.racine, avant.deps);
  assert.equal(reprise.code, 0, reprise.message);
  assert.deepEqual(avant.publications, ["v1.1.0"]);

  for (const [release, code, attendu] of [
    [null, 3, /PUBLICATION INCOMPLÈTE de v1\.1\.0 : tag posé sans release/],
    [{ tagName: "v1.1.0", isDraft: false, assets: [], url: "https://forge.example/r" }, 0, /✓ v1\.1\.0 publiée/],
  ]) {
    const p = projet();
    poser(p, { ...accordDe(p), pid: pidMort() });
    git(p.racine, "tag", "v1.1.0");
    git(p.racine, "push", "-q", "origin", "v1.1.0");
    p.forge.publiee = release;
    const r = await runAgreed(p.racine, p.deps);
    assert.equal(r.code, code, r.message);
    assert.match(r.message, attendu);
    assert.equal(/rien n'est publié/.test(r.message), false);
    assert.deepEqual(p.publications, []);
    assert.equal(readAgreement(p.racine), null);
  }

  const muet = projet();
  poser(muet, { ...accordDe(muet), pid: pidMort() });
  git(muet.racine, "remote", "set-url", "origin", join(muet.origine, "absent"));
  const inconnu = await runAgreed(muet.racine, muet.deps);
  assert.equal(inconnu.code, 3, inconnu.message);
  assert.match(inconnu.message, /état de la publication inconnu/);
});

test("QUA-345 une reprise qui s'arrête nomme la branche de release laissée, sans la toucher", async () => {
  const p = projet();
  const accord = accordDe(p);
  git(p.racine, "switch", "-q", "-c", "release/v1.1.0");
  poser(p, { ...accord, pid: pidMort() });
  const r = await runAgreed(p.racine, p.deps);
  assert.equal(r.code, 1, r.message);
  assert.match(r.message, /rien n'est publié[\s\S]*interrompue a laissé : release\/v1\.1\.0 \(branche courante : release\/v1\.1\.0\)/);
  assert.equal(git(p.racine, "rev-parse", "--abbrev-ref", "HEAD"), "release/v1.1.0");
  assert.equal(readAgreement(p.racine), null);

  const premiere = projet();
  git(premiere.racine, "branch", "release/v1.1.0");
  git(premiere.racine, "switch", "-q", "-c", "autre");
  poser(premiere, { ...accord, digest: accordDe(premiere).digest });
  assert.doesNotMatch((await runAgreed(premiere.racine, premiere.deps)).message, /interrompue/);
});

test("QUA-345 pendant une publication, rien ne remplace l'accord ni n'en lance une seconde ; le renoncement empêche le tag", async () => {
  const p = projet();
  const accord = accordDe(p);
  poser(p, { ...accord, pid: process.pid });
  for (const r of [await runAgreed(p.racine, p.deps), releasePoll(p.racine), agreementFromPoll(p.racine, accord)]) {
    assert.equal(r.code, 1);
    assert.match(r.message, /une publication de v1\.1\.0 est en cours/);
  }
  assert.match((await agreeAtTerminal(p.racine, { tty: true, ask: async () => "v1.1.0" })).message, /est en cours/);
  assert.equal(readAgreement(p.racine).pid, process.pid);
  assert.match(cancel(p.racine).message, /la publication en cours ne posera pas de tag/);
  assert.equal(readAgreement(p.racine), null);

  const enCours = projet();
  poser(enCours, accordDe(enCours));
  enCours.forge.waitMainCi = async () => {
    cancel(enCours.racine);
    return null;
  };
  const r = await runAgreed(enCours.racine, enCours.deps);
  assert.equal(r.code, 1, r.message);
  assert.match(r.message, /rien n'est publié[\s\S]*accord annulé pendant la publication/);
  assert.deepEqual(enCours.publications, []);
  assert.deepEqual(enCours.tags(), ["v1.0.0"]);
});

// Exécution autorisée par le demandeur le 2026-11-28, sur une copie dans un projet temporaire seulement : le routeur
// se situe d'après son propre dossier, l'état de ce dépôt n'est jamais touché.
test("QUA-344 le routeur des sondages de Claude Code transmet le sondage `drwil-release` à la lecture de l'accord", () => {
  const p = projet();
  cpSync(join(ICI, "..", ".claude", "hooks"), join(p.racine, ".claude", "hooks"), { recursive: true });
  // Comme `.githooks/` : la copie n'est pas un changement à publier du projet temporaire.
  ecrire(p.racine, ".git/info/exclude", ".claude/\n");
  const router = (evenement) =>
    spawnSync(process.execPath, [join(p.racine, ".claude", "hooks", "prompt-hook.mjs")], {
      cwd: p.racine,
      encoding: "utf8",
      input: JSON.stringify(evenement),
    });
  const s = sondage(p);
  const avant = router(s.avant);
  assert.equal(avant.status, 0, avant.stderr);
  assert.equal(readAgreement(p.racine), null);
  const apres = router(s.apres());
  assert.equal(apres.status, 0, apres.stderr);
  assert.match(apres.stdout, /accord de release enregistré pour v1\.1\.0/);
  assert.equal(readAgreement(p.racine).version, "v1.1.0");
});

test("QUA-345 la commande cancel efface l'accord, et le dit quand il n'y en a pas", async () => {
  const p = projet();
  poser(p, accordDe(p));
  const sorties = [];
  const deps = { log: (m) => sorties.push(m), error: (m) => sorties.push(m) };
  assert.equal(await command(p.racine, ["cancel"], deps), 0);
  assert.equal(await command(p.racine, ["cancel"], deps), 1);
  assert.deepEqual(sorties, ["accord de release de v1.1.0 annulé", "aucun accord de release enregistré"]);
  assert.ok(readdirSync(join(p.racine, ".drwil")).includes("state.json"));
});

test("QUA-386 : une release au contenu trop long pour une question est refusée avec la voie du terminal ; Copilot CLI en lit encore la préparation", async () => {
  const p = projet();
  for (let i = 0; i < 25; i += 1) git(p.racine, "commit", "-q", "--allow-empty", "-m", `feat: une nouveauté ${i} ${"mot ".repeat(20)}`);
  git(p.racine, "push", "-q", "origin", "master");
  const sorties = [];
  const erreurs = [];
  assert.equal(await command(p.racine, ["poll"], { log: (m) => sorties.push(m), error: (m) => erreurs.push(m) }), 1);
  assert.match(erreurs.join(), /trop long pour Claude Code : \d{4} caractères, 1800 au plus.*node \.githooks\/release-gesture\.mjs agree/);
  assert.equal(JSON.parse(sorties.join()).questions[0].header, "drwil-release");
});

// La ligne de commande des tests ci-dessus joue une copie des scripts : ceux-ci jouent les originaux.
test("QUA-344 les sous-commandes : poll montre le sondage ou la cause, run sans accord échoue, un argument de trop est refusé", async () => {
  const p = projet();
  const sorties = [];
  const deps = { log: (m) => sorties.push(m), error: (m) => sorties.push(m) };
  assert.equal(await command(p.racine, ["poll"], deps), 0);
  assert.equal(JSON.parse(sorties.at(-1)).questions[0].header, "drwil-release");
  assert.equal(await command(p.racine, ["run"], deps), 1);
  assert.match(sorties.at(-1), /aucun accord humain enregistré/);
  assert.equal(await command(p.racine, ["agree", "v1.1.0"], deps), 2);
  assert.match(sorties.at(-1), /utilisation/);
  ecrire(p.racine, "x.js", "x");
  assert.equal(await command(p.racine, ["poll"], deps), 1);
  assert.match(sorties.at(-1), /release impossible/);
  const horsDepot = spawnSync(process.execPath, [join(ICI, "release-gesture.mjs"), "cancel"], { cwd: tmp(), encoding: "utf8" });
  assert.equal(horsDepot.status, 1, horsDepot.stderr);
  const ici = spawnSync(process.execPath, [join(ICI, "release-gesture.mjs"), "cancel"], { cwd: p.racine, encoding: "utf8" });
  assert.match(ici.stderr, /aucun accord de release enregistré/);
});

test("QUA-344 au terminal, la commande agree pose la question à l'humain et refuse toute autre saisie", async () => {
  const p = projet();
  const sorties = [];
  const [entree, ecrit] = [Object.getOwnPropertyDescriptor(process, "stdin"), process.stdout.write];
  const saisie = new PassThrough();
  Object.defineProperty(process, "stdin", { configurable: true, value: saisie });
  // La question posée s'écrit sur la sortie : elle y est lue, et la saisie ne vient qu'après elle.
  let question = "";
  process.stdout.write = (morceau, ...reste) => {
    if (!String(morceau).includes("Taper v1.1.0")) return ecrit.call(process.stdout, morceau, ...reste);
    question = String(morceau);
    setImmediate(() => saisie.write("oui\n"));
    return true;
  };
  try {
    const deps = { tty: true, log: () => {}, error: (m) => sorties.push(m) };
    assert.equal(await command(p.racine, ["agree"], deps), 1);
  } finally {
    process.stdout.write = ecrit;
    Object.defineProperty(process, "stdin", entree);
  }
  assert.match(question, /Taper v1\.1\.0 pour publier/);
  assert.match(sorties.at(-1), /refus choisi par l'humain/);
  assert.equal(readAgreement(p.racine), null);
});

// Les deux tests qui suivent sont autorisés par le demandeur le 2026-11-28 : sur un projet temporaire seulement, et
// ils n'attendent que des refus.
test("QUA-344 la commande agree reconnaît seule le terminal interactif ; une saisie autre que la version y est refusée", async () => {
  const p = projet();
  const sorties = [];
  const [entree, ecrit] = [Object.getOwnPropertyDescriptor(process, "stdin"), process.stdout.write];
  const sortieTty = Object.getOwnPropertyDescriptor(process.stdout, "isTTY");
  const saisie = Object.assign(new PassThrough(), { isTTY: true });
  Object.defineProperty(process, "stdin", { configurable: true, value: saisie });
  Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: true });
  let question = "";
  process.stdout.write = (morceau, ...reste) => {
    if (!String(morceau).includes("Taper v1.1.0")) return ecrit.call(process.stdout, morceau, ...reste);
    question = String(morceau);
    setImmediate(() => saisie.write("oui\n"));
    return true;
  };
  try {
    assert.equal(await command(p.racine, ["agree"], { log: () => {}, error: (m) => sorties.push(m) }), 1);
  } finally {
    process.stdout.write = ecrit;
    if (sortieTty) Object.defineProperty(process.stdout, "isTTY", sortieTty);
    else delete process.stdout.isTTY;
    Object.defineProperty(process, "stdin", entree);
  }
  assert.match(question, /Taper v1\.1\.0 pour publier/);
  assert.match(sorties.at(-1), /refus choisi par l'humain/);
  assert.equal(readAgreement(p.racine), null);
  assert.equal(existsSync(etat(p)), false);
});

test("QUA-344 sur un état illisible, aucun accord n'est enregistré, par le sondage comme au terminal", async () => {
  const p = projet();
  const { version, digest } = accordDe(p);
  ecrire(p.racine, ".drwil/state.json", "{");
  // La préparation est menée jusqu'au bout, pour que le refus vienne de l'enregistrement lui-même.
  const deps = { state: () => ({ state: { activity: "SCOPING" }, problems: [] }) };
  const sondageRefuse = agreementFromPoll(p.racine, { version, digest }, deps);
  assert.equal(sondageRefuse.code, 1);
  assert.match(sondageRefuse.message, /accord non enregistré/);
  const terminal = await agreeAtTerminal(p.racine, { ...p.deps, ...deps, tty: true, ask: async () => version, log: () => {} });
  assert.equal(terminal.code, 1);
  assert.match(terminal.message, /accord non enregistré/);
  assert.equal(readFileSync(etat(p), "utf8"), "{");
  assert.deepEqual(p.publications, []);
  assert.deepEqual(p.tags(), ["v1.0.0"]);
});

test("QUA-344 une release devenue impossible, ou une activité qui change pendant la question, ne donne aucun accord", async () => {
  const change = projet();
  const pendant = await agreeAtTerminal(change.racine, {
    ...change.deps,
    tty: true,
    log: () => {},
    ask: async () => {
      ecrire(change.racine, "docs/projects/x.md", "# x\n");
      const state = { version: 1, activity: "BUILD", active_brief: "docs/projects/x.md", active_request: null, since: null };
      ecrire(change.racine, ".drwil/state.json", JSON.stringify(state));
      return "v1.1.0";
    },
  });
  assert.equal(pendant.code, 1);
  assert.match(pendant.message, /accord non enregistré.*BUILD/);
  assert.equal(readAgreement(change.racine), null);
  assert.deepEqual(change.publications, []);

  const sale = projet();
  const accord = accordDe(sale);
  ecrire(sale.racine, "x.js", "x");
  for (const r of [
    agreementFromPoll(sale.racine, accord),
    await agreeAtTerminal(sale.racine, { ...sale.deps, tty: true, ask: async () => accord.version }),
  ]) {
    assert.equal(r.code, 1);
    assert.match(r.message, /release impossible/);
  }
  assert.equal(existsSync(etat(sale)), false);
});

test("QUA-345 une reprise sans branche de release laissée n'en nomme aucune ; une branche suffixée est nommée", async () => {
  const perime = "0".repeat(64);
  const sans = projet();
  poser(sans, { ...accordDe(sans), digest: perime, pid: pidMort() });
  const rien = await runAgreed(sans.racine, sans.deps);
  assert.match(rien.message, /le contenu à publier n'est plus celui annoncé/);
  assert.doesNotMatch(rien.message, /interrompue/);
  const suffixee = projet();
  git(suffixee.racine, "branch", "release/v1.1.0-2");
  poser(suffixee, { ...accordDe(suffixee), digest: perime, pid: pidMort() });
  assert.match((await runAgreed(suffixee.racine, suffixee.deps)).message, /interrompue a laissé : release\/v1\.1\.0-2 /);
});

test("QUA-344 QUA-341 session cloud, GraphQL refusé : aucune question posée, aucun accord enregistré, l'accord ancien rendu", async () => {
  const p = projet();
  const { data } = releasePoll(p.racine);
  const gh = (a) =>
    a[0] === "api"
      ? { status: 0, stdout: '{"html_url":"https://github.com/o/r"}', stderr: "" }
      : { status: 1, stdout: "", stderr: "HTTP 403: GitHub GraphQL is not available from Claude Code sessions" };
  const refus =
    /GitHub refuse GraphQL à cette session[\s\S]*https:\/\/github\.com\/o\/r\/releases\/new\?tag=v1\.1\.0&target=master&title=v1\.1\.0$/;
  process.env.CLAUDE_CODE_REMOTE = "true";
  const sondage = releasePoll(p.racine, { gh });
  assert.equal(sondage.code, 1);
  assert.equal(sondage.poll, undefined);
  assert.match(sondage.message, refus);
  const ask = () => assert.fail("question posée");
  assert.match((await agreeAtTerminal(p.racine, { tty: true, ask, gh, log: ask })).message, refus);
  assert.match(agreementFromPoll(p.racine, data, { gh }).message, refus);
  assert.equal(readAgreement(p.racine), null);
  // L'accord donné avant, ailleurs : le lancement le refuse et l'efface, sans rien publier.
  delete process.env.CLAUDE_CODE_REMOTE;
  assert.equal(agreementFromPoll(p.racine, data).code, 0);
  process.env.CLAUDE_CODE_REMOTE = "true";
  const r = await runAgreed(p.racine, { ...p.deps, gh });
  assert.equal(r.code, 1);
  assert.match(r.message, refus);
  assert.deepEqual(p.publications, []);
  assert.deepEqual(p.tags(), ["v1.0.0"]);
  assert.equal(readAgreement(p.racine), null);
});
