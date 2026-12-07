const request = require('supertest');
const app = require('../../src/app');
const topicRepository = require('../../src/repositories/topic.repository');
const postRepository = require('../../src/repositories/post.repository');
const commentRepository = require('../../src/repositories/comment.repository');
const statusCacheService = require('../../src/services/status-cache.service');
const JwtUtil = require('../../src/utils/jwt');
const { Comment, User } = require('../../src/models');

afterEach(() => jest.restoreAllMocks());

test('the public Discover feed stays empty when there are no hot topics', async () => {
  const hotTopics = jest.spyOn(topicRepository, 'findHotTopics').mockResolvedValue([]);
  const posts = jest.spyOn(postRepository, 'findAll').mockResolvedValue({
    list: [],
    pagination: { page: 2, pageSize: 3, total: 0 }
  });

  const response = await request(app).get('/api/topics/hot/posts').query({ page: 2, pageSize: 3 });

  expect(response.status).toBe(200);
  expect(response.body.data).toEqual({ list: [], pagination: { page: 2, pageSize: 3, total: 0 } });
  expect(hotTopics).toHaveBeenCalledWith(6);
  expect(posts).not.toHaveBeenCalled();
});

test('the authenticated Discover feed returns canonical cards for the selected topics', async () => {
  const viewerId = 'viewer';
  const card = {
    id: 'post-1',
    user_id: 'author',
    topics: [{ id: 9, name: 'First topic' }, { id: 12, name: 'Second topic' }],
    dataValues: {},
    toJSON() {
      return { id: this.id, topics: this.topics, ...this.dataValues };
    }
  };
  jest.spyOn(topicRepository, 'findHotTopics').mockResolvedValue(card.topics);
  const posts = jest.spyOn(postRepository, 'findAll').mockResolvedValue({
    list: [card],
    pagination: { page: 1, pageSize: 10, total: 1 }
  });
  const liked = jest.spyOn(statusCacheService, 'isLiked').mockResolvedValue({ 'post-1': true });
  jest.spyOn(statusCacheService, 'isFavorited').mockResolvedValue({ 'post-1': true });
  const author = { id: 'real-author', username: 'real-username', nickname: 'Real Name', avatar: '/real-avatar.png' };
  const buildComment = (id, user) => Comment.build({
    id,
    user_id: user.id,
    is_anonymous: true,
    author: user
  }, { include: [{ model: User, as: 'author' }] });
  jest.spyOn(commentRepository, 'getHotCommentsByPostIds').mockImplementation(async () => ({
    'post-1': [buildComment('comment-1', author), buildComment('comment-2', { id: viewerId })]
  }));
  const commentLikes = jest.spyOn(commentRepository, 'getLikeStatesForUser')
    .mockResolvedValue({ 'comment-1': true });
  jest.spyOn(commentRepository, 'countByPostIds').mockResolvedValue({ 'post-1': 2 });

  const response = await request(app)
    .get('/api/topics/hot/posts')
    .set('Authorization', `Bearer ${JwtUtil.generateToken({ id: viewerId })}`);

  expect(response.status).toBe(200);
  expect(posts).toHaveBeenCalledWith(expect.objectContaining({
    topicIds: [9, 12],
    status: 'published',
    orderBy: 'latest'
  }));
  expect(liked).toHaveBeenCalledWith(viewerId, ['post-1']);
  expect(commentLikes).toHaveBeenCalledTimes(1);
  expect(commentLikes).toHaveBeenCalledWith(viewerId, ['comment-1', 'comment-2']);
  expect(response.body.data.list).toMatchObject([{
    id: 'post-1',
    topics: card.topics,
    is_liked: true,
    is_favorited: true,
    hot_comments: [{
      id: 'comment-1',
      user_id: null,
      author: { id: 'anonymous', nickname: '匿名用户', username: '匿名用户', avatar: null },
      is_liked: true
    }, {
      id: 'comment-2',
      user_id: viewerId,
      author: { id: viewerId },
      is_liked: false
    }],
    total_comments: 2
  }]);
  expect(response.text).not.toContain(author.id);
  expect(response.text).not.toContain(author.avatar);

  commentLikes.mockClear();
  const guest = await request(app).get('/api/topics/hot/posts');
  expect(guest.status).toBe(200);
  expect(guest.body.data.list[0].hot_comments).toMatchObject([
    { user_id: null, author: { id: 'anonymous' }, is_liked: false },
    { user_id: null, author: { id: 'anonymous' }, is_liked: false }
  ]);
  expect(commentLikes).not.toHaveBeenCalled();
});
