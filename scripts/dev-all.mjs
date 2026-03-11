import { spawn } from 'node:child_process';

const commands = [
  { name: 'frontend', cmd: 'npm run dev:frontend' },
  { name: 'backend', cmd: 'npm run dev:backend' },
];

let shuttingDown = false;
const children = [];

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGINT');
    }
  }

  setTimeout(() => process.exit(exitCode), 150);
}

for (const item of commands) {
  const child = spawn(item.cmd, {
    cwd: process.cwd(),
    shell: true,
    stdio: 'inherit',
  });

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    if (code !== 0) {
      console.error(`[dev:all] ${item.name} exited with code ${code}.`);
      shutdown(code ?? 1);
      return;
    }

    if (signal) {
      console.error(`[dev:all] ${item.name} stopped by signal ${signal}.`);
    }
    shutdown(0);
  });

  children.push(child);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
