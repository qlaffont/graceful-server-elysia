import { Elysia } from 'elysia';

import { pluginGracefulServer, setServerIsReady } from '../../src';

export const app = new Elysia()
  .use(pluginGracefulServer())
  .post('/set-ready', () => {
    setServerIsReady();

    return 'done';
  });

export const customApp = (
  options: Omit<
    NonNullable<Parameters<typeof pluginGracefulServer>[0]>,
    'livenessEndpoint' | 'readinessEndpoint'
  > = {},
) => {
  const defaultOptions = {
    livenessEndpoint: '/custom-live' as const,
    readinessEndpoint: '/custom-ready' as const,
    serverIsReadyOnStart: false,
    closePromises: [],
    onStart: () => {},
    onReady: async () => {},
    onShuttingDown: async () => {},
    onShutdown: async () => {},
  };

  return new Elysia()
    .use(pluginGracefulServer({ ...defaultOptions, ...options }))
    .post('/set-ready', () => {
      setServerIsReady();

      return 'done';
    });
};
