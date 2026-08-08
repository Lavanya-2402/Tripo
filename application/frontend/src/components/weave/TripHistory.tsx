import {
  CalendarDays,
  ChevronRight,
  Clock3,
  History,
  MapPin,
  PlaneTakeoff,
} from 'lucide-react';

import {
  useEffect,
  useState,
} from 'react';

import type {
  Trip,
} from '@/types/travelTypes';


type Props = {
  request: (
    input:
      RequestInfo | URL,

    init?:
      RequestInit,
  ) => Promise<Response>;

  apiBase:
    string;

  adaptTrip:
    (
      raw:
        unknown
    ) => Trip | null;

  onOpen:
    (
      trip:
        Trip
    ) => void;
};


export function TripHistory({
  request,
  apiBase,
  adaptTrip,
  onOpen,
}: Props) {
  const [
    trips,
    setTrips,
  ] = useState<
    Trip[]
  >([]);

  const [
    loading,
    setLoading,
  ] = useState(
    true
  );

  const [
    error,
    setError,
  ] = useState('');


  useEffect(() => {
    let active =
      true;

    async function load() {
      setLoading(
        true
      );

      try {
        const response =
          await request(
            `${apiBase}/travel/itineraries`
          );

        if (!response.ok) {
          throw new Error(
            'Trip history unavailable'
          );
        }

        const raw =
          await response.json();

        const collection =
          Array.isArray(raw)
            ? raw
            : Array.isArray(
                (raw as Record<string, unknown>)?.items
              )
              ? (raw as Record<string, unknown>).items as unknown[]
              : Array.isArray(
                  (raw as Record<string, unknown>)?.trips
                )
                ? (raw as Record<string, unknown>).trips as unknown[]
                : [];

        const parsed =
          (collection as unknown[])
            .map(
              adaptTrip
            )
            .filter(
              (
                item
              ): item is Trip =>
                Boolean(
                  item
                )
            );

        if (active) {
          setTrips(
            parsed
          );
        }

      } catch (
        err: unknown
      ) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Trip history unavailable'
          );
        }

      } finally {
        if (active) {
          setLoading(
            false
          );
        }
      }
    }

    void load();

    return () => {
      active =
        false;
    };
  }, [
    request,
    apiBase,
    adaptTrip,
  ]);


  return (
    <main className="tw-history-page">
      <header className="tw-history-head">
        <div>
          <p className="tw-eyebrow">
            Saved journeys
          </p>

          <h1>
            Trip history
          </h1>

          <p>
            Previous trips stay
            here but never reopen
            automatically when you
            sign in.
          </p>
        </div>

        <span>
          <History
            size={18}
          />

          {trips.length}
          {' '}
          trips
        </span>
      </header>


      {loading && (
        <div className="tw-history-grid">
          {[1, 2, 3].map(
            item => (
              <div
                key={item}
                className="tw-history-skeleton tw-skeleton"
              />
            ),
          )}
        </div>
      )}


      {error && (
        <div className="inline-error">
          {error}
        </div>
      )}


      {!loading &&
        !error &&
        !trips.length && (
          <div className="tw-history-empty">
            <PlaneTakeoff
              size={27}
            />

            <strong>
              No saved trips yet
            </strong>

            <p>
              Trips you create
              will appear here.
            </p>
          </div>
        )}


      {!!trips.length && (
        <div className="tw-history-grid">
          {trips.map(
            (
              trip,
              index,
            ) => (
              <button
                key={
                  `${trip.destination}-${trip.startDate}-${index}`
                }
                type="button"
                className="tw-history-card"
                onClick={() =>
                  onOpen(
                    trip
                  )
                }
              >
                <div className="tw-history-card-icon">
                  <MapPin
                    size={18}
                  />
                </div>

                <div>
                  <strong>
                    {
                      trip.destination
                    }
                  </strong>

                  <span>
                    {
                      trip.origin ||
                      'TripWeave'
                    }
                    {' → '}
                    {
                      trip.destination
                    }
                  </span>
                </div>

                <dl>
                  <div>
                    <dt>
                      <CalendarDays
                        size={12}
                      />

                      Dates
                    </dt>

                    <dd>
                      {
                        trip.startDate
                      }
                      {' – '}
                      {
                        trip.endDate
                      }
                    </dd>
                  </div>

                  <div>
                    <dt>
                      <Clock3
                        size={12}
                      />

                      Stops
                    </dt>

                    <dd>
                      {
                        trip.stops
                          .length
                      }
                    </dd>
                  </div>
                </dl>

                <span className="tw-history-open">
                  Open journey

                  <ChevronRight
                    size={14}
                  />
                </span>
              </button>
            ),
          )}
        </div>
      )}
    </main>
  );
}
