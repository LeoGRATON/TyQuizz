import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const commands = [
  ['API', join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs'), 'apps/api/server.ts'],
  ['Web', join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1'],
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
