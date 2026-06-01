import { useState } from "react";
import VictorianButton from 'web/cmn/button.jsx';

// oxlint-disable-next-line import/no-unassigned-import
import './questions.css';

export default function Questions({ questions, initialQuestion, initialAnswers, onAnswer, onGoToQuestion, onFinish }) {
  const [current, setCurrent] = useState(initialQuestion ?? 0);
  const [answers, setAnswers] = useState(() => {
    const base = Array(questions.length).fill(null);
    const saved = initialAnswers ?? [];
    for (let i = 0; i < saved.length && i < base.length; i++) {
      if (saved[i] !== null && saved[i] !== undefined) base[i] = saved[i];
    }
    return base;
  });
  const [showResult, setShowResult] = useState(false);

  const question = questions[current];
  const isLast = current === questions.length - 1;
  const allAnswered = answers.every(a => a !== null);

  function pickOption(optIndex) {
    setAnswers(prev => {
      const next = [...prev];
      next[current] = optIndex;
      return next;
    });
    onAnswer(current, optIndex);
  }

  function goNext() {
    if (isLast) return;
    const next = current + 1;
    setCurrent(next);
    onGoToQuestion(next);
  }

  function goPrev() {
    if (current === 0) return;
    const prev = current - 1;
    setCurrent(prev);
    onGoToQuestion(prev);
  }

  function handleSubmit() {
    setShowResult(true);
  }

  if (showResult) {
    return (
      <Results
        questions={questions}
        answers={answers}
        onFinish={() => onFinish(answers)}
      />
    );
  }

  return (
    <div className="questions-root">
      <div className="questions-header">
        <div className="questions-label">ВОПРОС</div>
        <div className="questions-counter">{current + 1} / {questions.length}</div>
      </div>

      <div className="questions-progress">
        {questions.map((_, i) => (
          <div
            key={i}
            className={`questions-progress-dot ${i === current ? 'active' : ''} ${answers[i] !== null ? 'done' : ''}`}
          />
        ))}
      </div>

      <div className="questions-card">
        <div className="questions-text">{question.text}</div>

        <div className="questions-options">
          {question.options.map((opt, i) => (
            <button
              key={i}
              className={`questions-option ${answers[current] === i ? 'selected' : ''}`}
              onClick={() => pickOption(i)}
            >
              <span className="questions-option-letter">
                {String.fromCharCode(1040 + i)}
              </span>
              <span className="questions-option-text">{opt}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="questions-nav">
        <VictorianButton
          variant="wood"
          onClick={goPrev}
          disabled={current === 0}
          style={{ visibility: current === 0 ? 'hidden' : 'visible' }}
        >
          Назад
        </VictorianButton>

        {isLast ? (
          <VictorianButton
            variant="gold"
            onClick={handleSubmit}
            disabled={!allAnswered}
          >
            Завершить
          </VictorianButton>
        ) : (
          <VictorianButton
            variant="green"
            onClick={goNext}
            disabled={answers[current] === null}
          >
            Далее
          </VictorianButton>
        )}
      </div>
    </div>
  );
}

function Results({ questions, answers, onFinish }) {
  return (
    <div className="questions-root">
      <div className="questions-header">
        <div className="questions-label">ВАШИ ОТВЕТЫ</div>
      </div>

      <div className="questions-results-list">
        {questions.map((q, i) => (
          <div key={i} className="questions-result-item">
            <div className="questions-result-number">{i + 1}</div>
            <div className="questions-result-content">
              <div className="questions-result-text">{q.text}</div>
              <div className="questions-result-answer">
                {answers[i] !== null ? q.options[answers[i]] : '—'}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="questions-nav" style={{ justifyContent: 'center' }}>
        <VictorianButton variant="green" onClick={onFinish}>
          Завершить расследование
        </VictorianButton>
      </div>
    </div>
  );
}