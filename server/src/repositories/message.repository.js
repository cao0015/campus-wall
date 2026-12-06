const { Message, User, Post, Comment, MessageRead, sequelize } = require('../models');
const { Op, fn, col } = require('sequelize');
const { INTERACTION_TYPES, NOTIFICATION_TYPES } = require('../constants/notification-types');
const logger = require('../../config/logger');

/**
 * 消息数据访问层
 */
class MessageRepository {
  /**
   * 创建消息
   * @param {Object} messageData 消息数据
   * @returns {Promise<Object>} 创建的消息对象
   */
  async create(messageData) {
    logger.info('📝 [MessageRepository] 开始创建消息');
    
    try {
      const message = await Message.create(messageData);
      logger.info('✅ [MessageRepository] 消息创建成功，ID:', message.id);
      
      // 直接返回创建的消息对象，避免重新查询的时序问题
      const result = {
        id: message.id,
        type: message.type,
        sub_type: message.sub_type,
        title: message.title,
        content: message.content,
        sender_id: message.sender_id,
        receiver_id: message.receiver_id,
        post_id: message.post_id || null,
        comment_id: message.comment_id || null,
        is_read: message.is_read || false,
        createdAt: message.createdAt,
        updatedAt: message.updatedAt
      };
      
      return result;
      
    } catch (error) {
      logger.error('❌ [MessageRepository] 创建消息失败:', error);
      throw error;
    }
  }

  /**
   * 根据ID查找消息
   * @param {String} id 消息ID
   * @returns {Promise<Object>} 消息对象
   */
  async findById(id) {
    return await Message.findOne({
      where: { id, type: { [Op.in]: NOTIFICATION_TYPES } },
      attributes: ['id', 'type', 'sub_type', 'title', 'content', 'sender_id', 'receiver_id', 'post_id', 'comment_id', 'is_read', 'createdAt', 'updatedAt'],
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'nickname', 'avatar']
        },
        {
          model: User,
          as: 'receiver',
          attributes: ['id', 'username', 'nickname', 'avatar']
        },
        {
          model: Post,
          as: 'post',
          attributes: ['id', 'title']
        },
        {
          model: Comment,
          as: 'comment',
          attributes: ['id', 'content']
        }
      ]
    });
  }

  /**
   * 获取用户的消息列表
   * @param {String} userId 用户ID
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 分页结果
   */
  async findByUserId(userId, options = {}) {
    const {
      page = 1,
      pageSize = 20,
      isRead = null,
      type = null,
      startDate = null,
      endDate = null
    } = options;

    const interactionTypes = type && type !== 'interactive' ? [type] : INTERACTION_TYPES;
    const interactions = { receiver_id: userId, type: { [Op.in]: interactionTypes } };
    const system = { type: 'system' };
    if (isRead !== null) {
      interactions.is_read = isRead;
      system['$messageReads.id$'] = isRead ? { [Op.ne]: null } : null;
    }

    const where = type === 'system' ? system
      : type ? interactions
      : { [Op.or]: [interactions, system] };

    // 时间范围
    if (startDate && endDate) {
      where.created_at = {
        [Op.between]: [startDate, endDate]
      };
    } else if (startDate) {
      where.created_at = {
        [Op.gte]: startDate
      };
    } else if (endDate) {
      where.created_at = {
        [Op.lte]: endDate
      };
    }

    const { rows, count } = await Message.findAndCountAll({
      where,
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: [['created_at', 'DESC'], ['id', 'DESC']],
      // 每个用户对同一系统通知最多一条阅读记录，可以直接分页。
      subQuery: false,
      distinct: true,
      attributes: ['id', 'type', 'sub_type', 'title', 'content', 'sender_id', 'receiver_id', 'post_id', 'comment_id', 'is_read', 'createdAt', 'updatedAt'],
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'nickname', 'avatar']
        },
        {
          model: Post,
          as: 'post',
          attributes: ['id', 'title']
        },
        {
          model: Comment,
          as: 'comment',
          attributes: ['id', 'content']
        },
        {
          model: MessageRead,
          as: 'messageReads',
          where: { user_id: userId },
          required: false, // LEFT JOIN，系统消息可能没有阅读记录
          attributes: ['read_at']
        }
      ]
    });

    // 处理消息的已读状态
    const processedRows = rows.map(message => {
      let isRead = message.is_read;
      
      // 对于系统消息，检查用户的个人阅读状态
      if (message.type === 'system') {
        isRead = Boolean(message.messageReads?.length);
      }
      
      return {
        ...message.toJSON(),
        is_read: isRead
      };
    });

    return {
      list: processedRows,
      pagination: {
        page: parseInt(page, 10),
        pageSize: parseInt(pageSize, 10),
        total: count
      }
    };
  }

  /**
   * 标记消息为已读
   * @param {String} id 消息ID
   * @returns {Promise<Boolean>} 是否成功
   */
  async markAsRead(id) {
    const result = await Message.update(
      { is_read: true },
      { where: { id, is_read: false, type: { [Op.in]: INTERACTION_TYPES } } }
    );
    return result[0] > 0;
  }

  /**
   * 批量标记消息为已读
   * @param {String} userId 用户ID
   * @param {Array<String>} ids 消息ID数组，为空则标记所有消息
   * @param {String} type 消息类型，可选，如果指定则按类型标记
   * @returns {Promise<Number>} 标记的消息数量
   */
  async markMultipleAsRead(userId, ids = [], type = null) {
    if (type === 'system') {
      // 系统消息：在 message_reads 表中创建阅读记录
      return await this.markSystemMessagesAsRead(userId, ids);
    }
    
    const where = {
      receiver_id: userId,
      is_read: false,
      type: { [Op.in]: type && type !== 'interactive' ? [type] : INTERACTION_TYPES }
    };

    if (ids.length > 0) {
      where.id = { [Op.in]: ids };
    }

    const result = await Message.update(
      { is_read: true },
      { where }
    );

    const systemCount = type ? 0 : await this.markSystemMessagesAsRead(userId, ids);
    return result[0] + systemCount;
  }

  /**
   * 标记系统消息为已读
   * @param {String} userId 用户ID
   * @param {Array<String>} messageIds 消息ID数组，为空则标记所有系统消息
   * @returns {Promise<Number>} 标记的消息数量
   */
  async markSystemMessagesAsRead(userId, messageIds = []) {
    let systemMessages;
    
    if (messageIds && messageIds.length > 0) {
      // 标记指定的系统消息
      systemMessages = await Message.findAll({
        where: {
          id: { [Op.in]: messageIds },
          type: 'system'
        },
        attributes: ['id']
      });
    } else {
      // 标记所有系统消息
      systemMessages = await Message.findAll({
        where: { type: 'system' },
        attributes: ['id']
      });
    }

    if (systemMessages.length === 0) {
      return 0;
    }

    // 获取用户还未阅读的系统消息
    const alreadyReadIds = await MessageRead.findAll({
      where: {
        user_id: userId,
        message_id: { [Op.in]: systemMessages.map(m => m.id) }
      },
      attributes: ['message_id']
    });

    const alreadyReadIdSet = new Set(alreadyReadIds.map(r => r.message_id));
    const unreadMessages = systemMessages.filter(m => !alreadyReadIdSet.has(m.id));

    if (unreadMessages.length === 0) {
      return 0;
    }

    // 批量创建阅读记录
    const readRecords = unreadMessages.map(message => ({
      user_id: userId,
      message_id: message.id,
      read_at: new Date()
    }));

    await MessageRead.bulkCreate(readRecords, {
      ignoreDuplicates: true // 避免重复记录
    });

    return unreadMessages.length;
  }

  /**
   * 删除消息
   * @param {String} id 消息ID
   * @returns {Promise<Boolean>} 是否成功删除
   */
  async delete(id) {
    const result = await Message.destroy({ where: { id, type: { [Op.in]: INTERACTION_TYPES } } });
    return result > 0;
  }

  /**
   * 批量删除消息
   * @param {String} userId 用户ID
   * @param {Array<String>} ids 消息ID数组，为空则删除所有消息
   * @returns {Promise<Number>} 删除的消息数量
   */
  async deleteMultiple(userId, ids = []) {
    const where = { receiver_id: userId, type: { [Op.in]: INTERACTION_TYPES } };

    if (ids && ids.length > 0) {
      where.id = {
        [Op.in]: ids
      };
    }

    return await Message.destroy({ where });
  }

  async countUnreadSystemMessages(userId) {
    const [total, read] = await Promise.all([
      Message.count({ where: { type: 'system' } }),
      MessageRead.count({
        where: { user_id: userId },
        include: [{ model: Message, as: 'message', where: { type: 'system' }, attributes: [] }]
      })
    ]);
    return Math.max(0, total - read);
  }

  async countUnread(userId, type) {
    if (type === 'system') {
      return this.countUnreadSystemMessages(userId);
    }

    const types = type === 'interactive' ? INTERACTION_TYPES : [type];
    return Message.count({
      where: { receiver_id: userId, type: { [Op.in]: types }, is_read: false }
    });
  }

  async getUnreadSummary(userId) {
    const [interactions, system] = await Promise.all([
      Message.findAll({
        where: { receiver_id: userId, is_read: false, type: { [Op.in]: INTERACTION_TYPES } },
        attributes: ['type', [fn('COUNT', col('id')), 'count']],
        group: ['type'],
        raw: true
      }),
      this.countUnreadSystemMessages(userId)
    ]);

    const byType = Object.fromEntries(INTERACTION_TYPES.map(type => [type, 0]));
    for (const { type, count } of interactions) {
      byType[type] = Number(count);
    }
    byType.system = system;
    return { count: Object.values(byType).reduce((sum, count) => sum + count, 0), byType };
  }

  /**
   * 获取系统消息列表（管理员使用）
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 分页结果
   */
  async findSystemMessages(options = {}) {
    const {
      page = 1,
      pageSize = 10,
      type = null,
      searchQuery = null,
      startDate = null,
      endDate = null
    } = options;

    // 构建查询条件
    const where = {
      type: 'system'
    };

    // 消息子类型（通过title中的前缀或者额外字段区分）
    if (type && type !== '') {
      // 这里可以根据你的实际需求调整，比如添加sub_type字段或通过title匹配
      where.title = {
        [Op.like]: `%${type}%`
      };
    }

    // 标题搜索
    if (searchQuery && searchQuery !== '') {
      where.title = {
        [Op.like]: `%${searchQuery}%`
      };
    }

    // 时间范围
    if (startDate && endDate) {
      where.created_at = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const { rows, count } = await Message.findAndCountAll({
      where,
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize),
      order: [['created_at', 'DESC']],
      attributes: ['id', 'title', 'content', 'sender_id', 'sub_type', 'createdAt', 'updatedAt'],
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'nickname'],
          required: false
        }
      ]
    });

    // 计算统计信息，避免 N+1 查询
    const messageIds = rows.map(message => message.id);
    const statsMap = await this.getSystemMessageStatsBatch(messageIds);

    const formattedRows = rows.map((message) => {
      const stats = statsMap[message.id] || { readCount: 0, totalCount: 0 };
      
      return {
        id: message.id,
        title: message.title,
        content: message.content,
        type: message.sub_type || 'other', // 使用数据库中的子类型
        sender: message.sender ? message.sender.nickname || message.sender.username : '系统管理员',
        targetGroup: '所有用户', // 可以后续扩展支持定向发送
        sendTime: message.createdAt,
        readCount: stats.readCount,
        totalCount: stats.totalCount,
        createdAt: message.createdAt,
        updatedAt: message.updatedAt
      };
    });

    return {
      rows: formattedRows,
      total: count
    };
  }

  /**
   * 获取系统消息的阅读统计
   * @param {String} messageId 消息ID
   * @returns {Promise<Object>} 统计信息
   */
  async getSystemMessageStats(messageId) {
    const { User } = require('../models');
    
    // 获取非管理员的活跃用户总数
    const totalUsers = await User.count({
      where: {
        status: 'active',
        role: {
          [Op.ne]: 'admin' // 排除管理员
        }
      }
    });

    // 获取已阅读该消息的非管理员用户数
    const readCount = await MessageRead.count({
      where: { message_id: messageId },
      include: [{
        model: User,
        as: 'user',
        where: {
          status: 'active',
          role: {
            [Op.ne]: 'admin' // 排除管理员
          }
        },
        attributes: []
      }]
    });

    return {
      readCount,
      totalCount: totalUsers
    };
  }

  /**
   * 批量获取系统消息阅读统计，避免 N+1 查询
   * @param {String[]} messageIds 消息ID数组
   * @returns {Promise<Object>} 按消息ID索引的统计数据
   */
  async getSystemMessageStatsBatch(messageIds = []) {
    if (!Array.isArray(messageIds) || messageIds.length === 0) {
      return {};
    }

    const uniqueMessageIds = [...new Set(messageIds)];
    const { User } = require('../models');

    const totalUsers = await User.count({
      where: {
        status: 'active',
        role: {
          [Op.ne]: 'admin'
        }
      }
    });

    const readCounts = await MessageRead.findAll({
      attributes: [
        'message_id',
        [sequelize.fn('COUNT', sequelize.col('MessageRead.id')), 'readCount']
      ],
      where: {
        message_id: {
          [Op.in]: uniqueMessageIds
        }
      },
      include: [{
        model: User,
        as: 'user',
        where: {
          status: 'active',
          role: {
            [Op.ne]: 'admin'
          }
        },
        attributes: []
      }],
      group: ['message_id'],
      raw: true
    });

    const statsMap = {};
    uniqueMessageIds.forEach(id => {
      statsMap[id] = {
        readCount: 0,
        totalCount: totalUsers
      };
    });

    readCounts.forEach(row => {
      if (statsMap[row.message_id]) {
        statsMap[row.message_id].readCount = parseInt(row.readCount, 10);
      }
    });

    return statsMap;
  }

  /**
   * 从消息标题提取类型
   * @param {String} title 消息标题
   * @returns {String} 消息类型
   */
  extractMessageType(title) {
    if (title.includes('维护') || title.includes('升级')) return 'announcement';
    if (title.includes('活动') || title.includes('功能')) return 'event';
    if (title.includes('提醒') || title.includes('注意')) return 'reminder';
    if (title.includes('警告') || title.includes('违规')) return 'warning';
    return 'other';
  }

  /**
   * 获取系统消息接收者列表
   * @param {String} messageId 消息ID
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 分页结果
   */
  async getSystemMessageRecipients(messageId, options = {}) {
    const {
      page = 1,
      pageSize = 10,
      isRead = null
    } = options;

    // 系统消息是广播给所有用户的，这里获取所有活跃用户
    const { User } = require('../models');
    
    const where = {
      status: 'active'
    };

    const { rows, count } = await User.findAndCountAll({
      where,
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize),
      order: [['created_at', 'DESC']],
      attributes: ['id', 'username', 'nickname', 'avatar', 'createdAt']
    });

    // 模拟阅读状态，实际应该从消息阅读记录表查询
    const formattedRows = rows.map(user => {
      const mockIsRead = Math.random() > 0.3; // 随机70%已读
      return {
        userId: user.id,
        nickname: user.nickname || user.username,
        username: user.username,
        avatar: user.avatar,
        isRead: isRead !== null ? (isRead === 'true') : mockIsRead,
        readAt: mockIsRead ? new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString() : null
      };
    });

    // 如果有阅读状态筛选，进行过滤
    let filteredRows = formattedRows;
    if (isRead !== null && isRead !== '') {
      const readStatus = isRead === 'true';
      filteredRows = formattedRows.filter(user => user.isRead === readStatus);
    }

    return {
      rows: filteredRows,
      total: isRead !== null ? filteredRows.length : count
    };
  }

  /**
   * 删除系统消息
   * @param {String} messageId 消息ID
   * @returns {Promise<Boolean>} 是否成功删除
   */
  async deleteSystemMessage(messageId) {
    const result = await Message.destroy({
      where: {
        id: messageId,
        type: 'system'
      }
    });
    return result > 0;
  }

  /**
   * 获取系统消息统计数据
   * @returns {Promise<Object>} 统计信息
   */
  async getSystemMessageStatsOverall() {
    const totalMessages = await Message.count({
      where: { type: 'system' }
    });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const todayMessages = await Message.count({
      where: {
        type: 'system',
        created_at: {
          [Op.gte]: todayStart
        }
      }
    });

    const { User } = require('../models');
    const totalUsers = await User.count({
      where: { 
        status: 'active',
        role: {
          [Op.ne]: 'admin' // 排除管理员
        }
      }
    });

    return {
      totalMessages,
      todayMessages,
      pendingMessages: 0, // 暂时不支持定时消息
      totalRecipients: totalUsers,
      totalReadCount: Math.floor(totalUsers * totalMessages * 0.7),
      averageReadRate: 70.0
    };
  }
}

module.exports = new MessageRepository();
