#!/usr/bin/env node

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { createServer } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.POMODORO_PORT) || 5173;

const clickableLink = (url) => {
  if (!process.stdout.isTTY || process.env.TERM === 'dumb') return url;
  const escape = String.fromCharCode(27);
  return `${escape}]8;;${url}${escape}\\${url}${escape}]8;;${escape}\\`;
};

const openBrowser = (url) => {
  const command =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'cmd'
        : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  const browser = spawn(command, args, { stdio: 'ignore' });

  browser.on('error', () => {
    console.log(`Откройте приложение вручную: ${url}`);
  });
  browser.unref();
};

try {
  const server = await createServer({
    root,
    clearScreen: false,
    server: {
      host: '127.0.0.1',
      port,
    },
  });

  await server.listen();

  const url = server.resolvedUrls?.local[0];
  if (!url) throw new Error('Не удалось определить адрес приложения');

  console.log(`\nОткрыть приложение: ${clickableLink(url)}`);
  if (process.env.POMODORO_NO_OPEN !== '1') openBrowser(url);
  console.log('Для остановки нажмите Ctrl+C.\n');

  let isStopping = false;
  const stop = async () => {
    if (isStopping) return;
    isStopping = true;
    await server.close();
    process.exit(0);
  };

  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
} catch (error) {
  console.error('Не удалось запустить приложение.', error);
  process.exitCode = 1;
}
