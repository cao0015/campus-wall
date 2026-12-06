const { redisClient } = require('../utils');
const logger = require('../../config/logger');
const { Like, Favorite } = require('../models');
const { Op } = require('sequelize');
const cacheConfig = require('../../config/cache');

/**
 * 用户状态缓存服务
 * 使用Redis缓存用户的点赞、收藏状态，减少数据库查询压力
 */
class StatusCacheService {
  constructor() {
    this.CACHE_PREFIX = cacheConfig.USER_STATUS.PREFIX;
    this.DIRTY_PREFIX = cacheConfig.USER_STATUS.DIRTY_PREFIX;
    this.CACHE_TTL = cacheConfig.getTTL('USER_STATUS', cacheConfig.USER_STATUS.TTL);
    
    // Write-Back策略相关键名
    this.PENDING_OPERATIONS_KEY = 'user_status:pending_operations';
    this.FLUSH_LOCK_KEY = 'user_status:flush_lock';
    
    // 启动定时写回任务
    this.startFlushTimer();
  }

  /**
   * 获取用户点赞状态缓存key
   */
  getLikesCacheKey(userId) {
    return `${this.CACHE_PREFIX}likes:${userId}`;
  }

  /**
   * 获取用户收藏状态缓存key
   */
  getFavoritesCacheKey(userId) {
    return `${this.CACHE_PREFIX}favorites:${userId}`;
  }

  /**
   * 获取脏数据标记key
   */
  getDirtyKey(type, userId) {
    return `${this.DIRTY_PREFIX}${type}:${userId}`;
  }

  /**
   * 批量执行 sismember 查询，减少与 Redis 的往返
   * @param {String} cacheKey Redis 缓存集合键
   * @param {Array<String>} ids 需要查询的成员ID列表
   * @returns {Promise<Object>} id -> boolean 映射
   * @private
   */
  async _batchSismember(cacheKey, ids) {
    if (!ids) return {};

    const normalizedIds = ids.filter(id => id !== undefined && id !== null);
    if (normalizedIds.length === 0) return {};

    const client = redisClient.getClient();
    const pipeline = client.pipeline();

    normalizedIds.forEach(id => pipeline.sismember(cacheKey, id));

    const responses = await pipeline.exec();
    const result = {};

    normalizedIds.forEach((id, index) => {
      const response = responses[index] || [];
      const error = response[0];
      const value = response[1];
      if (error) {
        logger.warn(`Pipeline sismember error for ${cacheKey}:${id}`, error);
        result[id] = false;
      } else {
        result[id] = value === 1;
      }
    });

    return result;
  }

  /**
   * 检查用户是否点赞了帖子
   * @param {String} userId 用户ID
   * @param {String|Array} postIds 帖子ID或ID数组
   * @returns {Promise<Boolean|Object>} 单个ID返回布尔值，多个ID返回对象映射
   */
  async isLiked(userId, postIds) {
    if (!userId) return Array.isArray(postIds) ? {} : false;

    const cacheKey = this.getLikesCacheKey(userId);
    
    try {
      // 检查缓存是否存在
      const exists = await redisClient.exists(cacheKey);
      if (!exists) {
        await this.loadUserLikesToCache(userId);
      }

      if (Array.isArray(postIds)) {
        // 批量查询
        return await this._batchSismember(cacheKey, postIds);
      } else {
        // 单个查询
        const result = await this._batchSismember(cacheKey, [postIds]);
        return result[postIds] ?? false;
      }
    } catch (error) {
      logger.error('获取点赞状态失败:', error);
      // 降级到数据库查询
      return await this.getLikesFromDB(userId, postIds);
    }
  }

  /**
   * 检查用户是否收藏了帖子
   * @param {String} userId 用户ID
   * @param {String|Array} postIds 帖子ID或ID数组
   * @returns {Promise<Boolean|Object>} 单个ID返回布尔值，多个ID返回对象映射
   */
  async isFavorited(userId, postIds) {
    if (!userId) return Array.isArray(postIds) ? {} : false;

    const cacheKey = this.getFavoritesCacheKey(userId);
    
    try {
      // 检查缓存是否存在
      const exists = await redisClient.exists(cacheKey);
      if (!exists) {
        await this.loadUserFavoritesToCache(userId);
      }

      if (Array.isArray(postIds)) {
        // 批量查询
        return await this._batchSismember(cacheKey, postIds);
      } else {
        // 单个查询
        const result = await this._batchSismember(cacheKey, [postIds]);
        return result[postIds] ?? false;
      }
    } catch (error) {
      logger.error('获取收藏状态失败:', error);
      // 降级到数据库查询
      return await this.getFavoritesFromDB(userId, postIds);
    }
  }

  /**
   * 添加点赞状态到缓存
   * @param {String} userId 用户ID
   * @param {String} postId 帖子ID
   */
  async addLike(userId, postId) {
    if (!userId || !postId) return;

    try {
      const cacheKey = this.getLikesCacheKey(userId);
      const dirtyKey = this.getDirtyKey('likes', userId);

      // 添加到缓存
      await redisClient.sadd(cacheKey, postId);
      await redisClient.expire(cacheKey, this.CACHE_TTL);

      // 标记为脏数据
      await redisClient.setex(dirtyKey, this.CACHE_TTL, Date.now().toString());
      
      logger.info(`缓存点赞状态: 用户${userId} 点赞帖子${postId}`);
    } catch (error) {
      logger.error('缓存点赞状态失败:', error);
    }
  }

  /**
   * 移除点赞状态从缓存
   * @param {String} userId 用户ID
   * @param {String} postId 帖子ID
   */
  async removeLike(userId, postId) {
    if (!userId || !postId) return;

    try {
      const cacheKey = this.getLikesCacheKey(userId);
      const dirtyKey = this.getDirtyKey('likes', userId);

      // 从缓存移除
      await redisClient.srem(cacheKey, postId);

      // 标记为脏数据
      await redisClient.setex(dirtyKey, this.CACHE_TTL, Date.now().toString());
      
      logger.info(`缓存取消点赞: 用户${userId} 取消点赞帖子${postId}`);
    } catch (error) {
      logger.error('缓存取消点赞失败:', error);
    }
  }

  /**
   * 添加收藏状态到缓存
   * @param {String} userId 用户ID
   * @param {String} postId 帖子ID
   */
  async addFavorite(userId, postId) {
    if (!userId || !postId) return;

    try {
      const cacheKey = this.getFavoritesCacheKey(userId);
      const dirtyKey = this.getDirtyKey('favorites', userId);

      // 添加到缓存
      await redisClient.sadd(cacheKey, postId);
      await redisClient.expire(cacheKey, this.CACHE_TTL);

      // 标记为脏数据
      await redisClient.setex(dirtyKey, this.CACHE_TTL, Date.now().toString());
      
      logger.info(`缓存收藏状态: 用户${userId} 收藏帖子${postId}`);
    } catch (error) {
      logger.error('缓存收藏状态失败:', error);
    }
  }

  /**
   * 移除收藏状态从缓存
   * @param {String} userId 用户ID
   * @param {String} postId 帖子ID
   */
  async removeFavorite(userId, postId) {
    if (!userId || !postId) return;

    try {
      const cacheKey = this.getFavoritesCacheKey(userId);
      const dirtyKey = this.getDirtyKey('favorites', userId);

      // 从缓存移除
      await redisClient.srem(cacheKey, postId);

      // 标记为脏数据
      await redisClient.setex(dirtyKey, this.CACHE_TTL, Date.now().toString());
      
      logger.info(`缓存取消收藏: 用户${userId} 取消收藏帖子${postId}`);
    } catch (error) {
      logger.error('缓存取消收藏失败:', error);
    }
  }

  /**
   * 从数据库加载用户点赞状态到缓存
   * @param {String} userId 用户ID
   */
  async loadUserLikesToCache(userId) {
    try {
      const likes = await Like.findAll({
        where: { 
          user_id: userId,
          deleted_at: null  // 🔧 只加载未删除的点赞
        },
        attributes: ['target_id'],
        raw: true
      });

      const cacheKey = this.getLikesCacheKey(userId);
      
      if (likes.length > 0) {
        const postIds = likes.map(like => like.target_id);
        await redisClient.sadd(cacheKey, ...postIds);
      } else {
        // 即使没有数据也要设置一个空集合，避免重复查询数据库
        await redisClient.sadd(cacheKey, '__PLACEHOLDER__');
        await redisClient.srem(cacheKey, '__PLACEHOLDER__');
      }
      
      await redisClient.expire(cacheKey, this.CACHE_TTL);
      
      logger.info(`加载用户点赞状态到缓存: 用户${userId}, ${likes.length}个点赞`);
    } catch (error) {
      logger.error('加载用户点赞状态失败:', error);
    }
  }

  /**
   * 从数据库加载用户收藏状态到缓存
   * @param {String} userId 用户ID
   */
  async loadUserFavoritesToCache(userId) {
    try {
      const favorites = await Favorite.findAll({
        where: { 
          user_id: userId,
          deleted_at: null  // 🔧 只加载未删除的收藏
        },
        attributes: ['post_id'],
        raw: true
      });

      const cacheKey = this.getFavoritesCacheKey(userId);
      
      if (favorites.length > 0) {
        const postIds = favorites.map(fav => fav.post_id);
        await redisClient.sadd(cacheKey, ...postIds);
      } else {
        // 即使没有数据也要设置一个空集合，避免重复查询数据库
        await redisClient.sadd(cacheKey, '__PLACEHOLDER__');
        await redisClient.srem(cacheKey, '__PLACEHOLDER__');
      }
      
      await redisClient.expire(cacheKey, this.CACHE_TTL);
      
      logger.info(`加载用户收藏状态到缓存: 用户${userId}, ${favorites.length}个收藏`);
    } catch (error) {
      logger.error('加载用户收藏状态失败:', error);
    }
  }

  /**
   * 降级方案：直接从数据库查询点赞状态
   * @param {String} userId 用户ID
   * @param {String|Array} postIds 帖子ID
   */
  async getLikesFromDB(userId, postIds) {
    try {
      const likes = await Like.findAll({
        where: {
          user_id: userId,
          target_id: Array.isArray(postIds) ? { [Op.in]: postIds } : postIds
        },
        attributes: ['target_id'],
        raw: true
      });

      if (Array.isArray(postIds)) {
        const likedSet = new Set(likes.map(like => like.target_id));
        const result = {};
        postIds.forEach(id => {
          result[id] = likedSet.has(id);
        });
        return result;
      } else {
        return likes.length > 0;
      }
    } catch (error) {
      logger.error('数据库查询点赞状态失败:', error);
      return Array.isArray(postIds) ? {} : false;
    }
  }

  /**
   * 降级方案：直接从数据库查询收藏状态
   * @param {String} userId 用户ID
   * @param {String|Array} postIds 帖子ID
   */
  async getFavoritesFromDB(userId, postIds) {
    try {
      const favorites = await Favorite.findAll({
        where: {
          user_id: userId,
          post_id: Array.isArray(postIds) ? { [Op.in]: postIds } : postIds
        },
        attributes: ['post_id'],
        raw: true
      });

      if (Array.isArray(postIds)) {
        const favSet = new Set(favorites.map(fav => fav.post_id));
        const result = {};
        postIds.forEach(id => {
          result[id] = favSet.has(id);
        });
        return result;
      } else {
        return favorites.length > 0;
      }
    } catch (error) {
      logger.error('数据库查询收藏状态失败:', error);
      return Array.isArray(postIds) ? {} : false;
    }
  }

  /**
   * 清除用户所有状态缓存
   * @param {String} userId 用户ID
   */
  async clearUserCache(userId) {
    try {
      const likeKey = this.getLikesCacheKey(userId);
      const favoriteKey = this.getFavoritesCacheKey(userId);

      await Promise.all([
        redisClient.del(likeKey),
        redisClient.del(favoriteKey)
      ]);

      logger.info(`清除用户状态缓存: ${userId}`);
    } catch (error) {
      logger.error('清除用户状态缓存失败:', error);
    }
  }

  // ========== Write-Back策略相关方法 ==========

  /**
   * 启动定时写回任务
   */
  startFlushTimer() {
    // 每5秒执行一次批量写回
    setInterval(async () => {
      await this.flushPendingOperations();
    }, this.CACHE_TTL * 1000).unref();
    
    logger.info(`Write-Back定时任务已启动，间隔${this.CACHE_TTL}秒`);
  }

  /**
   * 添加待处理操作到队列
   */
  async addPendingOperation(operation) {
    try {
      const operationData = JSON.stringify({
        ...operation,
        timestamp: Date.now()
      });
      
      await redisClient.lpush(this.PENDING_OPERATIONS_KEY, operationData);
      logger.info(`添加待处理操作: ${operation.type} - ${operation.userId} -> ${operation.targetId}`);
    } catch (error) {
      logger.error('添加待处理操作失败:', error);
    }
  }

  /**
   * 批量写回待处理操作到数据库
   */
  async flushPendingOperations() {
    // 使用分布式锁，防止多个实例同时执行
    const lockAcquired = await this.acquireFlushLock();
    if (!lockAcquired) {
      logger.debug('其他实例正在执行写回，跳过');
      return;
    }

    try {
      // 获取所有待处理操作
      const operations = await this.getAllPendingOperations();
      if (operations.length === 0) {
        return;
      }

      logger.info(`开始批量写回 ${operations.length} 个操作到数据库`);

      // 按类型分组处理
      const groupedOps = this.groupOperationsByType(operations);
      
      // 批量处理点赞操作
      if (groupedOps.like.length > 0) {
        await this.flushLikeOperations(groupedOps.like);
      }
      
      // 批量处理收藏操作
      if (groupedOps.favorite.length > 0) {
        await this.flushFavoriteOperations(groupedOps.favorite);
      }

      // 注意：队列已在getAllPendingOperations()中通过MULTI/EXEC原子清空，无需再次删除
      
      logger.info(`批量写回完成: 点赞${groupedOps.like.length}个, 收藏${groupedOps.favorite.length}个`);

    } catch (error) {
      logger.error('批量写回失败:', error);
    } finally {
      await this.releaseFlushLock();
    }
  }

  /**
   * 获取分布式锁
   */
  async acquireFlushLock() {
    try {
      // 使用Redis的SET命令实现分布式锁：SET key value EX seconds NX
      const result = await redisClient.getClient().set(this.FLUSH_LOCK_KEY, 'locked', 'EX', 30, 'NX');
      return result === 'OK';
    } catch (error) {
      logger.error('获取写回锁失败:', error);
      return false;
    }
  }

  /**
   * 释放分布式锁
   */
  async releaseFlushLock() {
    try {
      await redisClient.del(this.FLUSH_LOCK_KEY);
    } catch (error) {
      logger.error('释放写回锁失败:', error);
    }
  }

  /**
   * 获取所有待处理操作
   */
  async getAllPendingOperations() {
    try {
      // 使用MULTI/EXEC原子操作：一次性读取并清空队列，避免崩溃时数据丢失
      const client = redisClient.getClient();
      const results = await client.multi()
        .lrange(this.PENDING_OPERATIONS_KEY, 0, -1)
        .del(this.PENDING_OPERATIONS_KEY)
        .exec();

      // multi().exec() 返回 [[err, result], [err, result]]
      const rawOps = (results && results[0] && results[0][1]) || [];
      return rawOps.map(data => {
        try {
          return JSON.parse(data);
        } catch (parseError) {
          logger.error('解析操作数据失败:', parseError);
          return null;
        }
      }).filter(Boolean).reverse(); // reverse: lpush添加到头部，需要倒序还原时间顺序
    } catch (error) {
      logger.error('获取待处理操作失败:', error);
      return [];
    }
  }

  /**
   * 按操作类型分组
   */
  groupOperationsByType(operations) {
    const groups = {
      like: [],
      favorite: []
    };

    operations.forEach(op => {
      if (Object.hasOwn(groups, op.type)) {
        groups[op.type].push(op);
      }
    });

    return groups;
  }

  /**
   * 批量处理点赞操作
   */
  async flushLikeOperations(operations) {
    const { Like, Post, Comment } = require('../models');
    
    for (const op of operations) {
      try {
        const targetType = op.targetType || 'post';
        
        if (op.action === 'like') {
          const [like, created] = await Like.findOrCreate({
            where: {
              user_id: op.userId,
              target_id: op.targetId,
              target_type: targetType
            },
            defaults: {
              user_id: op.userId,
              target_id: op.targetId,
              target_type: targetType
            }
          });
          
          // 🔧 只有真正创建了新记录才更新计数
          if (created) {
            if (targetType === 'post') {
              await Post.increment('like_count', {
                where: { id: op.targetId }
              });
              logger.debug(`Write-Back: 更新帖子${op.targetId}点赞计数 +1`);
            } else if (targetType === 'comment') {
              await Comment.increment('like_count', {
                where: { id: op.targetId }
              });
              logger.debug(`Write-Back: 更新评论${op.targetId}点赞计数 +1`);
            }
          }
        } else if (op.action === 'unlike') {
          const deletedCount = await Like.destroy({
            where: {
              user_id: op.userId,
              target_id: op.targetId,
              target_type: targetType
            }
          });
          
          // 🔧 只有真正删除了记录才更新计数
          if (deletedCount > 0) {
            if (targetType === 'post') {
              await Post.decrement('like_count', {
                where: { id: op.targetId }
              });
              logger.debug(`Write-Back: 更新帖子${op.targetId}点赞计数 -1`);
            } else if (targetType === 'comment') {
              await Comment.decrement('like_count', {
                where: { id: op.targetId }
              });
              logger.debug(`Write-Back: 更新评论${op.targetId}点赞计数 -1`);
            }
          }
        }
      } catch (error) {
        logger.error(`处理点赞操作失败 ${op.userId}->${op.targetId}:`, error);
      }
    }
  }

  /**
   * 批量处理收藏操作
   */
  async flushFavoriteOperations(operations) {
    const { Favorite, Post } = require('../models');
    
    for (const op of operations) {
      try {
        if (op.action === 'favorite') {
          const [favorite, created] = await Favorite.findOrCreate({
            where: {
              user_id: op.userId,
              post_id: op.targetId
            },
            defaults: {
              user_id: op.userId,
              post_id: op.targetId
            }
          });
          
          // 🔧 只有真正创建了新记录才更新计数
          if (created) {
            await Post.increment('favorite_count', {
              where: { id: op.targetId }
            });
            logger.debug(`Write-Back: 更新帖子${op.targetId}收藏计数 +1`);
          }
        } else if (op.action === 'unfavorite') {
          const deletedCount = await Favorite.destroy({
            where: {
              user_id: op.userId,
              post_id: op.targetId
            }
          });
          
          // 🔧 只有真正删除了记录才更新计数
          if (deletedCount > 0) {
            await Post.decrement('favorite_count', {
              where: { id: op.targetId }
            });
            logger.debug(`Write-Back: 更新帖子${op.targetId}收藏计数 -1`);
          }
        }
      } catch (error) {
        logger.error(`处理收藏操作失败 ${op.userId}->${op.targetId}:`, error);
      }
    }
  }


}

module.exports = new StatusCacheService();
