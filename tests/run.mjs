import { spawn } from 'node:child_process';
import { preview } from 'vite';

const server = await preview({ build: { outDir: 'shots/preview' }, preview: { host: '127.0.0.1', port: 0 } });
try {
  const address = server.httpServer.address();
  const runner = spawn(process.execPath, ['node_modules/playwright/cli.js', 'test', ...process.argv.slice(2)], {
    env: { ...process.env, SIM_TEST_URL: 'http://127.0.0.1:' + address.port },
    stdio: 'inherit',
  });
  process.exitCode = await new Promise((resolve, reject) => {
    runner.on('error', reject);
    runner.on('exit', (code) => resolve(code ?? 1));
  });
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
