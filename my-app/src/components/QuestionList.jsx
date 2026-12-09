import { useState } from 'react';

export default function QuestionList({ questions, onClose }) {
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);

  if (!questions || questions.length === 0) {
    return (
      <div className="question-list-container">
        <p>В этом тесте пока нет вопросов.</p>
        <button onClick={onClose} className="btn-close">Закрыть</button>
      </div>
    );
  }

  const handleSelect = (questionId, optionIndex) => {
    if (showResults) return;
    setSelectedAnswers({ ...selectedAnswers, [questionId]: optionIndex });
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctAnswer) correct++;
    });
    return correct;
  };

  return (
    <div className="question-list-container">
      <div className="question-list-header">
        <h2>Тест: {questions.length} вопросов</h2>
        <button onClick={onClose} className="btn-close">✕ Закрыть</button>
      </div>

      <ul className="questions">
        {questions.map((question, index) => {
          const selectedOption = selectedAnswers[question.id];
          const isCorrect = showResults && selectedOption === question.correctAnswer;
          const isWrong = showResults && selectedOption !== undefined && selectedOption !== question.correctAnswer;

          return (
            <li key={question.id} className={`question-item ${showResults ? (isCorrect ? 'correct' : isWrong ? 'wrong' : '') : ''}`}>
              <p className="question-text"><strong>{index + 1}. {question.question}</strong></p>
              <div className="options">
                {question.options.map((option, optIndex) => {
                  let optionClass = 'option';
                  if (selectedOption === optIndex) optionClass += ' selected';
                  if (showResults && optIndex === question.correctAnswer) optionClass += ' correct-answer';
                  if (showResults && isWrong && selectedOption === optIndex) optionClass += ' wrong-answer';

                  return (
                    <label key={optIndex} className={optionClass}>
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        checked={selectedOption === optIndex}
                        onChange={() => handleSelect(question.id, optIndex)}
                        disabled={showResults}
                      />
                      {option}
                    </label>
                  );
                })}
              </div>
              {showResults && isWrong && (
                <p className="explanation">Правильный ответ: <b>{question.options[question.correctAnswer]}</b></p>
              )}
            </li>
          );
        })}
      </ul>

      <div className="question-actions">
        {!showResults ? (
          <button 
            className="btn-submit" 
            onClick={() => setShowResults(true)}
            disabled={Object.keys(selectedAnswers).length !== questions.length}
          >
            Проверить ответы
          </button>
        ) : (
          <div className="results">
            <h3>Результат: {calculateScore()} из {questions.length}</h3>
            <button className="btn-reset" onClick={() => { setSelectedAnswers({}); setShowResults(false); }}>
              Пройти заново
            </button>
          </div>
        )}
      </div>
    </div>
  );
}