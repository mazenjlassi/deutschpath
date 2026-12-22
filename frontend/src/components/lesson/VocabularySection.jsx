import { BookOpen } from 'lucide-react';
import { titleCase } from '../../utils/format.js';

function articleTone(article) {
  if (!article) return '';
  return `vocab-article--${article.toLowerCase()}`;
}

export default function VocabularySection({ vocabulary }) {
  if (!vocabulary || vocabulary.length === 0) return null;

  return (
    <section className="lesson-block card card--padded" id="lesson-vocabulary">
      <header className="lesson-block__head lesson-block__head--row">
        <div>
          <span className="eyebrow">Vocabulary</span>
          <h2>Words from this lesson</h2>
        </div>
        <span className="badge badge--green">
          <BookOpen aria-hidden="true" />
          {vocabulary.length} words
        </span>
      </header>

      <div className="lesson-vocab-grid">
        {vocabulary.map((word) => (
          <article className="lesson-vocab-item" key={word.id}>
            <div className="lesson-vocab-item__top">
              <h3 lang="de">
                {word.article && (
                  <span className={`vocab-article ${articleTone(word.article)}`.trim()}>{word.article} </span>
                )}
                {word.german}
              </h3>
              <span className="badge">{titleCase(word.wordType)}</span>
            </div>

            <p className="lesson-vocab-item__english">{word.english}</p>
            <p className="lesson-vocab-item__pron">/{word.pronunciation}/</p>
            {word.plural && (
              <p className="lesson-vocab-item__plural">
                <span>Plural:</span> {word.plural}
              </p>
            )}

            {word.exampleDe && (
              <div className="lesson-vocab-item__example">
                <p lang="de">{word.exampleDe}</p>
                {word.exampleEn && <p>{word.exampleEn}</p>}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
