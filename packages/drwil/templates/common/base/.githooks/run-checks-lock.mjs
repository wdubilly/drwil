// One pass of checks at a time in a folder (QUA-396), whoever launches it: run-checks (by hand, at commit, at push, in CI) or `drwil verify`.
// Two passes share the results folder, the verdict files and the build output: together, each made the other fail.
// The pass holds a lock file naming a local socket it listens on (a named pipe on Windows). The system closes that socket when the process
// dies, however it dies, and answers for a process that is busy: that is what tells a live pass from a dead one, never a process number
// alone (given again after a restart) nor an age (a machine that slept).
import { randomBytes } from "node:crypto";
import { linkSync, mkdirSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, writeFileSync, writeSync } from "node:fs";
import { connect, createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

const RESULTS = join(".drwil", "evidence", "passe");
export const LOCK = join(".drwil", "evidence", "passe.lock");
// Given to the commands a pass launches: a pass they launch in this same folder is part of it.
const INSIDE = "DRWIL_PASS_LOCK";
const TRIES = 100;
// Only without a socket to ask (refused by a sandbox): a process number older than this is no longer believed.
const OLDEST_MS = 6 * 3600_000;

const TEXTS = {
  fr: ({ at, pid }) =>
    `une autre passe de contrôles tourne déjà dans ce dossier (processus ${pid}, depuis ${at}) : rien n'est joué ici, et rien de la première n'est touché. Attendre sa fin, puis relancer la même commande.`,
  en: ({ at, pid }) =>
    `another pass of checks is already running in this folder (process ${pid}, since ${at}): nothing is run here, and nothing of the first one is touched. Wait for its end, then run the same command again.`,
};

/** Where pass `id` listens. A socket path holds about 100 characters: a long temporary folder gives way to `/tmp`. */
export const socketPath = (id, platform = process.platform, temp = tmpdir()) =>
  platform === "win32" ? `\\\\.\\pipe\\drwil-pass-${id}` : join(temp.length > 60 ? "/tmp" : temp, `drwil-pass-${id}.sock`);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const remove = (path) => {
  try {
    rmSync(path, { recursive: true, force: true });
  } catch {}
};

/** The server of this pass, which never keeps the process alive; null if the system refuses it. */
const listen = (path) =>
  new Promise((resolve) => {
    const server = createServer((client) => client.destroy());
    server.on("error", () => resolve(null));
    server.listen(path, () => resolve(server.unref()));
  });

/** The lock on disk: null without one, `{ text }` alone while its owner is still writing it. */
function readLock(file) {
  let text;
  try {
    text = readFileSync(file, "utf8");
    return { ...JSON.parse(text), text };
  } catch {
    return text === undefined ? null : { text };
  }
}

/** Without an answer of the socket: the process still exists, is another one, and the lock is recent. */
function running({ pid, at }) {
  if (pid === process.pid || !(Math.abs(Date.now() - Date.parse(at)) < OLDEST_MS)) return false;
  try {
    return process.kill(pid, 0);
  } catch (e) {
    return e.code === "EPERM";
  }
}

/** Is the pass holding this lock alive? No answer in time is a busy pass, not a dead one. */
const alive = (held) =>
  new Promise((resolve) => {
    if (!held.socket) return resolve(running(held));
    const client = connect(held.socket);
    const end = (error) => {
      client.destroy();
      resolve(!error || (!["ENOENT", "ECONNREFUSED"].includes(error.code) && running(held)));
    };
    client.setTimeout(3000);
    for (const event of ["connect", "timeout", "error"]) client.on(event, end);
  });

/** Takes away the lock of a dead pass; another pass's, put there meanwhile, is given back. */
export function discard(file, dead) {
  const aside = `${file}.${randomBytes(8).toString("hex")}`;
  try {
    renameSync(file, aside);
    if (readFileSync(aside, "utf8") !== dead.text) linkSync(aside, file);
    else if (/^drwil-pass-[0-9a-f]{16}\.sock$/.test(basename(dead.socket ?? ""))) remove(dead.socket);
  } catch {}
  remove(aside);
}

/**
 * Takes the folder for a pass, after `checks()` gave it its DRWIL_PASS_ID: `{ release }`, or `{ busy }`, the message to show, when another
 * one is running. `release` (called at the end of the process at the latest) removes what this pass shared and the folders it created, if
 * empty, and only that. A lock that can neither be taken nor read never stops the checks.
 */
export async function takePass(root, lang, env = process.env) {
  const file = join(root, LOCK);
  const id = randomBytes(8).toString("hex");
  const shared = join(root, RESULTS, env.DRWIL_PASS_ID || id);
  const outer = env[INSIDE];
  // The folders this pass created itself: a verification that writes nothing must leave nothing.
  const made = [];
  let server;
  let mine = false;
  const release = () => {
    process.off("exit", release);
    remove(shared);
    server?.close();
    if (mine) {
      mine = false;
      if (outer) env[INSIDE] = outer;
      else delete env[INSIDE];
      remove(file);
    }
    // Only the empty ones go: the system refuses the others, another pass's lock included.
    for (const dir of made.splice(0).reverse()) {
      try {
        rmdirSync(dir);
      } catch {}
    }
  };
  process.on("exit", release);
  for (let n = 0; n < TRIES && !mine; n++) {
    const held = readLock(file);
    if (held?.id && held.id === outer) return { release };
    // Created, not written yet; still so after a second, its owner died there.
    if (held && !held.id && n < TRIES / 2) await sleep(20);
    else if (held && (await alive(held))) {
      release();
      return { busy: TEXTS[lang === "en" ? "en" : "fr"](held) };
    } else if (held) discard(file, held);
    else {
      const socket = socketPath(id);
      server ??= await listen(socket);
      for (const dir of [dirname(dirname(file)), dirname(file)]) {
        try {
          mkdirSync(dir);
          made.push(dir);
        } catch {}
      }
      // Another pass may take the folder away in between: the next try makes it again.
      try {
        writeFileSync(file, JSON.stringify({ id, pid: process.pid, at: new Date().toISOString(), socket: server && socket }), {
          flag: "wx",
        });
        mine = true;
      } catch {}
    }
  }
  if (!mine) return { release };
  env[INSIDE] = id;
  // No other pass runs here: what the killed ones left goes.
  try {
    for (const d of readdirSync(join(root, RESULTS))) remove(join(root, RESULTS, d));
  } catch {}
  return { release };
}

/** The same for run-checks: refuses at once, in clear, while another pass runs; gives the folder back when the process ends. */
export async function enterPass(root, lang) {
  const { busy } = await takePass(root, lang);
  if (!busy) return;
  writeSync(1, `[ia-first] ✗ ${busy}\n`);
  process.exit(1);
}
