'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Question extends Model {
    static associate(models) {
      Question.belongsTo(models.Test, {
        foreignKey: 'testId',
        as: 'test'
      });
    }
  }

  Question.init(
    {
      testId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      question: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      options: {
        type: DataTypes.JSONB,
        allowNull: false
      },
      correctAnswer: {
        type: DataTypes.INTEGER,
        allowNull: false
      }
    },
    {
      sequelize,
      modelName: 'Question'
    }
  );

  return Question;
};