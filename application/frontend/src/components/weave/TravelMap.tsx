import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';

import L from 'leaflet';

import 'leaflet/dist/leaflet.css';

import type {
  DestinationPlace,
  ItineraryStop,
} from '@/types/travelTypes';


const itineraryMarker = L.divIcon({
  className: 'route-marker',
  html: '<span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});


const currentLocationIcon = L.divIcon({
  className: 'current-location-marker',
  html: '<span></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});


function placeMarker(
  category: DestinationPlace['category'],
) {
  return L.divIcon({
    className: `tw-place-marker tw-place-marker--${category}`,
    html: '<span></span>',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}


function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches
  );
}


function StableMapSize() {
  const map = useMap();

  const frame = useRef<number | null>(null);

  useEffect(() => {
    const container = map.getContainer();

    const refresh = () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
      }

      frame.current = requestAnimationFrame(() => {
        map.invalidateSize({
          pan: false,
          animate: false,
        });
      });
    };

    refresh();

    const timers = [
      window.setTimeout(refresh, 100),
      window.setTimeout(refresh, 300),
      window.setTimeout(refresh, 600),
    ];

    const observer = new ResizeObserver(refresh);

    observer.observe(container);

    window.addEventListener(
      'resize',
      refresh,
    );

    return () => {
      timers.forEach(window.clearTimeout);

      observer.disconnect();

      window.removeEventListener(
        'resize',
        refresh,
      );

      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
      }
    };
  }, [map]);

  return null;
}


function MapFocus({
  destinationCenter,
  stop,
  place,
  currentLocation,
}: {
  destinationCenter?: {
    lat: number;
    lng: number;
  } | null;

  stop?: ItineraryStop;

  place?: DestinationPlace;

  currentLocation?: {
    lat: number;
    lng: number;
  } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (place) {
      map.flyTo(
        [
          place.latitude,
          place.longitude,
        ],
        15,
        {
          duration: prefersReducedMotion()
            ? 0
            : 0.7,
        },
      );

      return;
    }

    if (stop) {
      map.flyTo(
        [
          stop.location.lat,
          stop.location.lng,
        ],
        14,
        {
          duration: prefersReducedMotion()
            ? 0
            : 0.7,
        },
      );

      return;
    }

    if (currentLocation) {
      map.flyTo(
        [
          currentLocation.lat,
          currentLocation.lng,
        ],
        14,
        {
          duration: prefersReducedMotion()
            ? 0
            : 0.7,
        },
      );

      return;
    }

    if (destinationCenter) {
      map.flyTo(
        [
          destinationCenter.lat,
          destinationCenter.lng,
        ],
        12,
        {
          duration: prefersReducedMotion()
            ? 0
            : 0.7,
        },
      );
    }
  }, [
    map,
    place,
    stop,
    currentLocation,
    destinationCenter,
  ]);

  return null;
}


type TravelMapProps = {
  stops: ItineraryStop[];

  places?: DestinationPlace[];

  destinationCenter?: {
    lat: number;
    lng: number;
  } | null;

  selected?: string;

  selectedPlace?: string;

  onSelect: (
    id: string,
  ) => void;

  onSelectPlace?: (
    id: string,
  ) => void;

  live?: boolean;

  currentLocation?: {
    lat: number;
    lng: number;
  } | null;
};


export function TravelMap({
  stops,
  places = [],
  destinationCenter,
  selected,
  selectedPlace,
  onSelect,
  onSelectPlace,
  live = false,
  currentLocation,
}: TravelMapProps) {
  const activeStop = stops.find(
    (item) =>
      item.id === selected,
  );

  const activePlace = places.find(
    (item) =>
      item.id === selectedPlace,
  );

  const [
    sharedLocation,
    setSharedLocation,
  ] = useState(
    currentLocation ?? null,
  );


  useEffect(() => {
    setSharedLocation(
      currentLocation ?? null,
    );
  }, [currentLocation]);


  useEffect(() => {
    const listener = (
      event: Event,
    ) => {
      const point = (
        event as CustomEvent<{
          lat: number;
          lng: number;
        } | null>
      ).detail;

      if (
        point &&
        Number.isFinite(point.lat) &&
        Number.isFinite(point.lng)
      ) {
        setSharedLocation(point);
      } else {
        setSharedLocation(null);
      }
    };

    window.addEventListener(
      'tripweave:location',
      listener,
    );

    return () => {
      window.removeEventListener(
        'tripweave:location',
        listener,
      );
    };
  }, []);


  const center = useMemo<
    [number, number]
  >(() => {
    if (sharedLocation) {
      return [
        sharedLocation.lat,
        sharedLocation.lng,
      ];
    }

    if (destinationCenter) {
      return [
        destinationCenter.lat,
        destinationCenter.lng,
      ];
    }

    if (places[0]) {
      return [
        places[0].latitude,
        places[0].longitude,
      ];
    }

    if (stops[0]) {
      return [
        stops[0].location.lat,
        stops[0].location.lng,
      ];
    }

    return [
      20.5937,
      78.9629,
    ];
  }, [
    sharedLocation,
    destinationCenter,
    places,
    stops,
  ]);


  return (
    <div
      className="map-shell"
      role="region"
      aria-label="Interactive destination map"
    >
      <MapContainer
        center={center}
        zoom={
          sharedLocation
            ? 14
            : destinationCenter ||
                places.length
              ? 12
              : stops.length
                ? 12
                : 5
        }
        scrollWheelZoom
        keyboard
        className="travel-map"
      >
        <TileLayer
          attribution={
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          }
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />


        {places.map(
          (place) => (
            <Marker
              key={place.id}
              position={[
                place.latitude,
                place.longitude,
              ]}
              icon={placeMarker(
                place.category,
              )}
              eventHandlers={{
                click: () => {
                  onSelectPlace?.(
                    place.id,
                  );
                },
              }}
            >
              <Popup>
                <div className="tw-map-popup">
                  <strong>
                    {place.name}
                  </strong>

                  <span>
                    {place.category}
                  </span>

                  {place.address && (
                    <small>
                      {place.address}
                    </small>
                  )}

                  {typeof place.metadata
                    ?.cuisine ===
                    'string' && (
                    <small>
                      Cuisine:{' '}
                      {
                        place.metadata
                          .cuisine
                      }
                    </small>
                  )}

                  {typeof place.metadata
                    ?.stars ===
                    'string' && (
                    <small>
                      {
                        place.metadata
                          .stars
                      }{' '}
                      star hotel
                    </small>
                  )}

                  {place.website && (
                    <a
                      href={
                        place.website
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      Website
                    </a>
                  )}
                </div>
              </Popup>
            </Marker>
          ),
        )}


        {stops.map(
          (
            stop,
            index,
          ) => (
            <Marker
              key={stop.id}
              position={[
                stop.location.lat,
                stop.location.lng,
              ]}
              icon={
                itineraryMarker
              }
              eventHandlers={{
                click: () =>
                  onSelect(
                    stop.id,
                  ),
              }}
            >
              <Popup>
                <b>
                  {index + 1}.{' '}
                  {stop.title}
                </b>

                <br />

                {stop.time} -{' '}
                {stop.subtitle}
              </Popup>
            </Marker>
          ),
        )}


        {sharedLocation && (
          <Marker
            position={[
              sharedLocation.lat,
              sharedLocation.lng,
            ]}
            icon={
              currentLocationIcon
            }
          >
            <Popup>
              <b>
                Your current
                location
              </b>

              <br />

              Shared only after
              precise-location
              consent
            </Popup>
          </Marker>
        )}


        <StableMapSize />


        <MapFocus
          destinationCenter={
            destinationCenter
          }
          stop={activeStop}
          place={activePlace}
          currentLocation={
            sharedLocation
          }
        />
      </MapContainer>


      <div
        className={`map-live ${
          live ||
          sharedLocation
            ? ''
            : 'synthetic'
        }`}
      >
        <i aria-hidden="true" />

        {places.length
          ? `${places.length} real places · OpenStreetMap`
          : sharedLocation
            ? 'Your live location · OpenStreetMap'
            : live
              ? 'Live itinerary · OpenStreetMap'
              : 'Map ready · OpenStreetMap'}
      </div>
    </div>
  );
}