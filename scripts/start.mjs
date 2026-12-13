// Démarrage en production (Docker / Coolify) : met à jour les banques de questions,
// puis lance l'API (127.0.0.1:3100) et le site construit (port 4173, qui relaie /api vers l'API).
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const tsx = join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const vite = join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const port = process.env.PORT || '4173';

// Le seed est idempotent : il ajoute les nouvelles questions des fichiers JSON à chaque déploiement.
console.log('Mise à jour des banques de questions…');
if (spawnSync(process.execPath, [tsx, 'scripts/seed.ts'], { cwd: root, stdio: 'inherit' }).status !== 0) {
  console.error('Le seed a échoué : vérifie DATABASE_URL.');
  process.exit(1);
}

const commands = [
  ['API', tsx, 'apps/api/server.ts'],
  ['Web', vite, 'preview', '--host', '0.0.0.0', '--port', port, '--strictPort'],
];
const children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
  process.exitCode = code;
}

for (const [name, bin, ...args] of commands) {
  const child = spawn(process.execPath, [bin, ...args], { cwd: root, stdio: 'inherit' });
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

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
