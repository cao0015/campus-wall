const bcrypt = require('bcryptjs');
const { sequelize, Category, User } = require('../src/models');

const categories = ['活动', '求助', '失物招领', '二手市场', '招聘兼职', '情感'];

async function initDatabase() {
  const username = process.env.INIT_ADMIN_USERNAME || 'admin';
  const password = process.env.INIT_ADMIN_PASSWORD || '';
  const email = process.env.INIT_ADMIN_EMAIL || '';

  if (!/^[a-zA-Z0-9_]{3,50}$/.test(username) || password.length < 12 || password.length > 30 || !email) {
    throw new Error('Set INIT_ADMIN_EMAIL, INIT_ADMIN_PASSWORD (12–30 characters) and optionally INIT_ADMIN_USERNAME (3–50 letters, digits or underscores).');
  }

  // The database must already exist. Create missing tables without altering existing ones.
  await sequelize.sync();
  await sequelize.transaction(async (transaction) => {
    const existing = await User.findOne({ where: { username }, paranoid: false, transaction });
    if (existing && (existing.role !== 'admin' || existing.isSoftDeleted() || existing.is_disabled)) {
      throw new Error('The requested administrator username is already in use. Choose another one.');
    }

    if (!existing) {
      await User.create({
        username,
        password: await bcrypt.hash(password, 10),
        nickname: '系统管理员',
        email,
        role: 'admin',
        status: 'active'
      }, { transaction });
    }

    if (await Category.count({ paranoid: false, transaction }) === 0) {
      await Category.bulkCreate(categories.map((name, index) => ({ name, sort: index + 1 })), { transaction });
    }
  });

  console.log('Database initialized. Existing administrator passwords were preserved.');
}

initDatabase()
  .finally(() => sequelize.close())
  .catch((error) => {
    console.error('Database initialization failed:', error.message);
    process.exitCode = 1;
  });
