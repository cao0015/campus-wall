const StatusInjectionUtil = {
  /**
   * Inject like/favorite status into a list of posts for a specific user.
   * @param {Array<Object>} posts Post instances array (Sequelize models)
   * @param {String|null} userId Current user ID
   * @param {Object} statusCacheService Status cache service with isLiked/isFavorited
   * @returns {Promise<void>}
   */
  async injectPostStatus(posts, userId, statusCacheService) {
    if (!Array.isArray(posts) || posts.length === 0) {
      return;
    }

    if (!userId) {
      posts.forEach(post => this._setDefaultStatus(post));
      return;
    }

    const postIds = posts.map(post => post?.id).filter(Boolean);

    if (postIds.length === 0) {
      posts.forEach(post => this._setDefaultStatus(post));
      return;
    }

    const likePromise = statusCacheService.isLiked(userId, postIds);
    const favoritePromise = statusCacheService.isFavorited(userId, postIds);
    const [likeStates = {}, favoriteStates = {}] = await Promise.all([
      likePromise,
      favoritePromise
    ]);

    posts.forEach(post => {
      this._injectStatus(post, likeStates, favoriteStates);
    });
  },

  /**
   * Inject like/favorite status into a single post instance.
   * @param {Object} post Post instance (Sequelize model)
   * @param {String|null} userId Current user ID
   * @param {Object} statusCacheService Status cache service with isLiked/isFavorited
   * @returns {Promise<void>}
   */
  async injectSinglePostStatus(post, userId, statusCacheService) {
    if (!post) {
      return;
    }

    if (!userId || !post.id) {
      this._setDefaultStatus(post);
      return;
    }

    const [likeStates = {}, favoriteStates = {}] = await Promise.all([
      statusCacheService.isLiked(userId, [post.id]),
      statusCacheService.isFavorited(userId, [post.id])
    ]);

    this._injectStatus(post, likeStates, favoriteStates);
  },

  /**
   * Internal helper to inject calculated states onto a post instance.
   * @param {Object} post Post instance
   * @param {Object} likeStates Like status map keyed by post ID
   * @param {Object} favoriteStates Favorite status map keyed by post ID
   * @private
   */
  _injectStatus(post, likeStates = {}, favoriteStates = {}) {
    if (!post) {
      return;
    }

    post.dataValues = post.dataValues || {};

    const likeValue = likeStates[post.id] || false;
    const favoriteValue = favoriteStates[post.id] || false;

    post.dataValues.is_liked = likeValue;
    post.dataValues.is_favorited = favoriteValue;

    post.is_liked = likeValue;
    post.is_favorited = favoriteValue;

    post.isLiked = likeValue;
    post.isFavorited = favoriteValue;

  },

  /**
   * Internal helper to set default false states when user context is missing.
   * @param {Object} post Post instance
   * @private
   */
  _setDefaultStatus(post) {
    if (!post) {
      return;
    }

    post.dataValues = post.dataValues || {};

    post.dataValues.is_liked = false;
    post.dataValues.is_favorited = false;

    post.is_liked = false;
    post.is_favorited = false;

    post.isLiked = false;
    post.isFavorited = false;

  }
};

module.exports = StatusInjectionUtil;
