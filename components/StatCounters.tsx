import './stat-counters.scss';

export type Tone = 'fail' | 'warn' | 'pass' | 'neutral';

export interface StatCounter {
  id: string;
  label: string;
  value: number;
  tone: Tone;
}

// Large counters at the top of an audit: colored only when they count something.
export function StatCounters({ counters }: { counters: StatCounter[] }) {
  return (
    <dl className="stat-counters">
      {counters.map((counter) => (
        <div
          key={counter.id}
          className={
            counters.length === 4
              ? 'stat-counters__item stat-counters__item--quarter'
              : 'stat-counters__item'
          }
        >
          <dt className="stat-counters__label">{counter.label}</dt>
          <dd
            className={
              counter.value > 0 && counter.tone !== 'neutral'
                ? `stat-counters__value stat-counters__value--${counter.tone}`
                : 'stat-counters__value'
            }
          >
            {counter.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
