import { beforeEach, afterEach, expect, it, vi } from 'vitest';

vi.mock('@/config', () => ({
  default: {
    getBestServer: () => 'https://campus.example',
    getAllServers: () => ['https://campus.example']
  }
}));

function task() {
  const events = {};
  return {
    close: vi.fn(),
    send: vi.fn(),
    onOpen: callback => { events.open = callback; },
    onClose: callback => { events.close = callback; },
    onError: callback => { events.error = callback; },
    onMessage: callback => { events.message = callback; },
    emit: (event, payload) => events[event](payload)
  };
}

let client;
let first;
let second;

beforeEach(async () => {
  first = task();
  second = task();
  vi.stubGlobal('uni', {
    connectSocket: vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second),
    onNetworkStatusChange: vi.fn(),
    onAppShow: vi.fn(),
    onAppHide: vi.fn()
  });
  client = (await import('../websocket')).default;
});

afterEach(() => {
  client?.disconnect();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('ignores delayed messages and close events from a previous login', async () => {
  const handler = vi.fn();
  client.on('unread_count', handler);
  const openedFirst = client.connect('first-session');
  first.emit('open');
  await openedFirst;
  client.disconnect();

  const openedSecond = client.connect('second-session');
  second.emit('open');
  await openedSecond;

  first.emit('message', { data: '{"type":"unread_count","count":9}' });
  first.emit('close', { code: 1006 });
  second.emit('message', { data: '{"type":"unread_count","count":1}' });

  expect(handler).toHaveBeenCalledTimes(1);
  expect(handler).toHaveBeenCalledWith({ type: 'unread_count', count: 1 });
  expect(client.isConnected).toBe(true);
  expect(first.close).toHaveBeenCalledOnce();
});
