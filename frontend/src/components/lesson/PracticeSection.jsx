import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function PracticeSection({ section }) {
  const [revealed, setRevealed] = useState({});
  const exercises = Array.isArray(section.content?.exercises) ? section.content.exercises : [];

  function toggle(key) {
    setRevealed((current) => ({ ...current, [key]: !current[key] }));
  }

  return (
    <section className="lesson-block card card--padded" id={`section-${section.id}`}>
      <header className="lesson-block__head">
        <span className="eyebrow">Practice</span>
        <h2>{section.title}</h2>
      </header>

      <div className="practice-list">
        {exercises.map((exercise, exerciseIndex) => (
          <div className="practice-exercise" key={`${exercise.title}-${exerciseIndex}`}>
            <h3>{exercise.title}</h3>
            {exercise.instruction && <p className="practice-instruction">{exercise.instruction}</p>}

            <ol className="practice-items">
              {(exercise.items || []).map((item, itemIndex) => {
                const key = `${exerciseIndex}-${itemIndex}`;
                const isRevealed = Boolean(revealed[key]);

                return (
                  <li className="practice-item" key={key}>
                    <div className="practice-item__top">
                      <div className="practice-item__prompt">
                        <span className="practice-item__num" aria-hidden="true">
                          {itemIndex + 1}
                        </span>
                        <p>{item.prompt}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm practice-item__toggle"
                        onClick={() => toggle(key)}
                        aria-expanded={isRevealed}
                      >
                        {isRevealed ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                        {isRevealed ? 'Hide answer' : 'Show answer'}
                      </button>
                    </div>

                    {!isRevealed && item.hint && <p className="practice-item__hint">Hint: {item.hint}</p>}

                    {isRevealed && (
                      <div className="practice-item__answer">
                        <CheckCircle2 aria-hidden="true" />
                        <p>
                          <strong>Sample answer:</strong> {item.answer}
                        </p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
