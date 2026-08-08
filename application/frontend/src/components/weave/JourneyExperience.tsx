import {
  BedDouble,
  CalendarDays,
  Car,
  ChevronRight,
  Compass,
  ExternalLink,
  Hotel,
  MapPin,
  Navigation,
  Plane,
  RefreshCw,
  Route,
  Search,
  Sparkles,
  Star,
  TrainFront,
} from 'lucide-react';

import {
  useMemo,
  useState,
} from 'react';

import {
  TravelMap,
} from './TravelMap';

import {
  TransportIntelligence,
} from './TransportIntelligence';

import {
  AgentOrchestrationPanel,
} from '@/pages/protected/user/companion/widgets/AgentOrchestrationPanel';

import type {
  DestinationPlace,
  JourneyTab,
  MapsGroundingResponse,
  OfferSortMode,
  TravelGrounding,
  TravelOffer,
  Trip,
} from '@/types/travelTypes';


type Props = {
  trip: Trip;

  places: DestinationPlace[];

  selectedStop: string;

  selectedPlace: string;

  destinationCenter: {
    lat: number;
    lng: number;
  } | null;

  currentLocation?: {
    lat: number;
    lng: number;
  } | null;

  mapsGrounding:
    MapsGroundingResponse | null;

  mapsLoading: boolean;

  transport:
    TravelGrounding | null;

  transportLoading: boolean;

  onSelectStop:
    (id: string) => void;

  onSelectPlace:
    (id: string) => void;

  onRefresh:
    () => void;

  refreshing?: boolean;

  lastRefreshedAt?:
    Date | null;

  onNewTrip:
    () => void;
};


const TABS: {
  id: JourneyTab;
  label: string;
  icon: typeof Compass;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: Compass,
  },

  {
    id: 'flights',
    label: 'Flights',
    icon: Plane,
  },

  {
    id: 'hotels',
    label: 'Hotels',
    icon: Hotel,
  },

  {
    id: 'places',
    label: 'Places',
    icon: MapPin,
  },

  {
    id: 'transport',
    label: 'Transport',
    icon: TrainFront,
  },

  {
    id: 'itinerary',
    label: 'Itinerary',
    icon: Route,
  },
];


function money(
  amount:
    number | null,
  currency = 'INR',
) {
  if (
    amount === null
  ) {
    return 'Price unavailable';
  }

  try {
    return (
      new Intl.NumberFormat(
        'en-IN',
        {
          style:
            'currency',

          currency,

          maximumFractionDigits:
            0,
        },
      )
      .format(
        amount
      )
    );

  } catch {
    return (
      `${currency} ` +
      `${amount}`
    );
  }
}


function sourceLabel(
  source?: string,
) {
  switch (
    source
  ) {

    case 'live':
      return {
        label:
          'Live supplier',

        cls:
          'live',
      };


    case 'provider-test':
      return {
        label:
          'Provider test',

        cls:
          'test',
      };


    case 'discovery':
      return {
        label:
          'Real place data',

        cls:
          'discovery',
      };


    case 'web-grounded':
      return {
        label:
          'Web grounded',

        cls:
          'grounded',
      };


    case 'estimated':
      return {
        label:
          'Estimate',

        cls:
          'estimated',
      };


    case 'fallback':
      return {
        label:
          'Fallback',

        cls:
          'estimated',
      };


    case 'synthetic':
      return {
        label:
          'Synthetic',

        cls:
          'synthetic',
      };


    default:
      return {
        label:
          'Verify',

        cls:
          'estimated',
      };
  }
}


function sortOffers(
  offers: TravelOffer[],
  mode: OfferSortMode,
) {
  const copy = [
    ...offers,
  ];

  if (
    mode === 'cheapest'
  ) {
    return copy.sort(
      (
        a,
        b,
      ) => {

        if (
          a.price === null
        ) {
          return 1;
        }

        if (
          b.price === null
        ) {
          return -1;
        }

        return (
          a.price
          - b.price
        );
      },
    );
  }

  if (
    mode === 'fastest'
  ) {
    return copy.sort(
      (a, b) => {
        const aDuration =
          (
            a as TravelOffer & {
              durationMinutes?:
                number;
            }
          ).durationMinutes ??
          Number.MAX_SAFE_INTEGER;

        const bDuration =
          (
            b as TravelOffer & {
              durationMinutes?:
                number;
            }
          ).durationMinutes ??
          Number.MAX_SAFE_INTEGER;

        return (
          aDuration -
          bDuration
        );
      },
    );
  }

  return copy.sort(
    (a, b) => {
      const sourceScore = (
        value?: string,
      ) => {
        if (
          value === 'live'
        ) {
          return 0;
        }

        if (
          value ===
          'provider-test'
        ) {
          return 1;
        }

        if (
          value ===
          'fallback'
        ) {
          return 2;
        }

        return 3;
      };

      return (
        sourceScore(
          a.source,
        ) -
        sourceScore(
          b.source,
        ) ||
        (
          a.price === null
            ? Number.MAX_SAFE_INTEGER
            : a.price
        )
        -
        (
          b.price === null
            ? Number.MAX_SAFE_INTEGER
            : b.price
        )
      );
    },
  );
}


export function JourneyExperience({
  trip,
  places,
  selectedStop,
  selectedPlace,
  destinationCenter,
  currentLocation,
  mapsGrounding,
  mapsLoading,
  transport,
  transportLoading,
  onSelectStop,
  onSelectPlace,
  onRefresh,
  refreshing = false,
  lastRefreshedAt,
  onNewTrip,
}: Props) {
  const [
    tab,
    setTab,
  ] = useState<JourneyTab>(
    'overview'
  );

  const [
    sort,
    setSort,
  ] = useState<OfferSortMode>(
    'best'
  );


  const flightOffers =
    useMemo(
      () =>
        sortOffers(
          trip.offers.filter(
            offer =>
              offer.kind ===
              'flight',
          ),
          sort,
        ),
      [
        trip.offers,
        sort,
      ],
    );


  const hotelOffers =
    useMemo(
      () =>
        sortOffers(
          trip.offers.filter(
            offer =>
              offer.kind ===
              'hotel',
          ),
          sort,
        ),
      [
        trip.offers,
        sort,
      ],
    );


  return (
    <main className="tw-journey-v3">
      <section className="tw-trip-hero-v3">
        <div>
          <p className="tw-eyebrow">
            AI planned journey
          </p>

          <h1>
            {trip.destination}
          </h1>

          <div className="tw-trip-meta-v3">
            <span>
              <CalendarDays
                size={14}
              />

              {trip.startDate}
              {' → '}
              {trip.endDate}
            </span>

            <span>
              <Navigation
                size={14}
              />

              {trip.origin || 'TripWeave'}
            </span>

            <span>
              <Sparkles
                size={14}
              />

              AI coordinated
            </span>
          </div>
        </div>


        <div className="tw-trip-actions-v3">
          <button
            type="button"
            className="tw-btn tw-btn--outline"
            onClick={
              onRefresh
            }
            disabled={
              refreshing
            }
          >
            <RefreshCw
              size={15}
              className={
                refreshing
                  ? 'tw-spin'
                  : ''
              }
            />

            Refresh prices
          </button>


          <button
            type="button"
            className="tw-btn tw-btn--primary"
            onClick={
              onNewTrip
            }
          >
            <Sparkles
              size={15}
            />

            New trip
          </button>
        </div>

        {lastRefreshedAt && (
          <small className="tw-last-refresh">
            Updated{' '}
            {lastRefreshedAt.toLocaleTimeString(
              [],
              {
                hour:
                  '2-digit',

                minute:
                  '2-digit',
              },
            )}
          </small>
        )}
      </section>


      <nav
        className="tw-journey-tabs"
        aria-label="Journey sections"
      >
        {TABS.map(
          item => {
            const Icon =
              item.icon;

            return (
              <button
                key={
                  item.id
                }
                type="button"
                className={
                  tab === item.id
                    ? 'active'
                    : ''
                }
                onClick={() =>
                  setTab(
                    item.id
                  )
                }
              >
                <Icon
                  size={15}
                />

                {item.label}
              </button>
            );
          },
        )}
      </nav>


      {(
        tab ===
        'flights' ||
        tab ===
        'hotels'
      ) && (
        <OfferSort
          value={sort}
          onChange={
            setSort
          }
        />
      )}


      {tab ===
        'overview' && (
        <OverviewTab
          trip={trip}
          flights={
            flightOffers
          }
          hotels={
            hotelOffers
          }
          places={places}
          mapsGrounding={
            mapsGrounding
          }
          transport={
            transport
          }
          destinationCenter={
            destinationCenter
          }
          selectedStop={
            selectedStop
          }
          selectedPlace={
            selectedPlace
          }
          currentLocation={
            currentLocation
          }
          onSelectStop={
            onSelectStop
          }
          onSelectPlace={
            onSelectPlace
          }
          onTab={
            setTab
          }
        />
      )}


      {tab ===
        'flights' && (
        <OfferGrid
          title="Flight options"
          offers={
            flightOffers
          }
          empty="No flight offers were returned for these dates."
        />
      )}


      {tab ===
        'hotels' && (
        <OfferGrid
          title="Hotel options"
          offers={
            hotelOffers
          }
          empty="No hotel supplier offers were returned."
        />
      )}


      {tab ===
        'places' && (
        <PlacesTab
          places={places}
          grounding={
            mapsGrounding
          }
          loading={
            mapsLoading
          }
          selected={
            selectedPlace
          }
          destinationCenter={
            destinationCenter
          }
          trip={trip}
          currentLocation={
            currentLocation
          }
          onSelect={
            onSelectPlace
          }
          onSelectStop={
            onSelectStop
          }
          selectedStop={
            selectedStop
          }
        />
      )}


      {tab ===
        'transport' && (
        <TransportIntelligence
          data={
            transport
          }
          loading={
            transportLoading
          }
        />
      )}


      {tab ===
        'itinerary' && (
        <ItineraryTab
          trip={trip}
          selected={
            selectedStop
          }
          onSelect={
            onSelectStop
          }
          places={places}
          selectedPlace={
            selectedPlace
          }
          onSelectPlace={
            onSelectPlace
          }
          destinationCenter={
            destinationCenter
          }
          currentLocation={
            currentLocation
          }
        />
      )}
    </main>
  );
}


/* ============================================================
   SORT
   ============================================================ */


function OfferSort({
  value,
  onChange,
}: {
  value:
    OfferSortMode;

  onChange:
    (
      value:
        OfferSortMode
    ) => void;
}) {
  return (
    <div className="tw-offer-sort">
      <span>
        Sort
      </span>

      {(
        [
          'best',
          'cheapest',
          'fastest',
        ] as OfferSortMode[]
      ).map(
        item => (
          <button
            key={item}
            type="button"
            className={
              value === item
                ? 'active'
                : ''
            }
            onClick={() =>
              onChange(
                item
              )
            }
          >
            {item}
          </button>
        ),
      )}
    </div>
  );
}


/* ============================================================
   OVERVIEW
   ============================================================ */


function OverviewTab({
  trip,
  flights,
  hotels,
  places,
  mapsGrounding,
  transport,
  destinationCenter,
  selectedStop,
  selectedPlace,
  currentLocation,
  onSelectStop,
  onSelectPlace,
  onTab,
}: {
  trip: Trip;

  flights:
    TravelOffer[];

  hotels:
    TravelOffer[];

  places:
    DestinationPlace[];

  mapsGrounding:
    MapsGroundingResponse | null;

  transport:
    TravelGrounding | null;

  destinationCenter: {
    lat: number;
    lng: number;
  } | null;

  selectedStop:
    string;

  selectedPlace:
    string;

  currentLocation?: {
    lat: number;
    lng: number;
  } | null;

  onSelectStop:
    (id: string) => void;

  onSelectPlace:
    (id: string) => void;

  onTab:
    (
      tab:
        JourneyTab
    ) => void;
}) {
  const cheapestFlight =
    flights[0];

  const cheapestHotel =
    hotels[0];

  return (
    <>
      <section className="tw-trip-intel-grid">
        <IntelCard
          icon={Plane}
          label="Flights"
          value={
            cheapestFlight
              ? `from ${money(
                  cheapestFlight.price,
                  cheapestFlight.currency,
                )}`
              : 'Search needed'
          }
          detail={
            `${flights.length} options`
          }
          onClick={() =>
            onTab(
              'flights'
            )
          }
        />


        <IntelCard
          icon={BedDouble}
          label="Hotels"
          value={
            cheapestHotel
              ? `from ${money(
                  cheapestHotel.price,
                  cheapestHotel.currency,
                )}`
              : 'Search needed'
          }
          detail={
            `${hotels.length} offers`
          }
          onClick={() =>
            onTab(
              'hotels'
            )
          }
        />


        <IntelCard
          icon={MapPin}
          label="Nearby places"
          value={
            `${places.length}`
          }
          detail="Mapped around destination"
          onClick={() =>
            onTab(
              'places'
            )
          }
        />


        <IntelCard
          icon={Car}
          label="Transport"
          value={
            `${
              (
                transport
                  ?.train_options
                  ?.length ?? 0
              ) +
              (
                transport
                  ?.road_options
                  ?.length ?? 0
              )
            } options`
          }
          detail="Web-grounded"
          onClick={() =>
            onTab(
              'transport'
            )
          }
        />
      </section>


      <AgentOrchestrationPanel
        traces={
          trip.agentTrace
        }
      />


      {mapsGrounding &&
        mapsGrounding.source_type ===
          'google-maps-grounded' &&
        mapsGrounding.summary && (
        <section className="tw-destination-insight">
          <div>
            <span>
              <Sparkles
                size={16}
              />
            </span>

            <div>
              <small>
                Google Maps grounded
              </small>

              <strong>
                Destination insight
              </strong>
            </div>
          </div>

          <p>
            {
              mapsGrounding.summary
            }
          </p>
        </section>
      )}


      <section className="tw-overview-map">
        <header>
          <div>
            <p className="tw-eyebrow">
              Destination explorer
            </p>

            <h2>
              Your trip at a glance
            </h2>
          </div>

          <button
            type="button"
            className="tw-btn tw-btn--ghost tw-btn--sm"
            onClick={() =>
              onTab(
                'places'
              )
            }
          >
            Explore places

            <ChevronRight
              size={14}
            />
          </button>
        </header>


        <TravelMap
          stops={
            trip.stops
          }

          places={
            places
          }

          destinationCenter={
            destinationCenter
          }

          selected={
            selectedStop
          }

          selectedPlace={
            selectedPlace
          }

          onSelect={
            onSelectStop
          }

          onSelectPlace={
            onSelectPlace
          }

          live={
            trip.dataMode ===
            'live'
          }

          currentLocation={
            currentLocation
          }
        />
      </section>
    </>
  );
}


function IntelCard({
  icon: Icon,
  label,
  value,
  detail,
  onClick,
}: {
  icon:
    typeof Plane;

  label:
    string;

  value:
    string;

  detail:
    string;

  onClick:
    () => void;
}) {
  return (
    <button
      type="button"
      className="tw-intel-card-v3"
      onClick={
        onClick
      }
    >
      <span>
        <Icon
          size={18}
        />
      </span>

      <div>
        <small>
          {label}
        </small>

        <strong>
          {value}
        </strong>

        <em>
          {detail}
        </em>
      </div>

      <ChevronRight
        size={15}
      />
    </button>
  );
}


/* ============================================================
   OFFERS
   ============================================================ */


function OfferGrid({
  title,
  offers,
  empty,
}: {
  title:
    string;

  offers:
    TravelOffer[];

  empty:
    string;
}) {
  return (
    <section className="tw-offer-section-v3">
      <header>
        <div>
          <p className="tw-eyebrow">
            Supplier inventory
          </p>

          <h2>
            {title}
          </h2>
        </div>

        <span>
          {offers.length}
          {' '}
          results
        </span>
      </header>


      {!offers.length ? (
        <div className="tw-empty-v3">
          <Search
            size={22}
          />

          <strong>
            Nothing returned
          </strong>

          <p>
            {empty}
          </p>
        </div>
      ) : (
        <div className="tw-offer-grid-v3">
          {offers.map(
            offer => (
              <OfferCard
                key={
                  offer.id
                }
                offer={
                  offer
                }
              />
            ),
          )}
        </div>
      )}
    </section>
  );
}


function OfferCard({
  offer,
}: {
  offer:
    TravelOffer;
}) {
  const source =
    sourceLabel(
      offer.source
    );

  return (
    <article className="tw-offer-card-v3">
      <header>
        <div className="tw-offer-icon-v3">
          {offer.kind ===
          'flight' ? (
            <Plane
              size={18}
            />
          ) : (
            <Hotel
              size={18}
            />
          )}
        </div>

        <div className="tw-offer-main-v3">
          <strong>
            {offer.title}
          </strong>

          {offer.metadata?.subtitle ? (
            <small>
              {offer.metadata.subtitle as any}
            </small>
          ) : null}
        </div>

        <span
          className={`tw-source-v3 ${source.cls}`}
        >
          {source.label}
        </span>
      </header>


      <div className="tw-offer-price-v3">

        <strong>
          {money(
            offer.price,
            offer.currency,
          )}
        </strong>


        {offer.source ===
          'discovery' && (
          <small>
            Discovery result —
            booking price is not
            supplied by this source
          </small>
        )}


        {offer.source ===
          'provider-test' && (
          <small>
            Test-provider inventory —
            not production-live pricing
          </small>
        )}


        {offer.source ===
          'live' && (
          <small>
            Supplier price —
            refresh before booking
          </small>
        )}


        {(
          offer.source ===
            'synthetic' ||
          offer.source ===
            'fallback'
        ) && (
          <small>
            Demonstration estimate only
          </small>
        )}

      </div>


      <div className="tw-offer-freshness">

        <span>
          Retrieved{' '}

          {new Date(
            offer.retrievedAt
          ).toLocaleTimeString(
            [],
            {
              hour:
                '2-digit',

              minute:
                '2-digit',
            },
          )}
        </span>


        {offer.expiresAt && (
          <span>
            Refresh after{' '}

            {new Date(
              offer.expiresAt
            ).toLocaleTimeString(
              [],
              {
                hour:
                  '2-digit',

                minute:
                  '2-digit',
              },
            )}
          </span>
        )}

      </div>

      <footer>
        <span>
          Verify final fare,
          taxes and availability
        </span>

        <button
          type="button"
          className="tw-btn tw-btn--outline tw-btn--sm"
        >
          View option

          <ChevronRight
            size={13}
          />
        </button>
      </footer>
    </article>
  );
}


/* ============================================================
   PLACES
   ============================================================ */


function PlacesTab({
  places,
  grounding,
  loading,
  selected,
  destinationCenter,
  trip,
  currentLocation,
  onSelect,
  onSelectStop,
  selectedStop,
}: {
  places:
    DestinationPlace[];

  grounding:
    MapsGroundingResponse | null;

  loading:
    boolean;

  selected:
    string;

  destinationCenter: {
    lat: number;
    lng: number;
  } | null;

  trip:
    Trip;

  currentLocation?: {
    lat: number;
    lng: number;
  } | null;

  onSelect:
    (id: string) => void;

  onSelectStop:
    (id: string) => void;

  selectedStop:
    string;
}) {
  return (
    <div className="tw-places-layout-v3">
      <section className="tw-place-list-v3">
        <header>
          <div>
            <p className="tw-eyebrow">
              Destination discovery
            </p>

            <h2>
              Places worth your time
            </h2>
          </div>

          <span>
            {places.length}
            {' '}
            mapped
          </span>
        </header>


        {loading && (
          <div className="tw-map-grounding-loading">
            <RefreshCw
              size={15}
              className="tw-spin"
            />

            Enriching with
            Google Maps…
          </div>
        )}


        {grounding &&
          grounding.source_type ===
            'google-maps-grounded' && (
          <MapsRecommendations
            data={
              grounding
            }
          />
        )}


        <div className="tw-osm-place-grid-v3">
          {places
            .slice(
              0,
              30,
            )
            .map(
              place => (
                <button
                  type="button"
                  key={
                    place.id
                  }
                  className={
                    selected ===
                    place.id
                      ? 'tw-osm-place-v3 active'
                      : 'tw-osm-place-v3'
                  }
                  onClick={() =>
                    onSelect(
                      place.id
                    )
                  }
                >
                  <span>
                    <MapPin
                      size={14}
                    />

                    {
                      place.category
                    }
                  </span>

                  <strong>
                    {
                      place.name
                    }
                  </strong>

                  {place.address && (
                    <small>
                      {
                        place.address
                      }
                    </small>
                  )}

                  <em>
                    Show on map
                  </em>
                </button>
              ),
            )}
        </div>
      </section>


      <aside className="tw-sticky-map-v3">
        <TravelMap
          stops={
            trip.stops
          }

          places={
            places
          }

          destinationCenter={
            destinationCenter
          }

          selected={
            selectedStop
          }

          selectedPlace={
            selected
          }

          onSelect={
            onSelectStop
          }

          onSelectPlace={
            onSelect
          }

          currentLocation={
            currentLocation
          }
        />
      </aside>
    </div>
  );
}


function MapsRecommendations({
  data,
}: {
  data:
    MapsGroundingResponse;
}) {
  if (
    !data.places.length
  ) {
    return null;
  }

  return (
    <section className="tw-maps-recs">
      <div className="tw-maps-recs-title">
        <span>
          <Sparkles
            size={14}
          />
        </span>

        <div>
          <small
            translate="no"
          >
            Google Maps
          </small>

          <strong>
            Recommended
          </strong>
        </div>
      </div>


      <div className="tw-maps-recs-grid">
        {data.places
          .slice(
            0,
            8,
          )
          .map(
            (
              place,
              index,
            ) => (
            <article
              key={`${place.name}-${index}`}
              className="tw-maps-rec-card"
            >
              <span className="tw-maps-category">
                {place.category ||
                  'place'}
              </span>

              <strong>
                {place.name}
              </strong>

              {typeof
                place.rating ===
                'number' && (
                <div className="tw-rating-v3">
                  <Star
                    size={13}
                    fill="currentColor"
                  />

                  {
                    place.rating
                  }

                  {place.review_count !=
                    null && (
                    <small>
                      (
                      {
                        place.review_count
                      }
                      )
                    </small>
                  )}
                </div>
              )}


              {place.summary && (
                <p>
                  {
                    place.summary
                  }
                </p>
              )}


              {!!place
                .highlights
                .length && (
                <div className="tw-highlight-pills">
                  {place
                    .highlights
                    .slice(
                      0,
                      3,
                    )
                    .map(
                      item => (
                        <span
                          key={
                            item
                          }
                        >
                          {item}
                        </span>
                      ),
                    )}
                </div>
              )}


              {place.maps_url && (
                <a
                  href={
                    place.maps_url
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in
                  {' '}
                  <span
                    translate="no"
                  >
                    Google Maps
                  </span>

                  <ExternalLink
                    size={11}
                  />
                </a>
              )}
            </article>
          ))}
      </div>


      {!!data.sources.length && (
        <footer>
          <span
            translate="no"
          >
            Google Maps
          </span>
          {' '}
          grounded information

          <span>
            {data.sources.length}
            {' '}
            sources
          </span>
        </footer>
      )}
    </section>
  );
}


/* ============================================================
   ITINERARY
   ============================================================ */


function ItineraryTab({
  trip,
  selected,
  onSelect,
  places,
  selectedPlace,
  onSelectPlace,
  destinationCenter,
  currentLocation,
}: {
  trip:
    Trip;

  selected:
    string;

  onSelect:
    (id: string) => void;

  places:
    DestinationPlace[];

  selectedPlace:
    string;

  onSelectPlace:
    (id: string) => void;

  destinationCenter: {
    lat: number;
    lng: number;
  } | null;

  currentLocation?: {
    lat: number;
    lng: number;
  } | null;
}) {
  return (
    <div className="tw-itinerary-layout-v3">
      <section className="tw-itinerary-v3">
        <header>
          <p className="tw-eyebrow">
            Smart itinerary
          </p>

          <h2>
            Moments, perfectly
            timed
          </h2>
        </header>


        <div className="tw-timeline-v3">
          {trip.stops.map(
            (
              stop,
              index,
            ) => (
              <button
                key={
                  stop.id
                }
                type="button"
                className={
                  selected ===
                  stop.id
                    ? 'active'
                    : ''
                }
                onClick={() =>
                  onSelect(
                    stop.id
                  )
                }
              >
                <time>
                  {
                    stop.time
                  }
                </time>

                <span className="tw-timeline-number-v3">
                  {index + 1}
                </span>

                <div>
                  <strong>
                    {
                      stop.title
                    }
                  </strong>

                  <small>
                    {
                      stop.subtitle
                    }
                  </small>
                </div>

                <ChevronRight
                  size={15}
                />
              </button>
            ),
          )}
        </div>
      </section>


      <aside className="tw-sticky-map-v3">
        <TravelMap
          stops={
            trip.stops
          }

          places={
            places
          }

          destinationCenter={
            destinationCenter
          }

          selected={
            selected
          }

          selectedPlace={
            selectedPlace
          }

          onSelect={
            onSelect
          }

          onSelectPlace={
            onSelectPlace
          }

          currentLocation={
            currentLocation
          }
        />
      </aside>
    </div>
  );
}
