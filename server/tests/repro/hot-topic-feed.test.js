const request = require('supertest');
const app = require('../../src/app');
const topicRepository = require('../../src/repositories/topic.repository');
const postRepository = require('../../src/repositories/post.repository');
const commentRepository = require('../../src/repositories/comment.repository');
const statusCacheService = require('../../src/services/status-cache.service');
const JwtUtil = require('../../src/utils/jwt');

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
  jest.spyOn(commentRepository, 'getHotCommentsByPostIds')
    .mockResolvedValue({ 'post-1': [{ id: 'comment-1' }] });
  jest.spyOn(commentRepository, 'countByPostIds').mockResolvedValue({ 'post-1': 1 });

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
  expect(response.body.data.list).toEqual([{
    id: 'post-1',
    topics: card.topics,
    is_liked: true,
    is_favorited: true,
    hot_comments: [{ id: 'comment-1' }],
    total_comments: 1
  }]);
});
