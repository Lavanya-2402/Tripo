// travelTypes.ts
export type DataMode =
  | 'live'
  | 'provider-test'
  | 'mixed'
  | 'synthetic'
  | 'stale';

export type OfferSource =
  | 'live'
  | 'provider-test'
  | 'web-grounded'
  | 'estimated'
  | 'discovery'
  | 'synthetic'
  | 'fallback';

export type LatLng = {
  lat: number;
  lng: number;
};

export type DestinationPlaceCategory =
  | 'hotel'
  | 'restaurant'
  | 'attraction'
  | 'cafe'
  | 'station'
  | 'airport'
  | 'beach'
  | 'other';

export type DestinationPlace = {
  id: string;
  name: string;
  category: DestinationPlaceCategory;
  latitude: number;
  longitude: number;
  address?: string | null;
  website?: string | null;
  phone?: string | null;
  rating?: number | null;
  source: 'openstreetmap';
  metadata: Record<string, unknown>;
};

export type DestinationPlacesResponse = {
  destination: string;
  latitude: number;
  longitude: number;
  places: DestinationPlace[];
  source: 'openstreetmap';
};

export type ItineraryStop = {
  id: string;
  day: number;
  time: string;
  title: string;
  subtitle: string;
  category:
    | 'flight'
    | 'stay'
    | 'food'
    | 'activity'
    | 'transfer';
  status:
    | 'confirmed'
    | 'recommended'
    | 'changed';
  location: LatLng;
  duration?: string;
  price?: number;
  confirmation?: string;
};

export type ProviderSource = {
  kind:
    | 'flight'
    | 'hotel'
    | 'car'
    | 'attraction'
    | 'other';
  provider: string;
  mode: OfferSource;
  count: number;
};

export type TravelOffer = {
  id: string;
  kind:
    | 'flight'
    | 'hotel'
    | 'car'
    | 'attraction';
  provider: string;
  title: string;
  startsAt: string;
  endsAt: string;
  price: number | null;
  currency: string;
  availability: number | null;
  refundable: boolean;
  score: number;
  source: OfferSource;
  retrievedAt: string;
  expiresAt?: string | null;
  bookingUrl?: string | null;
  bookable: boolean;
  metadata: Record<string, unknown>;
};

export type AgentStatus =
  | 'success'
  | 'degraded'
  | 'failed'
  | 'skipped';

export type AgentTrace = {
  agent: string;
  status: AgentStatus;
  durationMs: number;
  resultCount: number;
  provider?: string | null;
  note?: string | null;
};

export type Trip = {
  id: string;
  origin?: string;
  destination: string;
  country: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  spent: number;
  weather: { temperature: number; condition: string; rainChance: number };
  stops: ItineraryStop[];
  source: string;
  dataMode: DataMode;
  refreshedAt: string;
  providers: ProviderSource[];
  offers: TravelOffer[];
  weatherSource: string;
  relevanceScore: number | null;
  providerWarnings: string[];
  currency?: string;
  agentTrace: AgentTrace[];
};

export type TravelAlert = {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
  action?: string;
  receivedAt: string;
};

export type ConsentState = {
  privacy_policy: boolean;
  personalization: boolean;
  precise_location: boolean;
  analytics: boolean;
  marketing: boolean;
};

export type Answer = {
  answer: string;
  confidence: number;
  provider: string;
  model: string;
  failover_used: boolean;
  latency_ms: number;
  citations: { title: string; locator?: string; score: number; snippet: string }[];
  session_id: string;
  generation_path: 'exact_cache' | 'semantic_cache' | 'cag' | 'rag';
};

export type ParsedAiTrip = {
  origin: string;
  destination: string;
  start_date: string;
  end_date: string;
  travelers: number;
  currency: string;
  budget?: number | null;
  notes: string;
  include: string[];
  interests: string[];
  confidence: number;
};

export type GroundedSource = {
  title?: string | null;
  url: string;
};

export type GroundedTransportOption = {
  mode:
    | 'train'
    | 'bus'
    | 'car'
    | 'taxi'
    | 'rental'
    | 'other';
  provider?: string | null;
  title: string;
  route?: string | null;
  price_text?: string | null;
  estimated_price?: number | null;
  currency?: string | null;
  duration?: string | null;
  departure?: string | null;
  arrival?: string | null;
  booking_url?: string | null;
  note?: string | null;
  verification_required: boolean;
};

export type TravelGrounding = {
  summary: string;
  train_options: GroundedTransportOption[];
  road_options: GroundedTransportOption[];
  sources: GroundedSource[];
  source_type:
    | 'google-search-grounded'
    | 'unavailable';
  generated_at: string;
};

export type JourneyTab =
  | 'overview'
  | 'flights'
  | 'hotels'
  | 'places'
  | 'transport'
  | 'itinerary';

export type OfferSortMode =
  | 'best'
  | 'cheapest'
  | 'fastest';

export type ResultFreshness =
  | 'live'
  | 'provider-test'
  | 'web-grounded'
  | 'estimated'
  | 'synthetic'
  | 'stale';

export type MapsGroundedSource = {
  title?: string | null;
  url: string;
};

export type MapsGroundedPlace = {
  name: string;
  category?: string | null;
  address?: string | null;
  rating?: number | null;
  review_count?: number | null;
  opening_hours?: string | null;
  price_level?: string | null;
  summary?: string | null;
  highlights: string[];
  maps_url?: string | null;
};

export type MapsGroundingResponse = {
  destination: string;
  summary: string;
  places: MapsGroundedPlace[];
  sources: MapsGroundedSource[];
  source_type:
    | 'google-maps-grounded'
    | 'unavailable';
  generated_at: string;
};

export type SavedTripSummary = {
  id: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type TravelAiToolCall = {
  name: string;
  arguments: Record<string, unknown>;
  success: boolean;
  duration_ms: number;
  result_summary: string;
};

export type TravelAiResponse = {
  answer: string;
  model: string;
  conversation_id: string;
  trip_id?: string | null;
  tool_calls: TravelAiToolCall[];
  tool_rounds: number;
  used_tools: boolean;
  memory_used: boolean;
  personalization_used: boolean;
  metadata: Record<string, unknown>;
};

export type LearnedTravelProfile = {
  preferred_budget_style?:
    | 'economy'
    | 'balanced'
    | 'premium'
    | null;
  common_interests: string[];
  preferred_transport: string[];
  preferred_hotel_traits: string[];
  common_origins: string[];
  frequent_destination_types: string[];
  dietary_preferences: string[];
  average_trip_days?: number | null;
  average_travelers?: number | null;
  preferred_currency?: string | null;
  profile_summary: string;
  evidence_count: number;
};

export type TravelMemoryProfile = {
  personalization_enabled: boolean;
  explicit_preferences: Record<string, unknown>;
  learned_profile: LearnedTravelProfile | null;
  previous_trip_count: number;
};
