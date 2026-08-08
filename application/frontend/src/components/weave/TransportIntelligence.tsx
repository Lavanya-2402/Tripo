import {
  Bus,
  Car,
  ExternalLink,
  Search,
  TrainFront,
} from 'lucide-react';

import type {
  GroundedTransportOption,
  TravelGrounding,
} from '@/types/travelTypes';


type Props = {
  data:
    | TravelGrounding
    | null;

  loading: boolean;
};


function TransportCard({
  option,
}: {
  option:
    GroundedTransportOption;
}) {
  const Icon =
    option.mode === 'train'
      ? TrainFront
      : option.mode === 'bus'
        ? Bus
        : Car;


  return (
    <article className="tw-transport-card">
      <header>
        <span>
          <Icon
            size={18}
          />
        </span>

        <div>
          <small>
            {option.mode}
          </small>

          <strong>
            {option.title}
          </strong>
        </div>
      </header>


      {option.route && (
        <p>
          {option.route}
        </p>
      )}


      <dl>
        {option.price_text && (
          <div>
            <dt>
              Price
            </dt>

            <dd>
              {
                option.price_text
              }
            </dd>
          </div>
        )}


        {option.duration && (
          <div>
            <dt>
              Duration
            </dt>

            <dd>
              {
                option.duration
              }
            </dd>
          </div>
        )}


        {option.provider && (
          <div>
            <dt>
              Provider
            </dt>

            <dd>
              {
                option.provider
              }
            </dd>
          </div>
        )}
      </dl>


      {option.note && (
        <small className="tw-transport-note">
          {option.note}
        </small>
      )}


      <footer>
        <span className="tw-verify-badge">
          Verify before booking
        </span>

        {option.booking_url && (
          <a
            href={
              option.booking_url
            }
            target="_blank"
            rel="noreferrer"
          >
            Open
            <ExternalLink
              size={12}
            />
          </a>
        )}
      </footer>
    </article>
  );
}


export function TransportIntelligence({
  data,
  loading,
}: Props) {
  if (loading) {
    return (
      <section className="tw-transport">
        <header>
          <div>
            <p className="tw-eyebrow">
              Live web intelligence
            </p>

            <h2>
              Checking trains &
              road transport
            </h2>
          </div>

          <Search
            size={19}
          />
        </header>

        <div className="tw-transport-loading">
          <div className="tw-skeleton" />

          <div className="tw-skeleton" />

          <div className="tw-skeleton" />
        </div>
      </section>
    );
  }


  if (
    !data ||
    data.source_type ===
      'unavailable'
  ) {
    return null;
  }


  const options = [
    ...data.train_options,
    ...data.road_options,
  ];


  if (!options.length) {
    return null;
  }


  return (
    <section className="tw-transport">
      <header className="tw-transport-head">
        <div>
          <p className="tw-eyebrow">
            Google-grounded
            transport intelligence
          </p>

          <h2>
            Getting around
          </h2>

          {data.summary && (
            <p>
              {data.summary}
            </p>
          )}
        </div>

        <span className="tw-grounded-badge">
          <Search
            size={13}
          />

          Web grounded
        </span>
      </header>


      <div className="tw-transport-grid">
        {options.map(
          (
            option,
            index,
          ) => (
            <TransportCard
              key={`${option.mode}-${option.title}-${index}`}
              option={option}
            />
          ),
        )}
      </div>


      {!!data.sources.length && (
        <footer className="tw-grounded-sources">
          <strong>
            Sources
          </strong>

          <div>
            {data.sources
              .slice(0, 6)
              .map(
                (
                  source,
                  index,
                ) => (
                  <a
                    key={
                      source.url
                    }
                    href={
                      source.url
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    {source.title ||
                      `Source ${
                        index + 1
                      }`}

                    <ExternalLink
                      size={11}
                    />
                  </a>
                ),
              )}
          </div>
        </footer>
      )}
    </section>
  );
}
