const request = require('supertest');

jest.mock('../../src/middlewares', () => {
  const actualMiddlewares = jest.requireActual('../../src/middlewares');

  return {
    ...actualMiddlewares,
    AuthMiddleware: Object.assign(Object.create(actualMiddlewares.AuthMiddleware), {
      authenticate: () => (req, res, next) => {
        req.user = { id: 'test-user-id' };
        return next();
      },
      optionalAuthenticate: () => (req, res, next) => {
        req.user = { id: 'test-user-id' };
        return next();
      }
    })
  };
});

const postController = require('../../src/controllers/post.controller');

jest.mock('../../src/controllers/post.controller', () => {
  const controller = jest.requireActual('../../src/controllers/post.controller');
  return Object.assign(Object.create(controller), {
    getUserFavorites: jest.fn((req, res) => res.json({ handler: 'favorites' }))
  });
});

const app = require('../../src/app');

describe('Post Routes - /api/posts/user/favorites routing', () => {
  test('should reach favorites handler instead of being captured by dynamic :id route', async () => {
    const response = await request(app)
      .get('/api/posts/user/favorites')
      .set('Authorization', 'Bearer mock-token');

    expect(response.status).toBe(200);
    expect(response.body.handler).toBe('favorites');
    expect(postController.getUserFavorites).toHaveBeenCalledTimes(1);
  });
});
