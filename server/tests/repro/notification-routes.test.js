const request = require('supertest');

jest.mock('../../src/middlewares/auth.middleware', () => Object.assign(
  Object.create(jest.requireActual('../../src/middlewares/auth.middleware')),
  {
    authenticate: () => (req, res, next) => {
      req.user = { id: 'reader' };
      next();
    },
    optionalAuthenticate: () => (req, res, next) => next()
  }
));
jest.mock('../../src/middlewares/admin.middleware', () => Object.assign(
  Object.create(jest.requireActual('../../src/middlewares/admin.middleware')),
  {
    authenticate: () => (req, res, next) => {
      req.user = { id: 'admin' };
      next();
    },
    formatResponse: () => (req, res, next) => next(),
    logOperation: () => (req, res, next) => next()
  }
));

const app = require('../../src/app');
const messageService = require('../../src/services/message.service');

afterEach(() => jest.restoreAllMocks());

test.each([
  '/api/follows/me/followings',
  '/api/follows/me/followers',
  '/api/private-messages',
  '/api/badges',
  '/api/admin/badges',
  '/api/admin/users/user-id/badges'
])('retired route %s returns 404', async (path) => {
  expect((await request(app).get(path)).status).toBe(404);
});

test.each(['private', 'follow'])('rejects retired notification type %s on shared routes', async (type) => {
  const result = await Promise.all([
    request(app).get('/api/messages').query({ type }),
    request(app).get('/api/messages/unread-count').query({ type }),
    request(app).put('/api/messages/read/multiple').send({ type })
  ]);
  expect(result.map(response => response.status)).toEqual([400, 400, 400]);
});

test('returns per-category unread counts along with the total', async () => {
  const summary = {
    count: 2,
    byType: { like: 1, comment: 0, reply: 0, favorite: 0, mention: 0, system: 1 }
  };
  jest.spyOn(messageService, 'getUnreadSummary').mockResolvedValue(summary);

  const response = await request(app).get('/api/messages/unread-count');

  expect(response.status).toBe(200);
  expect(response.body.data).toEqual(summary);
});

test('batch delete reaches the batch route', async () => {
  const ids = ['00000000-0000-4000-8000-000000000001'];
  const deletion = jest.spyOn(messageService, 'deleteMultiple').mockResolvedValue({ count: 1 });

  expect((await request(app).delete('/api/messages/multiple').send({ ids })).status).toBe(200);
  expect(deletion).toHaveBeenCalledWith('reader', ids);
});
