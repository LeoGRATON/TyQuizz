// Partie en ligne depuis ce PC : build du site, API, serveur preview et tunnel ngrok dans un seul terminal.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadEnv } from 'vite';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const env = loadEnv('production', root, '');
const domain = env.NGROK_DOMAIN?.trim();

// Un terminal ouvert avant l'installation de ngrok ne voit pas le nouveau PATH :
// on cherche alors l'exécutable installé par winget.
function findNgrok() {
  if (env.NGROK_PATH) return env.NGROK_PATH;
  if (spawnSync('ngrok', ['version']).status === 0) return 'ngrok';
  const packages = join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet', 'Packages');
  const folder = existsSync(packages) ? readdirSync(packages).find(name => name.startsWith('Ngrok.Ngrok')) : undefined;
  const exe = folder && join(packages, folder, 'ngrok.exe');
  if (exe && existsSync(exe)) return exe;
  console.error('ngrok introuvable : installe-le (winget install Ngrok.Ngrok) ou renseigne NGROK_PATH dans .env.');
  process.exit(1);
}
const ngrok = findNgrok();

console.log('Construction du site…');
if (spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: true }).status !== 0) {
  console.error('Le build a échoué : rien n’a été lancé.');
  process.exit(1);
}
if (!domain) console.warn('NGROK_DOMAIN absent du .env : ngrok utilisera une adresse temporaire, à autoriser dans Firebase.');

const commands = [
  ['API', process.execPath, join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs'), 'apps/api/server.ts'],
  ['Web', process.execPath, join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'],
  ['ngrok', ngrok, 'http', '4173', ...(domain ? ['--url=' + domain] : []), '--log=stdout', '--log-level=warn'],
];
const children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}

for (const [name, bin, ...args] of commands) {
  const child = spawn(bin, args, { cwd: root, stdio: 'inherit' });
  children.push(child);
  child.on('error', error => {
    console.error(`${name} : ${error.message}`);
    stop(1);
  });
  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(`${name} s'est arrêté (${signal ?? code}).`);
      stop(code || 1);
    }
  });
}

console.log(domain ? `\nTyQuizz en ligne : https://${domain}  (Ctrl+C pour tout arrêter)\n` : '\nAdresse publique : voir https://dashboard.ngrok.com/endpoints  (Ctrl+C pour tout arrêter)\n');
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
