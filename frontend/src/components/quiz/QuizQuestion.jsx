import { Check, RotateCcw, X } from 'lucide-react';

export const QUESTION_TYPE_LABELS = {
  SINGLE_CHOICE: 'Single choice',
  MULTIPLE_CHOICE: 'Multiple choice',
  FILL_BLANK: 'Fill in the blank',
  TRANSLATION_EN_DE: 'Translate into German',
  SENTENCE_CONSTRUCTION: 'Build the sentence',
};

export const QUESTION_TYPE_HINTS = {
  SINGLE_CHOICE: 'Choose the one correct answer.',
  MULTIPLE_CHOICE: 'Select every correct answer, then check.',
  FILL_BLANK: 'Type the missing word or phrase.',
  TRANSLATION_EN_DE: 'Write the German sentence.',
  SENTENCE_CONSTRUCTION: 'Tap the words in the correct order. Tap a chosen word to remove it.',
};

export function initialDraftFor(question) {
  if (!question) return null;
  if (question.type === 'MULTIPLE_CHOICE' || question.type === 'SENTENCE_CONSTRUCTION') return [];
  if (question.type === 'FILL_BLANK' || question.type === 'TRANSLATION_EN_DE') return '';
  return null;
}

function optionClassName(option, question, draft, feedback) {
  if (!feedback) return '';
  const isCorrect = (feedback.correctOptions || []).some((item) => item.id === option.id);
  const isSelected =
    question.type === 'SINGLE_CHOICE'
      ? draft === option.id
      : Array.isArray(draft) && draft.includes(option.id);
  if (isCorrect) return ' quiz-option--correct';
  if (isSelected) return ' quiz-option--wrong';
  return '';
}

function ChoiceQuestion({ question, draft, onChange, disabled, feedback }) {
  const isSingle = question.type === 'SINGLE_CHOICE';

  function toggle(optionId) {
    if (isSingle) {
      onChange(optionId);
      return;
    }
    const current = Array.isArray(draft) ? draft : [];
    onChange(current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId]);
  }

  return (
    <div
      className="quiz-options"
      role={isSingle ? 'radiogroup' : 'group'}
      aria-label={isSingle ? 'Answer options' : 'Answer options – select all that apply'}
    >
      {(question.options || []).map((option) => {
        const checked = isSingle
          ? draft === option.id
          : Array.isArray(draft) && draft.includes(option.id);
        const stateClass = optionClassName(option, question, draft, feedback);
        const isCorrect = Boolean(feedback) && (feedback.correctOptions || []).some((item) => item.id === option.id);
        const isWrong = Boolean(feedback) && checked && !isCorrect;

        return (
          <label className={`quiz-option${stateClass}`} key={option.id}>
            <input
              className="quiz-option__control"
              type={isSingle ? 'radio' : 'checkbox'}
              name={`quiz-question-${question.id}`}
              value={option.id}
              checked={checked}
              onChange={() => toggle(option.id)}
              disabled={disabled}
            />
            <span className="quiz-option__text">{option.text}</span>
            {isCorrect && (
              <span className="quiz-option__mark quiz-option__mark--correct" aria-hidden="true">
                <Check />
              </span>
            )}
            {isWrong && (
              <span className="quiz-option__mark quiz-option__mark--wrong" aria-hidden="true">
                <X />
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}

function TextQuestion({ question, draft, onChange, disabled, feedback, onSubmit }) {
  const value = typeof draft === 'string' ? draft : '';
  const isTranslation = question.type === 'TRANSLATION_EN_DE';

  return (
    <div className="quiz-text-answer">
      <label className="form-field">
        <span className="form-field__label">{isTranslation ? 'Your German translation' : 'Your answer'}</span>
        <input
          className="input quiz-text-answer__input"
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !disabled) {
              event.preventDefault();
              onSubmit?.();
            }
          }}
          disabled={disabled}
          placeholder={isTranslation ? 'Write the German sentence…' : 'Type the missing word…'}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck="false"
          aria-invalid={Boolean(feedback) && !feedback.isCorrect}
        />
      </label>
      {!disabled && (
        <p className="form-hint">
          Press Enter to check your answer. Umlauts can also be typed as ae, oe and ue.
        </p>
      )}
    </div>
  );
}

function SentenceQuestion({ question, draft, onChange, disabled }) {
  const bank = Array.isArray(question.wordBank) ? question.wordBank : [];
  const selected = Array.isArray(draft) ? draft : [];
  const used = new Set(selected);

  return (
    <div className="sentence-builder">
      <div
        className={`sentence-builder__answer${selected.length === 0 ? ' sentence-builder__answer--empty' : ''}`}
        aria-live="polite"
        aria-label="Your sentence"
      >
        {selected.length === 0 ? (
          <span className="sentence-builder__placeholder">Tap the words below in the correct order…</span>
        ) : (
          selected.map((bankIndex, position) => (
            <button
              key={`${bankIndex}-${position}`}
              type="button"
              className="sentence-token sentence-token--selected"
              disabled={disabled}
              onClick={() => onChange(selected.filter((_, index) => index !== position))}
              aria-label={`Remove “${bank[bankIndex]}” from position ${position + 1}`}
            >
              {bank[bankIndex]}
            </button>
          ))
        )}
      </div>

      <div className="sentence-builder__bank" role="group" aria-label="Word bank">
        {bank.map((token, index) => (
          <button
            key={`${token}-${index}`}
            type="button"
            className="sentence-token"
            disabled={disabled || used.has(index)}
            onClick={() => onChange([...selected, index])}
          >
            {token}
          </button>
        ))}
      </div>

      {!disabled && selected.length > 0 && (
        <button type="button" className="btn btn--ghost btn--sm sentence-builder__clear" onClick={() => onChange([])}>
          <RotateCcw aria-hidden="true" />
          Clear sentence
        </button>
      )}
    </div>
  );
}

export default function QuizQuestion({ question, draft, onChange, disabled = false, feedback = null, onSubmit }) {
  if (!question) return null;

  if (question.type === 'SINGLE_CHOICE' || question.type === 'MULTIPLE_CHOICE') {
    return (
      <ChoiceQuestion
        question={question}
        draft={draft}
        onChange={onChange}
        disabled={disabled}
        feedback={feedback}
      />
    );
  }

  if (question.type === 'FILL_BLANK' || question.type === 'TRANSLATION_EN_DE') {
    return (
      <TextQuestion
        question={question}
        draft={draft}
        onChange={onChange}
        disabled={disabled}
        feedback={feedback}
        onSubmit={onSubmit}
      />
    );
  }

  if (question.type === 'SENTENCE_CONSTRUCTION') {
    return <SentenceQuestion question={question} draft={draft} onChange={onChange} disabled={disabled} />;
  }

  return <p className="form-hint">This question type is not supported yet.</p>;
}
