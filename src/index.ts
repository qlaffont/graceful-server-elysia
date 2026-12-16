import { EventEmitter } from 'node:events';

import { Elysia, t } from 'elysia';

declare global {
  // eslint-disable-next-line no-var
  var gracefulServerIsReady: boolean;
  // eslint-disable-next-line no-var
  var gracefulServerEventEmitter: EventEmitter;
}

interface PluginGracefulServer<
  Live extends string = string,
  Ready extends string = string,
> {
  serverIsReadyOnStart?: boolean;
  livenessEndpoint?: Live;
  readinessEndpoint?: Ready;
  closePromises?: Promise<void>[];
  onStart?: () => Promise<void> | void;
  onReady?: () => Promise<void> | void;
  onShuttingDown?: () => Promise<void> | void;
  onShutdown?: () => Promise<void> | void;
}

// Elysia 2 only types routes whose path is a literal, hence the generics
export const pluginGracefulServer = <
  const Live extends string = '/live',
  const Ready extends string = '/ready',
>(
  userConfig: PluginGracefulServer<Live, Ready> = {},
) => {
  global.gracefulServerEventEmitter = new EventEmitter();

  const defaultConfig: Required<PluginGracefulServer<Live, Ready>> = {
    livenessEndpoint: '/live' as Live,
    readinessEndpoint: '/ready' as Ready,
    serverIsReadyOnStart: false,
    closePromises: [],
    onStart: () => {},
    onReady: async () => {},
    onShuttingDown: async () => {},
    onShutdown: async () => {},
  };

  const config = { ...defaultConfig, ...userConfig };

  global.gracefulServerEventEmitter.once('ready', () => {
    config.onReady();
  });

  return new Elysia()
    .state('startedSince', Date.now())

    .get(
      config.readinessEndpoint,
      {
        response: {
          500: t.Any(),
          200: t.Object({
            status: t.String(),
          }),
        },
      },
      () => {
        if (global.gracefulServerIsReady) {
          return {
            status: 'ready',
          };
        }

        return new Response('Internal Server Error', { status: 500 });
      },
    )

    .get(
      config.livenessEndpoint,
      {
        response: {
          200: t.Object({
            uptime: t.Number(),
          }),
        },
      },
      ({ store: { startedSince } }) => {
        return {
          uptime: Math.round((Date.now() - startedSince) / 1000),
        };
      },
    )

    .onStart(() => {
      config.onStart();

      if (config.serverIsReadyOnStart) {
        setServerIsReady();
      }
    })
    .onStop(async () => {
      config.onShuttingDown();
      await Promise.all(config.closePromises);
      config.onShutdown();
    });
};

export const setServerIsReady = () => {
  global.gracefulServerIsReady = true;

  global.gracefulServerEventEmitter.emit('ready');
};
