require('dotenv').config();

const ENV = process.env.NODE_ENV || 'development';

module.exports = {
  development: localDbConfig(3306),
  test: localDbConfig(3307, { logging: false }),
  production: process.env.DATABASE_URL
};

function localDbConfig(port, extra) {
  return Object.assign({
    username: requiredCredential('DB_USERNAME'),
    password: requiredCredential('DB_PASSWORD'),
    database: 'clean_node_ddd',
    host: '127.0.0.1',
    dialect: 'mysql',
    port: port
  }, extra);
}

function requiredCredential(name) {
  const value = process.env[name];

  if (ENV !== 'production' && !value) {
    throw new Error(
      `${name} is not set. Copy .env.example to .env in the repository root and fill in real values, or export ${name} in your shell. See .env.example for every required variable.`
    );
  }

  return value;
}
