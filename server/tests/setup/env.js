// Tests import the normal Sequelize and JWT configuration without connecting
// to the database or using deployment credentials.
process.env.NODE_ENV = 'test';
process.env.DB_PASSWORD = 'unit-test-placeholder';
process.env.JWT_SECRET = 'unit-test-secret-placeholder';
