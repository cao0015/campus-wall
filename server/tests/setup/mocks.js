jest.mock('../../config/logger', () => ({
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}));

jest.mock('../../src/utils/redis-client', () => ({
  isConnected: false,
  getClient: jest.fn(() => null),
  get: jest.fn(async () => null),
  set: jest.fn(async () => 'OK'),
  incr: jest.fn(async () => 0),
  expire: jest.fn(async () => 0),
  del: jest.fn(async () => 0),
  cache: jest.fn(async (_, load) => load())
}));
