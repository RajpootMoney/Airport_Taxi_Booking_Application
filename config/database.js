import { Sequelize } from 'sequelize';

const sequelize = new Sequelize(
  'skymove_db',
  'your_username',
  'your_password',
  {
    host: 'localhost',
    dialect: 'postgres',
  }
);

export default sequelize;
