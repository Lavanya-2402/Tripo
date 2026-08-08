import {
  FormEvent,
  useState,
} from 'react';

import {
  ArrowRight,
  CalendarDays,
  LoaderCircle,
  MapPin,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';

import type {
  ParsedAiTrip,
} from '@/types/travelTypes';


type TripAiSearchProps = {
  request: (
    input: RequestInfo | URL,
    init?: RequestInit,
  ) => Promise<Response>;

  apiBase: string;

  onPlan: (
    trip: ParsedAiTrip,
  ) => Promise<void>;
};


const EXAMPLES = [
  '5 days in Goa from Hyderabad under ₹40,000',
  'Plan Paris for two people next month with museums and cafés',
  'Mumbai to Manali for 6 days — include flight, hotel and adventure',
];


export function TripAiSearch({
  request,
  apiBase,
  onPlan,
}: TripAiSearchProps) {
  const [
    query,
    setQuery,
  ] = useState('');

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    parsed,
    setParsed,
  ] = useState<
    ParsedAiTrip | null
  >(null);

  const [
    error,
    setError,
  ] = useState('');


  async function submit(
    event?: FormEvent,
  ) {
    event?.preventDefault();

    const text =
      query.trim();

    if (!text) {
      return;
    }

    setLoading(true);
    setError('');
    setParsed(null);

    try {
      const response =
        await request(
          `${apiBase}/travel/ai/parse`,
          {
            method: 'POST',

            headers: {
              'Content-Type':
                'application/json',
            },

            body: JSON.stringify({
              query: text,
            }),
          },
        );

      if (!response.ok) {
        throw new Error(
          'AI could not understand the trip request',
        );
      }

      const result =
        (await response.json()) as ParsedAiTrip;

      setParsed(result);

    } catch (
      err: unknown
    ) {
      setError(
        err instanceof Error
          ? err.message
          : 'Trip search failed',
      );

    } finally {
      setLoading(false);
    }
  }


  async function createTrip() {
    if (!parsed) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onPlan(parsed);

    } catch (
      err: unknown
    ) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create trip',
      );

    } finally {
      setLoading(false);
    }
  }


  return (
    <section className="tw-ai-trip-search">
      <div className="tw-ai-search-glow" />

      <div className="tw-ai-search-head">
        <span className="tw-ai-search-icon">
          <Sparkles
            size={19}
            aria-hidden="true"
          />
        </span>

        <div>
          <p className="tw-eyebrow">
            TripWeave intelligence
          </p>

          <h1>
            Where should we
            take you next?
          </h1>

          <p>
            Describe your trip
            naturally. Dates,
            budget, travellers
            and preferences are
            understood automatically.
          </p>
        </div>
      </div>


      <form
        className="tw-ai-search-form"
        onSubmit={submit}
      >
        <Sparkles
          size={18}
          aria-hidden="true"
        />

        <textarea
          value={query}
          onChange={event =>
            setQuery(
              event.target.value,
            )
          }
          placeholder={
            'Plan 5 days in Goa from Hyderabad from 14 Aug to 19 Aug for 2 people under ₹40,000...'
          }
          rows={2}
          disabled={loading}
        />

        <button
          className="tw-ai-search-submit"
          type="submit"
          disabled={
            loading ||
            !query.trim()
          }
        >
          {loading ? (
            <LoaderCircle
              className="tw-spin"
              size={18}
            />
          ) : (
            <ArrowRight
              size={18}
            />
          )}

          Search
        </button>
      </form>


      <div className="tw-ai-suggestions">
        {EXAMPLES.map(
          example => (
            <button
              type="button"
              key={example}
              onClick={() => {
                setQuery(
                  example,
                );
              }}
            >
              {example}
            </button>
          ),
        )}
      </div>


      {error && (
        <div className="inline-error">
          {error}
        </div>
      )}


      {parsed && (
        <div className="tw-ai-understood">
          <header>
            <div>
              <Sparkles
                size={16}
              />

              <strong>
                Trip understood
              </strong>
            </div>

            <span>
              {Math.round(
                parsed.confidence *
                  100,
              )}
              % confidence
            </span>
          </header>


          <div className="tw-ai-trip-facts">
            <div>
              <MapPin
                size={16}
              />

              <span>
                <small>
                  Destination
                </small>

                <strong>
                  {
                    parsed.destination
                  }
                </strong>
              </span>
            </div>


            <div>
              <CalendarDays
                size={16}
              />

              <span>
                <small>
                  Dates
                </small>

                <strong>
                  {
                    parsed.start_date
                  }
                  {' → '}
                  {
                    parsed.end_date
                  }
                </strong>
              </span>
            </div>


            <div>
              <Users
                size={16}
              />

              <span>
                <small>
                  Travellers
                </small>

                <strong>
                  {
                    parsed.travelers
                  }
                </strong>
              </span>
            </div>


            <div>
              <Wallet
                size={16}
              />

              <span>
                <small>
                  Budget
                </small>

                <strong>
                  {parsed.budget
                    ? `${parsed.currency} ${parsed.budget.toLocaleString()}`
                    : 'Flexible'}
                </strong>
              </span>
            </div>
          </div>


          {!!parsed.interests
            ?.length && (
            <div className="tw-ai-interests">
              {parsed.interests.map(
                interest => (
                  <span
                    key={
                      interest
                    }
                  >
                    {interest}
                  </span>
                ),
              )}
            </div>
          )}


          <button
            type="button"
            className="tw-btn tw-btn--primary tw-btn--lg"
            onClick={
              createTrip
            }
            disabled={
              loading
            }
          >
            <Sparkles
              size={17}
            />

            Build this journey
          </button>
        </div>
      )}
    </section>
  );
}
