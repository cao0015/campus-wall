const userRepository = require('../repositories/user.repository');
const errorCodes = require('../constants/error-codes');
const { StatusCodes } = require('http-status-codes');
const logger = require('../../config/logger');
const { ErrorMiddleware } = require('../middlewares');
const { EncryptionUtil } = require('../utils');
const StatusInjectionUtil = require('../utils/status-injection.util');
const { USER, CACHE_TTL } = require('../constants/service-constants');
const { UserTag, Tag, Setting, User } = require('../models');
const postRepository = require('../repositories/post.repository');
const userRejectionLogRepository = require('../repositories/user-rejection-log.repository');
const userStatsService = require('./user-stats.service');

let statusCacheServiceInstance = null;
const getStatusCacheService = () => {
  if (!statusCacheServiceInstance) {
    statusCacheServiceInstance = require('./status-cache.service');
  }
  return statusCacheServiceInstance;
};

/**
 * 用户服务层
 * 处理用户资料、管理等非认证、非统计逻辑
 */
class UserService {
  /**
   * 搜索用户（支持@功能）
   * @param {String} keyword 搜索关键词
   * @param {Number} limit 限制数量
   * @returns {Promise<Array>} 用户列表
   */
  async searchUsers(keyword, limit = USER.DEFAULT_SEARCH_LIMIT) {
    if (!keyword || keyword.length < 1) {
      return [];
    }

    return await userRepository.searchUsers(keyword, limit);
  }

  /**
   * 获取用户信息
   * @param {String} id 用户ID
   * @returns {Promise<Object>} 用户信息
   */
  async getUserInfo(id) {
    // 使用优化后的查询方法，一次性获取用户和统计数据
    const user = await userRepository.findByIdWithStats(id, true); // true表示包含标签

    if (!user) {
      throw ErrorMiddleware.createError(
        '用户不存在',
        StatusCodes.NOT_FOUND,
        errorCodes.USER_NOT_EXIST
      );
    }

    // 处理字段名映射（数据库下划线命名转前端驼峰命名）
    // findByIdWithStats 返回的是 POJO (user.toJSON()后的结果)，可以直接操作
    const userJson = user;
    if (userJson.background_image !== undefined) {
      userJson.backgroundImage = userJson.background_image;
      delete userJson.background_image;
    }

    return userJson;
  }

  /**
   * 更新用户信息
   * @param {String} id 用户ID
   * @param {Object} userData 用户数据
   * @returns {Promise<Object>} 更新后的用户信息
   */
  async updateUserInfo(id, userData) {
    // 检查用户是否存在
    const existingUser = await userRepository.findById(id);
    if (!existingUser) {
      throw ErrorMiddleware.createError(
        '用户不存在',
        StatusCodes.NOT_FOUND,
        errorCodes.USER_NOT_EXIST
      );
    }
    
    // 检查用户名是否重复
    if (userData.username && userData.username !== existingUser.username) {
      if (await userRepository.isUsernameExists(userData.username, id)) {
        throw ErrorMiddleware.createError(
          '用户名已存在',
          StatusCodes.BAD_REQUEST,
          errorCodes.USERNAME_EXISTS
        );
      }
    }
    
    // 检查手机号是否重复
    if (userData.phone && userData.phone !== existingUser.phone) {
      if (await userRepository.isPhoneExists(userData.phone, id)) {
        throw ErrorMiddleware.createError(
          '手机号已存在',
          StatusCodes.BAD_REQUEST,
          errorCodes.PHONE_EXISTS
        );
      }
    }
    
    // 检查邮箱是否重复
    if (userData.email && userData.email !== existingUser.email) {
      if (await userRepository.isEmailExists(userData.email, id)) {
        throw ErrorMiddleware.createError(
          '邮箱已存在',
          StatusCodes.BAD_REQUEST,
          errorCodes.EMAIL_EXISTS
        );
      }
    }
    
    // 如果包含密码，需要加密
    if (userData.password) {
      userData.password = await EncryptionUtil.hashPassword(userData.password);
    }

    // 处理空字符串，将空字符串转换为 null，避免验证错误
    const cleanedData = {};
    Object.keys(userData).forEach(key => {
      const value = userData[key];
      // 对于字符串类型字段，空字符串转为 null
      if (typeof value === 'string' && value.trim() === '') {
        cleanedData[key] = null;
      } else {
        cleanedData[key] = value;
      }
    });

    // 处理字段名映射（前端驼峰命名转数据库下划线命名）
    const mappedUserData = { ...cleanedData };
    if (cleanedData.backgroundImage !== undefined) {
      mappedUserData.background_image = cleanedData.backgroundImage;
      delete mappedUserData.backgroundImage;
    }

    if (cleanedData.settings) {
      const existingSettings = existingUser.settings;
      mappedUserData.settings = {
        ...existingSettings,
        ...cleanedData.settings,
        privacy: { ...existingSettings?.privacy, ...cleanedData.settings.privacy }
      };
    }

    // 处理标签更新
    if (userData.tags && Array.isArray(userData.tags)) {
      await this._updateUserTags(id, userData.tags);
    }

    // 更新用户信息
    const updatedUser = await userRepository.update(id, mappedUserData);
    
    // 返回包含标签的完整用户信息
    return await userRepository.findById(id, false, true);
  }

  /**
   * 更新用户标签
   * @private
   * @param {String} userId 用户ID
   * @param {Array} tagNames 标签名称数组
   * @returns {Promise<void>}
   */
  async _updateUserTags(userId, tagNames) {
    // 删除用户现有的所有标签关联
    await UserTag.destroy({
      where: { user_id: userId }
    });

    // 如果没有标签，直接返回
    if (!tagNames || tagNames.length === 0) {
      return;
    }

    // 查找或创建标签，并建立关联
    for (const tagName of tagNames) {
      if (!tagName || tagName.trim() === '') continue;

      // 查找或创建标签
      const [tag] = await Tag.findOrCreate({
        where: { name: tagName.trim() },
        defaults: {
          name: tagName.trim(),
          category: 'interest',
          status: 'normal'
        }
      });

      // 创建用户标签关联
      await UserTag.create({
        user_id: userId,
        tag_id: tag.id
      });

      // 更新标签使用次数
      await tag.increment('use_count');
    }
  }

  /**
   * 禁用或启用用户
   * @param {String} id 用户ID
   * @param {Boolean} isDisabled 是否禁用
   * @returns {Promise<Boolean>} 是否成功
   */
  async setUserStatus(id, isDisabled) {
    // 查找用户
    const user = await userRepository.findById(id);
    if (!user) {
      throw ErrorMiddleware.createError(
        '用户不存在',
        StatusCodes.NOT_FOUND,
        errorCodes.USER_NOT_EXIST
      );
    }
    
    // 更新状态
    return await userRepository.setDisabledStatus(id, isDisabled);
  }

  /**
   * 删除用户
   * @param {String} id 用户ID
   * @returns {Promise<Boolean>} 是否成功
   */
  async deleteUser(id) {
    // 查找用户
    const user = await userRepository.findById(id);
    if (!user) {
      throw ErrorMiddleware.createError(
        '用户不存在',
        StatusCodes.NOT_FOUND,
        errorCodes.USER_NOT_EXIST
      );
    }
    
    // 删除用户
    return await userRepository.delete(id);
  }

  /**
   * 获取系统设置
   * @param {string} key 设置键
   * @param {string} defaultValue 默认值
   * @returns {Promise<string>} 设置值
   * @private
   */
  async _getSystemSetting(key, defaultValue = '') {
    try {
      const setting = await Setting.findOne({ where: { key } });
      return setting ? setting.value : defaultValue;
    } catch (error) {
      logger.error('Get system setting error:', error);
      return defaultValue;
    }
  }

  /**
   * 获取用户主页信息
   * @param {String} userId 用户ID
   * @returns {Promise<Object>} 用户主页信息
   */
  async getUserProfile(userId) {

    // 获取用户基本信息
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ErrorMiddleware.createError(
        '用户不存在',
        StatusCodes.NOT_FOUND,
        errorCodes.NOT_FOUND
      );
    }

    const [stats, userTags] = await Promise.all([
      userStatsService.getUserStats(userId),
      this._getUserTagsWithDetails(userId)
    ]);

    // 构建用户主页信息
    const userProfile = {
      id: user.id,
      username: user.username,
      nickname: user.nickname,
      avatar: user.avatar,
      background_image: user.background_image,
      bio: user.bio,
      school: user.school,
      department: user.department,
      gender: user.gender,
      role: user.role,
      createdAt: user.createdAt,

      // 统计数据
      stats,

      // 标签信息
      tags: userTags
    };

    return userProfile;
  }

  /**
   * 获取用户主页帖子列表
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 帖子列表和分页信息
   */
  async getUserProfilePosts(options) {
    const {
      userId,
      page,
      pageSize = USER.DEFAULT_PROFILE_POSTS_PAGE_SIZE,
      sort,
      currentUserId
    } = options;

    const statusCacheService = getStatusCacheService();

    // 验证用户是否存在
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ErrorMiddleware.createError(
        '用户不存在',
        StatusCodes.NOT_FOUND,
        errorCodes.NOT_FOUND
      );
    }

    // 构建查询条件
    const queryOptions = {
      page,
      pageSize,
      userId,
      status: 'published', // 只显示已发布的帖子
      // 使用仓储已支持的排序键，避免受管理后台权重影响
      orderBy: sort === 'hot' ? 'hot' : 'createdAt',
      orderDirection: 'DESC',
      includeDetails: true,
      currentUserId,
      // 🔥 热门标签过滤：只显示上过推荐的帖子
      onlyRecommended: sort === 'hot'
    };

    const result = await postRepository.findAll(queryOptions);

    if (result.list && result.list.length > 0) {
      try {
        await StatusInjectionUtil.injectPostStatus(result.list, currentUserId, statusCacheService);
      } catch (error) {
        logger.error('用户状态注入失败:', error);
      }
    }

    return result;
  }

  /**
   * 获取用户标签详情（内部方法）
   * @param {String} userId 用户ID
   * @returns {Promise<Array>} 用户标签列表
   */
  async _getUserTagsWithDetails(userId) {
    // 🔑 生成缓存键
    const cacheKey = `user:${userId}:tags`;
    const { redisClient } = require('../utils');
    
    try {
      // 📥 1. 先尝试从 Redis 缓存读取
      logger.info(`🔍 [标签缓存] 尝试从缓存读取用户标签: ${userId}`, {
        service: 'campus-wall-api',
        cacheKey
      });
      
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        logger.info(`✅ [标签缓存] 缓存命中，返回缓存数据: ${userId}`, {
          service: 'campus-wall-api',
          cacheKey,
          tagsCount: Array.isArray(cached) ? cached.length : 0
        });
        return cached;
      }
      
      logger.info(`❌ [标签缓存] 缓存未命中，查询数据库: ${userId}`, {
        service: 'campus-wall-api',
        cacheKey
      });

      // 🗄️ 2. 缓存未命中，查询数据库
      // 通过User模型的关联获取用户标签
      const user = await User.findByPk(userId, {
        include: [
          {
            model: Tag,
            as: 'tags',
            through: { attributes: [] }, // 不需要中间表的字段
            where: { status: 'normal' }, // 只获取正常状态的标签
            required: false // 即使没有标签也返回用户
          }
        ]
      });

      if (!user || !user.tags) {
        logger.info(`📝 [标签缓存] 用户无标签数据: ${userId}`, {
          service: 'campus-wall-api'
        });
        return [];
      }

      // 格式化标签数据
      const result = user.tags.map(tag => ({
        id: tag.id,
        name: tag.name,
        color: tag.color,
        category: tag.category,
        description: tag.description
      }));

      logger.info(`🗄️ [标签缓存] 数据库查询成功: ${userId}`, {
        service: 'campus-wall-api',
        tagsCount: result.length,
        tags: result.map(t => t.name).join(', ')
      });

      // 💾 3. 将结果缓存到 Redis (30分钟)
      try {
        const tagsCacheTtl = USER.TAGS_CACHE_TTL || CACHE_TTL.LONG;
        await redisClient.setex(cacheKey, tagsCacheTtl, JSON.stringify(result));
        logger.info(`💾 [标签缓存] 成功缓存到Redis: ${userId}`, {
          service: 'campus-wall-api',
          cacheKey,
          ttl: tagsCacheTtl,
          tagsCount: result.length
        });
      } catch (cacheError) {
        logger.warn(`⚠️ [标签缓存] Redis缓存写入失败: ${cacheError.message}`, {
          service: 'campus-wall-api',
          userId
        });
      }

      return result;
    } catch (error) {
      logger.error('❌ [标签缓存] 获取用户标签详情失败:', {
        service: 'campus-wall-api',
        userId,
        error: error.message,
        stack: error.stack
      });
      return []; // 如果获取标签失败，返回空数组而不是抛出错误
    }
  }

  /**
   * 查找用户列表
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 用户列表和分页信息
   */
  async findUsers(options = {}) {
    try {
      const result = await userRepository.findAll(options);
      return {
        list: result.list,
        pagination: {
          total: result.total,
          page: result.page,
          pageSize: result.pageSize,
          totalPages: Math.ceil(result.total / result.pageSize)
        }
      };
    } catch (error) {
      logger.error('查找用户列表失败:', error);
      throw error;
    }
  }

  /**
   * 获取用户设置
   * @param {Number} userId 用户ID
   * @param {Array} attributes 需要返回的字段
   * @returns {Promise<Object>} 用户对象
   */
  async findById(userId, attributes = null) {
    const options = {};
    if (attributes) {
      options.attributes = attributes;
    }
    return await userRepository.findById(userId);
  }

  /**
   * 获取用户设置信息
   * @param {Number} userId 用户ID
   * @returns {Promise<Object>} 包含 settings 字段的用户对象
   */
  async getUserSettings(userId) {
    const user = await userRepository.findByIdWithSettings(userId);
    if (!user) {
      return null;
    }
    return user;
  }

  /**
   * 更新用户设置
   * @param {Number} userId 用户ID
   * @param {Object} settings 设置对象
   * @returns {Promise<Object>} 更新后的用户对象
   */
  async updateUserSettings(userId, settings) {
    const user = await userRepository.findByIdWithSettings(userId);
    if (!user) {
      return null;
    }
    
    // 合并设置
    const currentSettings = user.settings || {};
    const newSettings = { ...currentSettings, ...settings };
    
    // 更新用户
    await userRepository.update(userId, { settings: newSettings });
    
    // 返回更新后的用户
    return await userRepository.findByIdWithSettings(userId);
  }

  /**
   * 更新用户隐私设置
   * @param {Number} userId 用户ID
   * @param {Object} privacySettings 隐私设置
   * @returns {Promise<Object>} 更新后的隐私设置
   */
  async updatePrivacySettings(userId, privacySettings) {
    const user = await userRepository.findByIdWithSettings(userId);
    if (!user) {
      return null;
    }
    
    // 获取当前设置或初始化
    let currentSettings = user.settings || { privacy: {} };
    
    // 更新隐私设置
    currentSettings.privacy = {
      ...currentSettings.privacy,
      ...privacySettings
    };
    
    // 保存到数据库 - 使用 Sequelize 实例方法
    user.settings = currentSettings;
    user.changed('settings', true);
    await user.save();
    
    return currentSettings.privacy;
  }

  /**
   * 获取用户隐私设置
   * @param {Number} userId 用户ID
   * @returns {Promise<Object>} 隐私设置
   */
  async getPrivacySettings(userId) {
    const user = await userRepository.findByIdWithSettings(userId);
    if (!user) {
      return null;
    }
    
    return user.settings.privacy;
  }

  /**
   * 创建用户拒绝记录
   * @param {Object} data 拒绝记录数据
   * @returns {Promise<Object>} 创建的记录
   */
  async createRejectionLog(data) {
    const userRejectionLogRepository = require('../repositories/user-rejection-log.repository');
    return await userRejectionLogRepository.create(data);
  }

  /**
   * 获取用户拒绝记录列表
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 分页结果
   */
  async getRejectionLogs(options = {}) {
    const { page = 1, limit = USER.DEFAULT_REJECTION_LOGS_LIMIT, username, startTime, endTime } = options;
    
    const result = await userRejectionLogRepository.findAndCountAll({
      page,
      limit,
      username,
      startTime,
      endTime
    });

    return {
      list: result.rows,
      total: result.count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(result.count / parseInt(limit))
    };
  }
}

module.exports = new UserService();
