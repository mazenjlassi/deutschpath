import { CheckCircle2, Lightbulb, XCircle } from 'lucide-react';
import PracticeSection from './PracticeSection.jsx';

const EYEBROWS = {
  OBJECTIVES: 'Your goal',
  GRAMMAR: 'Grammar',
  EXAMPLES: 'Examples',
  COMMON_MISTAKES: 'Watch out',
  PRACTICE: 'Practice',
};

function ObjectivesSection({ section }) {
  const items = Array.isArray(section.content?.items) ? section.content.items : [];

  return (
    <section className="lesson-block card card--padded" id={`section-${section.id}`}>
      <header className="lesson-block__head">
        <span className="eyebrow">{EYEBROWS.OBJECTIVES}</span>
        <h2>{section.title}</h2>
      </header>
      <ul className="objective-list" role="list">
        {items.map((item) => (
          <li key={item}>
            <CheckCircle2 aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GrammarSection({ section }) {
  const paragraphs = Array.isArray(section.content?.paragraphs) ? section.content.paragraphs : [];
  const keyPoints = Array.isArray(section.content?.keyPoints) ? section.content.keyPoints : [];
  const tables = Array.isArray(section.content?.tables) ? section.content.tables : [];

  return (
    <section className="lesson-block card card--padded" id={`section-${section.id}`}>
      <header className="lesson-block__head">
        <span className="eyebrow">{EYEBROWS.GRAMMAR}</span>
        <h2>{section.title}</h2>
      </header>

      <div className="grammar-copy">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      {keyPoints.length > 0 && (
        <div className="key-points">
          <p className="key-points__label">
            <Lightbulb aria-hidden="true" />
            Remember this
          </p>
          <ul role="list">
            {keyPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      )}

      {tables.map((table, index) => (
        <div className="grammar-table-wrap" key={`${table.caption || 'table'}-${index}`}>
          <table className="grammar-table">
            {table.caption && <caption>{table.caption}</caption>}
            <thead>
              <tr>
                {(table.headers || []).map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(table.rows || []).map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}

function ExamplesSection({ section }) {
  const items = Array.isArray(section.content?.items) ? section.content.items : [];

  return (
    <section className="lesson-block card card--padded" id={`section-${section.id}`}>
      <header className="lesson-block__head">
        <span className="eyebrow">{EYEBROWS.EXAMPLES}</span>
        <h2>{section.title}</h2>
      </header>
      <ul className="example-list" role="list">
        {items.map((item) => (
          <li className="example-row" key={`${item.de}-${item.en}`}>
            <span className="example-row__lang" aria-hidden="true">
              DE
            </span>
            <div>
              <p className="example-row__de" lang="de">
                {item.de}
              </p>
              <p className="example-row__en">{item.en}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CommonMistakesSection({ section }) {
  const items = Array.isArray(section.content?.items) ? section.content.items : [];

  return (
    <section className="lesson-block card card--padded" id={`section-${section.id}`}>
      <header className="lesson-block__head">
        <span className="eyebrow">{EYEBROWS.COMMON_MISTAKES}</span>
        <h2>{section.title}</h2>
      </header>
      <div className="mistake-list">
        {items.map((item, index) => (
          <article className="mistake-card" key={`${item.wrong}-${index}`}>
            <div className="mistake-card__row mistake-card__row--wrong">
              <XCircle aria-hidden="true" />
              <div>
                <span className="mistake-card__label">Common mistake</span>
                <p lang="de">{item.wrong}</p>
              </div>
            </div>
            <div className="mistake-card__row mistake-card__row--right">
              <CheckCircle2 aria-hidden="true" />
              <div>
                <span className="mistake-card__label">Better German</span>
                <p lang="de">{item.right}</p>
              </div>
            </div>
            <p className="mistake-card__why">{item.why}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function LessonSection({ section }) {
  switch (section.type) {
    case 'OBJECTIVES':
      return <ObjectivesSection section={section} />;
    case 'GRAMMAR':
      return <GrammarSection section={section} />;
    case 'EXAMPLES':
      return <ExamplesSection section={section} />;
    case 'COMMON_MISTAKES':
      return <CommonMistakesSection section={section} />;
    case 'PRACTICE':
      return <PracticeSection section={section} />;
    default:
      return null;
  }
}
