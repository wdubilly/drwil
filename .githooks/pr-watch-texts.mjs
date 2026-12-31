// Messages of pr-watch.mjs (QUA-100, QUA-251, QUA-262), in French and in English, and their choice by the project's language.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const TEXTS = {
  fr: {
    notRun: "[pr-watch] suivi non exécuté : {0}",
    noGh: "gh injoignable ou non connecté (gh auth login), ou aucune PR pour cette branche",
    noGlab: "glab injoignable ou non connecté (glab auth login), ou aucune MR pour cette branche",
    pr: "PR #{0}",
    mr: "MR !{0}",
    noChecks: "aucun contrôle de CI sur la {0} après {1} min d'attente",
    timeout: "délai de {0} min dépassé sur la {1}",
    running: " — en cours : {0}",
    queued: " — en file d'attente, jamais démarrés : {0} (aucune relance automatique)",
    stale: " — sa tête ({0}) n'est pas le commit local {1}",
    staleWaiting: "[pr-watch] {0} : tête de la PR {1}, commit local {2} — attente de la CI du commit local…",
    graceWaiting: "[pr-watch] {0} : CI de la PR pas encore inscrite, attente (délai de grâce de {1} min)…",
    merged: "[pr-watch] {0} fusionnée.",
    closed: "[pr-watch] {0} fermée sans fusion.",
    green: "[pr-watch] {0} : CI verte ({1} contrôle(s)).",
    red: "[pr-watch] {0} : CI rouge — en échec : {1}. Corriger la cause, jamais contourner (QUA-019).",
    waiting: "[pr-watch] {0} : {1} contrôle(s) en cours…",
    autoWaiting: "[pr-watch] {0} : CI verte, fusion automatique programmée — attente de la fusion…",
    autoPending: " — CI verte, fusion programmée pas encore vue dans la branche principale{0}",
    noFetch: " (git fetch en échec)",
    ciProven: " Contrôles confiés à la CI joués par cette CI : {0}.",
    ciUnproven: "\n[pr-watch] contrôles confiés à la CI non prouvés ({0}) : la clôture n'est pas acquise, le chantier reste en CLOSING.",
    mrMerged: "[pr-watch] CI de la MR à la fusion : {0} ; CI de la branche principale non suivie hors GitHub, à vérifier à la main.",
    states: { green: "verte", red: "rouge", pending: "en cours", none: "absente" },
    mainWaiting: "[pr-watch] CI de la branche principale en cours sur le commit de fusion {0}…",
    mainGreen:
      "[pr-watch] CI de la branche principale verte sur le commit de fusion {0}, aucune issue « CI broken on the main branch » ouverte : preuve écrite ({1}) ; la file peut lancer la suivante (`node .githooks/state.mjs next`).",
    mainRed:
      "[pr-watch] CI de la branche principale ROUGE sur le commit de fusion {0} ({1}) : ne pas lancer la suivante ; s'arrêter et le dire — la correction est un nouveau chantier, jamais un contournement (QUA-019).",
    mainIssue:
      "[pr-watch] issue #{0} ouverte (« {1} ») : la branche principale est signalée cassée ; ne pas lancer la suivante avant sa correction et la fermeture de l'issue — s'arrêter et le dire.",
    mainTimeout:
      "[pr-watch] CI de la branche principale encore en cours sur le commit de fusion {0} au délai : aucune preuve écrite ; relancer `node .githooks/pr-watch.mjs {1}`.",
    mainNotRun: "[pr-watch] CI de la branche principale non suivie : {0} ; aucune preuve écrite.",
    noMergeCommit: "commit de fusion inconnu (`gh pr view --json mergeCommit`)",
    proofFailed: "preuve non écrite ({0})",
    held: "[pr-watch] {0} : CI verte, mais la fusion ne se fait pas :",
    heldEnd:
      "[pr-watch] suivi arrêté : rien n'a été relancé, résolu ni fusionné. Une fois réglé, suivre de nouveau : node .githooks/pr-watch.mjs {0}",
    causes: {
      cancelled:
        "la fusion automatique n'est plus programmée : désactivée pendant l'attente. La relancer : node .githooks/merge-auto.mjs {0}",
      thread:
        "fil de discussion non résolu{1}. Le lire, corriger la cause (chantier en CLOSING : node .githooks/state.mjs reopen), puis résoudre le fil sur la forge",
      approval: "approbation manquante. Demander la relecture attendue sur la forge",
      behind: "branche en retard sur la branche principale. La mettre à jour : node .githooks/merge-auto.mjs {0}",
      conflict: "branche en conflit avec la branche principale. Résoudre le conflit dans la branche, puis pousser",
      check: "contrôle exigé absent{1}. Voir sur la forge pourquoi il n'est pas passé sur ce commit",
      unread: "retenue, cause non lue{1}. Ouvrir la page de la demande de fusion : la forge y dit ce qu'elle attend",
    },
    notScheduled:
      "\n[pr-watch] fusion automatique non programmée : elle ne se fera pas seule. La programmer : node .githooks/merge-auto.mjs {0}",
  },
  en: {
    notRun: "[pr-watch] follow-up not run: {0}",
    noGh: "gh unreachable or not logged in (gh auth login), or no PR for this branch",
    noGlab: "glab unreachable or not logged in (glab auth login), or no MR for this branch",
    pr: "PR #{0}",
    mr: "MR !{0}",
    noChecks: "no CI check on {0} after waiting {1} min",
    timeout: "{0} min limit reached on {1}",
    running: " — running: {0}",
    queued: " — queued, never started: {0} (no automatic restart)",
    stale: " — its head ({0}) is not the local commit {1}",
    staleWaiting: "[pr-watch] {0}: PR head {1}, local commit {2} — waiting for the local commit's CI…",
    graceWaiting: "[pr-watch] {0}: the PR's CI is not registered yet, waiting (grace period of {1} min)…",
    merged: "[pr-watch] {0} merged.",
    closed: "[pr-watch] {0} closed without merge.",
    green: "[pr-watch] {0}: CI green ({1} check(s)).",
    red: "[pr-watch] {0}: CI red — failing: {1}. Fix the cause, never bypass (QUA-019).",
    waiting: "[pr-watch] {0}: {1} check(s) running…",
    autoWaiting: "[pr-watch] {0}: CI green, automatic merge scheduled — waiting for the merge…",
    autoPending: " — CI green, scheduled merge not seen in the main branch yet{0}",
    noFetch: " (git fetch failed)",
    ciProven: " Checks left to CI played by this CI: {0}.",
    ciUnproven: "\n[pr-watch] checks left to CI not proven ({0}): the closing is not acquired, the workstream stays in CLOSING.",
    mrMerged: "[pr-watch] MR CI at the merge: {0}; main branch CI not followed outside GitHub, to check by hand.",
    states: { green: "green", red: "red", pending: "running", none: "missing" },
    mainWaiting: "[pr-watch] main branch CI running on merge commit {0}…",
    mainGreen:
      "[pr-watch] main branch CI green on merge commit {0}, no « CI broken on the main branch » issue open: proof written ({1}); the queue may start the next one (`node .githooks/state.mjs next`).",
    mainRed:
      "[pr-watch] main branch CI RED on merge commit {0} ({1}): do not start the next one; stop and say so — the fix is a new workstream, never a bypass (QUA-019).",
    mainIssue:
      "[pr-watch] issue #{0} open (« {1} »): the main branch is reported broken; do not start the next one before it is fixed and the issue closed — stop and say so.",
    mainTimeout:
      "[pr-watch] main branch CI still running on merge commit {0} at the time limit: no proof written; run `node .githooks/pr-watch.mjs {1}` again.",
    mainNotRun: "[pr-watch] main branch CI not followed: {0}; no proof written.",
    noMergeCommit: "merge commit unknown (`gh pr view --json mergeCommit`)",
    proofFailed: "proof not written ({0})",
    held: "[pr-watch] {0}: CI green, but the merge does not happen:",
    heldEnd:
      "[pr-watch] follow-up stopped: nothing was scheduled, resolved or merged. Once settled, follow again: node .githooks/pr-watch.mjs {0}",
    causes: {
      cancelled:
        "the automatic merge is no longer scheduled: disabled during the wait. Schedule it again: node .githooks/merge-auto.mjs {0}",
      thread:
        "unresolved discussion thread{1}. Read it, fix the cause (workstream in CLOSING: node .githooks/state.mjs reopen), then resolve the thread on the forge",
      approval: "missing approval. Ask for the expected review on the forge",
      behind: "branch behind the main branch. Update it: node .githooks/merge-auto.mjs {0}",
      conflict: "branch in conflict with the main branch. Resolve the conflict in the branch, then push",
      check: "required check missing{1}. See on the forge why it did not pass on this commit",
      unread: "held, cause not read{1}. Open the page of the merge request: the forge says there what it waits for",
    },
    notScheduled:
      "\n[pr-watch] automatic merge not scheduled: it will not happen by itself. Schedule it: node .githooks/merge-auto.mjs {0}",
  },
};

/** `message` with its `{0}`, `{1}`… replaced by `values`. */
export const fill = (message, ...values) => message.replace(/\{(\d)\}/g, (_, i) => values[i]);

/** Messages in the project's language (French by default). */
export function texts(root = process.cwd()) {
  let lang = "fr";
  try {
    lang = JSON.parse(readFileSync(join(root, ".drwil", "ia-first.json"), "utf8")).lang === "en" ? "en" : "fr";
  } catch {}
  return TEXTS[lang];
}
