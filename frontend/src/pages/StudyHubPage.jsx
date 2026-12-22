import { useCallback, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  GraduationCap,
  Lightbulb,
  ListChecks,
  Sparkles,
  Target,
} from 'lucide-react';
import { studyHubApi } from '../api/studyHub.api.js';
import { getApiErrorMessage } from '../api/client.js';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import useApiResource from '../hooks/useApiResource.js';

const LEVEL_TONES = { A0: 'green', A1: 'amber', A2: 'blue' };
const ALL_CATEGORIES = 'All';

function PlanOption({ plan, active, onSelect }) {
  return (
    <button
      type="button"
      className={`plan-option card card--interactive${active ? ' plan-option--active' : ''}`}
      aria-pressed={active}
      onClick={() => onSelect(plan.slug)}
    >
      <span className="plan-option__top">
        <span className={`level-pill level-pill--${LEVEL_TONES[plan.levelCode] || 'green'}`}>
          {plan.levelCode || 'All levels'}
        </span>
        <span className="badge badge--outline">
          <CalendarDays aria-hidden="true" />
          {plan.durationWeeks} {plan.durationWeeks === 1 ? 'week' : 'weeks'}
        </span>
      </span>
      <span className="plan-option__title">{plan.title}</span>
      <span className="plan-option__subtitle">{plan.subtitle}</span>
      <span className="plan-option__hours">
        <Clock aria-hidden="true" />
        {plan.weeklyHours}
      </span>
    </button>
  );
}

function PlanDetail({ plan }) {
  return (
    <article className="plan-detail card" aria-labelledby="active-plan-title">
      <header className="plan-detail__head">
        <div className="plan-detail__badges">
          <span className={`level-pill level-pill--${LEVEL_TONES[plan.levelCode] || 'green'}`}>
            {plan.levelCode || 'All levels'}
          </span>
          <span className="badge badge--outline">
            <CalendarDays aria-hidden="true" />
            {plan.durationWeeks} weeks
          </span>
          <span className="badge badge--outline">
            <Clock aria-hidden="true" />
            {plan.weeklyHours}
          </span>
        </div>
        <h3 id="active-plan-title" className="plan-detail__title">
          {plan.title}
        </h3>
        <p className="plan-detail__subtitle">{plan.subtitle}</p>
        <p className="plan-detail__description">{plan.description}</p>
        <p className="plan-detail__focus">
          <Target aria-hidden="true" />
          <span>
            <strong>Focus:</strong> {plan.focus}
          </span>
        </p>
      </header>

      <div className="plan-detail__grid">
        <section className="plan-routine" aria-labelledby="plan-routine-title">
          <h4 id="plan-routine-title" className="plan-detail__section-title">
            <ListChecks aria-hidden="true" />
            Daily routine
          </h4>
          <ul className="plan-routine__list" role="list">
            {(plan.dailyRoutine || []).map((item) => (
              <li className="plan-routine__item" key={item.label}>
                <div className="plan-routine__item-top">
                  <strong>{item.label}</strong>
                  <span className="badge badge--green">{item.minutes} min</span>
                </div>
                <p>{item.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="plan-weeks" aria-labelledby="plan-weeks-title">
          <h4 id="plan-weeks-title" className="plan-detail__section-title">
            <CalendarDays aria-hidden="true" />
            Week-by-week schedule
          </h4>
          <ol className="plan-weeks__list" role="list">
            {(plan.schedule || []).map((week) => (
              <li className="plan-week" key={week.week}>
                <div className="plan-week__marker" aria-hidden="true">
                  {week.week}
                </div>
                <div className="plan-week__body">
                  <div className="plan-week__heading">
                    <span className="plan-week__label">Week {week.week}</span>
                    <h5>{week.title}</h5>
                  </div>
                  <p className="plan-week__goal">{week.goal}</p>
                  <ul className="plan-week__tasks" role="list">
                    {(week.tasks || []).map((task) => (
                      <li key={task}>
                        <CheckCircle2 aria-hidden="true" />
                        <span>{task}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="plan-week__checkpoint">
                    <Flag aria-hidden="true" />
                    <span>
                      <strong>Checkpoint:</strong> {week.checkpoint}
                    </span>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {plan.sourceNote && (
        <footer className="plan-detail__source">
          <GraduationCap aria-hidden="true" />
          <p>{plan.sourceNote}</p>
        </footer>
      )}
    </article>
  );
}

function TipCard({ tip, index }) {
  return (
    <article className="tip-card card">
      <header className="tip-card__head">
        <span className="badge badge--amber">
          <Lightbulb aria-hidden="true" />
          {tip.category}
        </span>
        <span className="tip-card__index" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
      </header>
      <h3 className="tip-card__title">{tip.title}</h3>
      <p className="tip-card__summary">{tip.summary}</p>
      <ul className="tip-card__points" role="list">
        {(tip.points || []).map((point) => (
          <li key={point}>
            <Sparkles aria-hidden="true" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      {(tip.examples || []).length > 0 && (
        <div className="tip-card__examples">
          {tip.examples.map((example) => (
            <p key={example.de} className="tip-card__example">
              <span className="tip-card__example-de" lang="de">
                {example.de}
              </span>
              <span className="tip-card__example-en">{example.en}</span>
            </p>
          ))}
        </div>
      )}
      {tip.sourceNote && (
        <details className="tip-card__source">
          <summary>Source note</summary>
          <p>{tip.sourceNote}</p>
        </details>
      )}
    </article>
  );
}

export default function StudyHubPage() {
  const fetchStudyHub = useCallback(() => studyHubApi.getStudyHub().then((response) => response.data), []);
  const { data, loading, error, reload } = useApiResource(fetchStudyHub);
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);

  const plans = data?.plans || [];
  const tips = data?.tips || [];

  const categories = useMemo(() => {
    const fromTips = tips.map((tip) => tip.category);
    const fromMeta = data?.meta?.tipCategories || [];
    return [ALL_CATEGORIES, ...new Set([...fromMeta, ...fromTips])];
  }, [data, tips]);

  const activePlan = plans.find((plan) => plan.slug === selectedSlug) || plans[0] || null;
  const visibleTips =
    activeCategory === ALL_CATEGORIES ? tips : tips.filter((tip) => tip.category === activeCategory);

  if (loading) return <LoadingBlock message="Loading study plans and easy points…" />;
  if (error) {
    return (
      <ErrorState
        title="We could not load the Study Hub"
        message={getApiErrorMessage(error)}
        onRetry={reload}
      />
    );
  }

  return (
    <div className="study-hub">
      <header className="page-header">
        <div className="page-header__copy">
          <span className="eyebrow">
            <Compass aria-hidden="true" />
            Study Hub
          </span>
          <h1 className="page-header__title">Plans and easy points for steady progress</h1>
          <p className="page-header__subtitle">
            Pick a week-by-week study plan, follow a simple daily routine and collect quick wins with our Easy Points
            tips. Everything here is designed to fit around a busy life.
          </p>
        </div>
        <div className="study-hub__stats card card--padded" aria-label="Study Hub at a glance">
          <div className="study-hub__stat">
            <span className="icon-tile" aria-hidden="true">
              <CalendarDays />
            </span>
            <div>
              <p className="study-hub__stat-value">{plans.length}</p>
              <p className="study-hub__stat-label">study plans</p>
            </div>
          </div>
          <div className="study-hub__stat">
            <span className="icon-tile icon-tile--amber" aria-hidden="true">
              <Lightbulb />
            </span>
            <div>
              <p className="study-hub__stat-value">{tips.length}</p>
              <p className="study-hub__stat-label">easy points</p>
            </div>
          </div>
        </div>
      </header>

      {plans.length === 0 && tips.length === 0 ? (
        <div className="empty-state card">
          <span className="empty-state__icon" aria-hidden="true">
            <Compass />
          </span>
          <h2 className="empty-state__title">The Study Hub is being prepared</h2>
          <p className="empty-state__text">Study plans and easy points will appear here soon.</p>
        </div>
      ) : (
        <>
          {plans.length > 0 && (
            <section className="study-section" aria-labelledby="study-plans-title">
              <div className="study-section__head">
                <div>
                  <h2 id="study-plans-title">Study plans</h2>
                  <p>Choose the plan that matches your level and the time you can realistically commit each week.</p>
                </div>
              </div>

              <div className="plan-picker" role="group" aria-label="Choose a study plan">
                {plans.map((plan) => (
                  <PlanOption
                    key={plan.id}
                    plan={plan}
                    active={activePlan?.slug === plan.slug}
                    onSelect={setSelectedSlug}
                  />
                ))}
              </div>

              {activePlan && <PlanDetail plan={activePlan} />}
            </section>
          )}

          {tips.length > 0 && (
            <section className="study-section" aria-labelledby="easy-points-title">
              <div className="study-section__head">
                <div>
                  <h2 id="easy-points-title">Easy Points</h2>
                  <p>Short, practical tips that give you a quick win in your next study session.</p>
                </div>
              </div>

              <div className="tip-filters" role="group" aria-label="Filter easy points by category">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    className={`filter-chip${activeCategory === category ? ' filter-chip--active' : ''}`}
                    aria-pressed={activeCategory === category}
                    onClick={() => setActiveCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <div className="tips-grid">
                {visibleTips.map((tip) => (
                  <TipCard key={tip.id} tip={tip} index={tips.findIndex((item) => item.id === tip.id)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
