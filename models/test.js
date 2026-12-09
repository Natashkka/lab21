
'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Test extends Model {
    static associate(models) {
      Test.hasMany(models.Question, {
        foreignKey: 'testId',
        as: 'questions',
        onDelete: 'CASCADE'
      });
    }
  }

  Test.init({
    title: DataTypes.STRING,
    topic: DataTypes.STRING,
    legacyQuestions: {
      type: DataTypes.JSONB,
      field: 'questions'
    },
    generatedByAI: DataTypes.BOOLEAN,
    difficulty: DataTypes.STRING,
    status: {
      type: DataTypes.STRING,
      defaultValue: 'ready'
    }
  }, {
    sequelize,
    modelName: 'Test',
  });

  return Test;
};
