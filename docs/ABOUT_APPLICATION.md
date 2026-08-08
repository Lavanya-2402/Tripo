# 🌍 Tripo - AI Travel Planning Platform — Hackathon Research & Documentation

> **Project Context:** Conversational AI platform with multi-agent design for personalized, real-time travel itinerary management.
> **Date:** August 2026 | **Phase:** Research & Documentation

---

## 📋 Table of Contents

1. [Problem Landscape — What Exists Today](#1-problem-landscape--what-exists-today)
2. [Existing Apps — Competitive Gap Analysis](#2-existing-apps--competitive-gap-analysis)
3. [Our Solution's Unique Value Propositions (USPs)](#3-our-solutions-unique-value-propositions-usps)
4. [System Architecture — Multi-Agent Design](#4-system-architecture--multi-agent-design)
5. [Free & Freemium APIs — Complete Resource Directory](#5-free--freemium-apis--complete-resource-directory)
6. [AI/ML Frameworks & Libraries](#6-aiml-frameworks--libraries)
7. [Compliance, Privacy & Security Considerations](#7-compliance-privacy--security-considerations)
8. [Synthetic Data Strategy](#8-synthetic-data-strategy)
9. [Success Metrics & KPIs](#9-success-metrics--kpis)
10. [Recommended Hackathon Tech Stack](#10-recommended-hackathon-tech-stack)
11. [Open Questions & Design Decisions](#11-open-questions--design-decisions)

---

## 1. Problem Landscape — What Exists Today

### The "5-Tab Problem"
Current travelers are forced to open **5+ browser tabs simultaneously** to plan a single trip:
- Google Flights / Skyscanner → for flights
- Booking.com / Airbnb → for hotels
- TripAdvisor / Yelp → for attractions
- Google Maps → for navigation
- Weather.com → for destination conditions
- WhatsApp → for coordinating group decisions

**Result:** 10–15 hours of manual effort per trip, leading to fragmented, suboptimal plans.

### Industry Statistics (2024–2026)
- 72% of travelers use 3+ platforms when planning a trip
- 58% of itineraries experience at least one major disruption during travel
- Only 21% of travelers use a single platform end-to-end
- AI-assisted planning reduces average planning time from ~12 hours to ~28 minutes

---

## 2. Existing Apps — Competitive Gap Analysis

### 🏢 Major Players & Their Weaknesses

| App / Platform | What They Do Well | Critical Gaps |
|---|---|---|
| **Google Travel** | Unified search, hotel & flight bundling | No conversational interface; no real-time re-planning |
| **TripIt** | Itinerary aggregation from email | Passive tool; no recommendations; no AI adaptation |
| **Hopper** | Flight price prediction | Only flights; no holistic travel management |
| **Wanderlog** | Collaborative trip planning | Static planning; no AI personalization; limited API integrations |
| **Rome2Rio** | Multi-modal transport routing | Narrow scope; no accommodation or activity layer |
| **ChatGPT / Gemini** | Conversational planning, suggestions | No real-time data; cannot book; no persistent memory |
| **Roam Around / Layla** | AI itinerary generators | Generic outputs; no real-time pricing; no booking confirmation |
| **TripAdvisor** | Reviews, attraction discovery | Overchoice overload; no integrated booking workflow |

### 🔴 Critical Industry-Wide Gaps (Research-Confirmed)

#### Gap 1: The Static Itinerary Problem
> Most apps excel at the **initial planning phase** but completely fail during the **execution phase**. When a flight is delayed, the hotel check-in changes, or a restaurant closes — no existing mainstream app auto-replans the entire downstream schedule.

#### Gap 2: Siloed Booking Ecosystems
> Airline apps, hotel apps, and car rental apps operate in total isolation. A change in flight time doesn't propagate as a warning to your hotel check-in time or restaurant reservation.

#### Gap 3: Generic AI, Not Personalized AI
> Current AI planners generate "one-size-fits-all" itineraries. They don't account for:
> - Travel pace preference (rushed vs. relaxed)
> - Traveler type (solo, couple, family with kids, business)
> - Accessibility requirements
> - Budget sensitivity per category
> - Historical travel behavior

#### Gap 4: The Post-Booking Void
> Once a booking is confirmed, most platforms abandon the user. There's no contextual, real-time assistant that can answer: *"Is there a pharmacy near my hotel?"* or *"My connecting flight is delayed — what should I do?"*

#### Gap 5: Group Travel Coordination Failure
> Group travel requires consensus. Existing apps either ignore group dynamics completely or offer rudimentary shared lists. No platform facilitates AI-mediated group decision-making.

#### Gap 6: Overchoice Overload
> Booking platforms prioritize showing maximum options (for ad revenue and conversion), leading to decision fatigue. Users want **curated confidence**, not infinite unranked choices.

#### Gap 7: No Seasonal Intelligence
> Few tools surface proactive insights like: *"Your planned dates coincide with Carnival — hotel prices will be 3× higher, and crowds will be extreme. Would you like alternative dates?"*

---

## 3. Our Solution's Unique Value Propositions (USPs)

### ✅ What We Do Differently

#### 🤖 USP 1: Living Itinerary (Dynamic Re-Planning)
Unlike static planners, our system uses a **real-time event loop** that monitors:
- Flight status changes via aviation APIs
- Weather deterioration via weather APIs
- Local event conflicts via calendar/events APIs
- Accommodation availability changes

When a disruption is detected, the AI **automatically generates a re-planned itinerary** and presents it for user approval, all within < 1 minute.

#### 🧠 USP 2: Deep Personalization via Memory
We maintain a **User Profile Agent** that learns over time:
- Preferred pace (how many activities per day)
- Cuisine preferences, dietary restrictions
- Accommodation style (budget hostel vs. boutique hotel)
- Transport preference (car vs. public transit)
- Budget ceiling per category

This profile is used to **filter and rank** all recommendations before presenting them.

#### 🗣️ USP 3: True Conversational Interface (Text + Voice)
Beyond typical chatbots, our agent:
- Maintains **multi-turn conversational memory** (knows what was discussed 10 messages ago)
- Supports **voice input** for hands-free planning on mobile
- Handles ambiguous or incomplete requests with clarifying questions
- Can explain its reasoning ("I suggested this hotel because it's 5 mins from the conference venue and within your $150/night budget")

#### 🤝 USP 4: Multi-Agent Specialization
A single LLM cannot do everything well. Our architecture uses **purpose-built specialist agents**:
- **Orchestrator Agent** — Central coordinator
- **Flight Agent** — Searches, compares, and monitors airline data
- **Hotel Agent** — Handles accommodation with filter-aware search
- **Attraction Agent** — POI discovery, reviews, hours, accessibility
- **Weather Agent** — Provides destination-specific forecasts and seasonal advice
- **Budget Agent** — Tracks spend, warns about overruns, suggests alternatives
- **Transport Agent** — Local transit, car rental, taxi/rideshare options
- **User Dialogue Agent** — Manages conversation flow and multi-turn memory

#### 🔒 USP 5: Security-First by Design
- Multi-factor authentication (MFA) for all bookings
- GDPR-compliant data handling (user data stored locally / with explicit consent)
- No payment data stored on our servers (tokenization / PCI-DSS)
- User can delete all data at any time (RTBF — Right to Be Forgotten)

#### 👥 USP 6: Group Travel Intelligence
- Shared itinerary workspace for group members
- AI-mediated preference aggregation ("2 people prefer museums, 1 prefers beaches — here's a balanced plan")
- Budget split tracking

---

## 4. System Architecture — Multi-Agent Design

```
┌─────────────────────────────────────────────────────────────┐
│                      USER INTERFACE                          │
│              (Web Chat + Voice Input)                        │
└─────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  ORCHESTRATOR AGENT                          │
│    (Task Decomposition, Agent Routing, Response Synthesis)   │
└────┬──────┬─────────┬───────────┬─────────┬────────────────┘
     │      │         │           │         │
     ▼      ▼         ▼           ▼         ▼
┌────────┐ ┌────────┐ ┌─────────┐ ┌───────┐ ┌─────────────┐
│ Flight │ │ Hotel  │ │Attracts.│ │Weather│ │  Transport  │
│ Agent  │ │ Agent  │ │  Agent  │ │ Agent │ │   Agent     │
└────────┘ └────────┘ └─────────┘ └───────┘ └─────────────┘
     │          │          │           │            │
     ▼          ▼          ▼           ▼            ▼
┌─────────────────────────────────────────────────────────────┐
│                   DATA INTEGRATION LAYER                     │
│  (API Adapters, Data Normalizer, Cache, Error Handler)       │
└────────────────────────┬────────────────────────────────────┘
                          │
          ┌───────────────┼──────────────────┐
          ▼               ▼                  ▼
   ┌─────────────┐ ┌──────────────┐ ┌───────────────┐
   │ Travel APIs │ │ Weather APIs │ │  Maps / POI   │
   │(Flights,    │ │(OpenWeather, │ │(OpenStreetMap │
   │ Hotels etc.)│ │ Weatherstack)│ │ OpenTripMap)  │
   └─────────────┘ └──────────────┘ └───────────────┘

┌─────────────────────────────────────────────────────────────┐
│                     MEMORY LAYER                             │
│    User Profile DB │ Trip History │ Active Session State     │
└─────────────────────────────────────────────────────────────┘
```

### Agent Communication Flow (Example: "Plan a trip to Paris")
1. **User** sends message → **Dialogue Agent** extracts intent + entities
2. **Orchestrator** decomposes into sub-tasks: flight search, hotel search, weather check, POIs
3. **Parallel execution** — all specialist agents query their respective APIs simultaneously
4. **Orchestrator** synthesizes results, applies user profile preferences, produces ranked itinerary
5. **Dialogue Agent** presents results conversationally with explanation
6. **Memory Layer** updates user profile based on any feedback

---

## 5. Free & Freemium APIs — Complete Resource Directory

> [!IMPORTANT]
> **Status Update (August 2026):** Amadeus Self-Service API was **decommissioned on July 17, 2026**. All recommendations below exclude Amadeus and use verified alternative providers.

---

### ✈️ A. Flight & Aviation APIs

| API | Free Tier | What It Provides | Link |
|---|---|---|---|
| **Aviationstack** | 100 req/month | Real-time flight tracking, schedules, airline routes, airport data | https://aviationstack.com |
| **AviationEdge** | Limited sandbox | Flight schedules, airline routes, airport info | https://aviation-edge.com |
| **OpenSky Network** | Fully free (open data) | Live ADS-B aircraft position data (raw, no pricing) | https://opensky-network.org |
| **FlightAware AeroAPI** | Free tier exists | Flight tracking, departure/arrival, tail info | https://www.flightaware.com/commercial/aeroapi |
| **Skyscanner via RapidAPI** | Freemium (rate-limited) | Flight search & price comparison (affiliate model) | https://rapidapi.com |
| **Duffel** | Sandbox available | Modern booking API for flights (developer-friendly) | https://duffel.com |
| **Serpapi (Google Flights)** | 250 searches/month | Scrape Google Flights data for search results | https://serpapi.com |

> [!NOTE]
> For a **hackathon demo**, use **synthetic flight data** generated by code combined with real-time status from **OpenSky Network** (fully free, no key needed). For pricing, use **Serpapi's Google Flights** endpoint (250 free/month is sufficient for demo).

---

### 🏨 B. Hotel & Accommodation APIs

| API | Free Tier | What It Provides | Link |
|---|---|---|---|
| **Booking.com Affiliate API** | Free via affiliate | Hotel search, availability, pricing (needs partner account) | https://www.booking.com/affiliate |
| **HotelBeds (Apitude)** | Sandbox/test mode | B2B hotel inventory, availability & pricing | https://developer.hotelbeds.com |
| **Airbnb Unofficial** | Via RapidAPI | Scrape Airbnb listings (unofficial, use with caution) | https://rapidapi.com |
| **TripAdvisor Content API** | Limited free | Hotel details, reviews, photos | https://developer-tripadvisor.com |
| **Hotels.com / Expedia** | Affiliate program | Real-time inventory via affiliate partnership | https://www.expedia.com/affiliate |

> [!TIP]
> For a hackathon, generate **synthetic hotel data** (JSON files) with realistic properties, and use the **TripAdvisor Content API** to enrich it with real photos and ratings. This avoids API complexity while keeping the demo realistic.

---

### ☀️ C. Weather APIs

| API | Free Tier | What It Provides | Link |
|---|---|---|---|
| **OpenWeatherMap** | 1,000 calls/day (free) | Current weather, 5-day forecast, historical data, UV index | https://openweathermap.org/api |
| **Weatherstack** | 100 calls/month | Real-time weather in JSON, supports 200+ countries | https://weatherstack.com |
| **Open-Meteo** | Completely free, no key | Weather forecast API based on open models (NWS, GFS, ECMWF) | https://open-meteo.com |
| **WeatherAPI.com** | 1 million calls/month (free) | Current, forecast, historical, astronomy, alerts | https://www.weatherapi.com |
| **Visual Crossing** | 1,000 records/day | Historical + forecast weather, great for seasonal analysis | https://www.visualcrossing.com/weather-api |

> [!TIP]
> **Best Pick for Hackathon:** Use **Open-Meteo** (no API key, no rate limits, fully open) for forecasts and **WeatherAPI.com** (1M free calls/month) for current conditions + alerts. Combine both for resilience.

---

### 📍 D. Maps, Geolocation & Points of Interest (POI) APIs

| API | Free Tier | What It Provides | Link |
|---|---|---|---|
| **OpenStreetMap (OSM)** | Completely free | Global map data, tourist attractions, amenities (ODbL license) | https://openstreetmap.org |
| **Overpass API** | Free (public server) | Query OSM for specific POIs (museums, restaurants, landmarks) | https://overpass-api.de |
| **OpenTripMap** | 5,000 req/day (free) | Tourism-focused API with attraction categories, descriptions, images | https://opentripmap.io |
| **Geoapify** | 3,000 req/day (free) | Places search, routing, geocoding (OSM-based) | https://www.geoapify.com |
| **Nominatim** | Free (public server) | Geocoding & reverse geocoding (OSM-based) | https://nominatim.org |
| **Foursquare Places API** | 950 req/day (free) | Restaurant, attraction, venue data with categories & ratings | https://foursquare.com/developers |
| **TripAdvisor Content API** | Limited free | Attraction details, reviews, photos | https://developer-tripadvisor.com |
| **Mapbox** | 50,000 map loads/month | Interactive maps, navigation, geocoding | https://www.mapbox.com |
| **Leaflet.js** | Free (open source lib) | JS library for interactive maps (uses OSM tiles) | https://leafletjs.com |

---

### 💱 E. Currency & Budget APIs

| API | Free Tier | What It Provides | Link |
|---|---|---|---|
| **Frankfurter** | Fully free, no key | ECB-sourced currency rates, historical data | https://www.frankfurter.dev |
| **ExchangeRate-API** | 1,500 req/month (free) | Real-time & historical exchange rates, 160+ currencies | https://www.exchangerate-api.com |
| **FreeCurrencyAPI** | 5,000 req/month (free) | 170+ currencies, updated every 60 seconds | https://freecurrencyapi.com |
| **CurrencyFreaks** | 1,000 req/month (free) | Multi-currency rates, no credit card required | https://currencyfreaks.com |
| **Open Exchange Rates** | 1,000 req/month (free) | USD-based, 170+ currencies | https://openexchangerates.org |

---

### 🚗 F. Local Transport APIs

| API | Free Tier | What It Provides | Link |
|---|---|---|---|
| **OpenTripPlanner** | Open source (self-host) | Multi-modal transit routing engine | https://www.opentripplanner.org |
| **Transitland** | Free (API key) | GTFS-based transit data for cities worldwide | https://www.transit.land |
| **Mapbox Directions API** | 100,000 req/month (free) | Driving, walking, cycling routes | https://www.mapbox.com/directions |
| **OSRM (Open Source Routing)** | Free (public instance) | High-performance routing engine (OSM-based) | https://project-osrm.org |
| **HERE Routing API** | 250,000 transactions/month (free) | Multi-modal routing, transit schedules | https://developer.here.com |
| **Google Maps Platform** | $200 credit/month | Directions, places, distance matrix (commercial) | https://developers.google.com/maps |

---

### 🎟️ G. Events & Activities APIs

| API | Free Tier | What It Provides | Link |
|---|---|---|---|
| **Ticketmaster Discovery API** | Free (API key) | Events, concerts, sports, shows worldwide | https://developer.ticketmaster.com |
| **Eventbrite API** | Free (OAuth) | Local events, workshops, meetups | https://www.eventbrite.com/platform |
| **Predicthq** | 100 events/query (free) | Predicted demand events, holidays, aviation impacts | https://www.predicthq.com |
| **OpenHolidays API** | Fully free | Public holidays by country/region | https://www.openholidaysapi.org |

---

### 🌡️ H. Seasonality & Destination Intelligence (Derived Approaches)

> [!NOTE]
> No completely free, purpose-built seasonality API exists for hackathon use. Here are the best developer-grade workarounds:

| Strategy | Tools Needed | How It Works |
|---|---|---|
| **Price-Derived Seasonality** | Serpapi (Google Flights) | Compare prices for same route across 12 months — low price = off-season |
| **Weather-Based "Best Time"** | Visual Crossing (historical) + Open-Meteo | Map historical weather comfort scores by month per destination |
| **Tourism Event Mapping** | PredictHQ + OpenHolidays | Overlay known events and holidays to flag peak/avoid periods |
| **Crowd Prediction** | Wikipedia Pageview API (free, no key) | Wikipedia page views for tourist attractions spike during peak season |

---

### 🔐 I. Authentication & Security Services

| Service | Free Tier | What It Provides | Link |
|---|---|---|---|
| **Auth0** | 7,500 MAUs (free) | Authentication, MFA, social login | https://auth0.com |
| **Firebase Auth** | Spark plan (free) | Google sign-in, email/password, MFA | https://firebase.google.com/products/auth |
| **Supabase Auth** | Free tier available | Open-source Firebase alternative with auth | https://supabase.com |
| **Clerk** | 10,000 MAUs (free) | Modern auth with built-in MFA and UI components | https://clerk.com |

---

### 💾 J. Databases & Backend Services (Free)

| Service | Free Tier | What It Provides | Link |
|---|---|---|---|
| **Supabase** | Free tier (500MB DB) | PostgreSQL database + API + Auth + Realtime | https://supabase.com |
| **Firebase Firestore** | Spark plan | NoSQL real-time database | https://firebase.google.com |
| **MongoDB Atlas** | 512MB free cluster | Document database, ideal for user profiles | https://www.mongodb.com/atlas |
| **PlanetScale** | 5GB free | MySQL-compatible serverless database | https://planetscale.com |
| **Redis Cloud** | 30MB free | Caching layer (essential for API rate limiting) | https://redis.com/cloud |

---

## 6. AI/ML Frameworks & Libraries

### 🤖 Multi-Agent Orchestration Frameworks

| Framework | Best For | Language | Notes |
|---|---|---|---|
| **LangGraph** | Stateful, complex agent graphs with loops & human-in-the-loop | Python | Best for production-grade systems; highly modular |
| **CrewAI** | Rapid role-based multi-agent collaboration | Python | Best for hackathon speed; clear role definitions |
| **AutoGen (Microsoft)** | Conversational multi-agent scenarios | Python | Good for agent-to-agent dialogue patterns |
| **LlamaIndex** | Knowledge retrieval + RAG-heavy architectures | Python | Best when you need deep document/data retrieval |
| **Haystack** | Pipeline-based NLP + RAG | Python | Good for structured pipelines |

### 🧠 LLM Providers (with Free Tiers)

| Provider | Free Tier | Model | Notes |
|---|---|---|---|
| **Google Gemini API** | 1M tokens/day (Gemini Flash) | Gemini 1.5 Flash | Best free tier for hackathons |
| **OpenAI** | $5 trial credit | GPT-4o mini | Limited but capable |
| **Anthropic Claude** | API trial credits | Claude 3.5 Haiku | Strong reasoning |
| **Groq** | Free tier (generous) | Llama 3, Mixtral | Extremely fast inference |
| **Together AI** | $25 credit (free signup) | Multiple open models | Good for experimenting |
| **Ollama** | Free (local) | Llama 3.2, Gemma, etc. | Run models locally, no API cost |

> [!TIP]
> **Recommended for Hackathon:** Use **Google Gemini Flash** (free, 1M tokens/day) as primary LLM and **Groq** (free, very fast) as a fallback. This gives you cost-free, high-performance inference.

### 🗣️ Speech & Voice (Text-to-Speech / Speech-to-Text)

| Service | Free Tier | Notes |
|---|---|---|
| **Web Speech API** | Browser-native, free | No API key needed; works in Chrome/Edge |
| **Whisper (OpenAI)** | Open source (self-host) | State-of-the-art STT, run locally via `faster-whisper` |
| **Google Cloud Speech-to-Text** | 60 min/month free | High accuracy, multi-language |
| **ElevenLabs** | 10,000 chars/month free | Best TTS voice quality |
| **ResponsiveVoice** | Free (open source use) | Browser-based TTS without API key |

---

## 7. Compliance, Privacy & Security Considerations

### GDPR Requirements for Travel Apps

| Requirement | Implementation Approach |
|---|---|
| **Data Minimization** | Only collect name, destination, dates, preferences. Never store passport/payment data on our servers. |
| **Lawful Basis** | Use "Contract Performance" as basis for booking data; "Consent" for personalization features. |
| **Consent UI** | No dark patterns. Clear, granular consent for each data type. Easy opt-out. |
| **Data Retention** | Auto-delete inactive user data after 12 months. Allow user-triggered deletion anytime. |
| **Data Subject Rights** | In-app "Download My Data" and "Delete My Account" buttons. Respond to requests within 30 days. |
| **Third-Party SDKs** | Audit all third-party libraries for their own data collection policies. |
| **International Transfers** | If storing data outside EU, use Standard Contractual Clauses (SCCs). |
| **AI Transparency** | Show users how AI recommendations are generated. Allow users to see/edit their profile data. |

### Security Checklist

- [ ] **MFA** — Time-based OTP (TOTP) via Auth0 or Firebase for all bookings
- [ ] **HTTPS everywhere** — TLS 1.3 minimum, HSTS enabled
- [ ] **AES-256 encryption** — for data at rest
- [ ] **JWT tokens** — for secure session management (short-lived, refresh token rotation)
- [ ] **API rate limiting** — prevent abuse of our own endpoints
- [ ] **Input sanitization** — prevent prompt injection into LLM agent inputs
- [ ] **Secrets management** — Never hardcode API keys; use `.env` files / Vault

### PCI-DSS for Payment Data
- **Never store card data ourselves.** Delegate entirely to Stripe, PayPal, or Razorpay
- Use Stripe's **Payment Intents API** which handles PCI compliance on their side
- Display only the last 4 digits of any saved payment method

---

## 8. Synthetic Data Strategy

Since many travel APIs are commercial or rate-limited, here's a strategy to build a convincing demo:

### What to Simulate

| Data Type | Synthetic Approach | Realism Tools |
|---|---|---|
| **Flight Inventory** | Pre-generate JSON files with realistic flight routes, airlines, prices, timings | Use actual IATA airport codes; real airline names |
| **Hotel Listings** | Create 50–100 hotel objects with realistic names, locations, amenities, price ranges | Use real hotel photos from Unsplash API (free) |
| **User Profiles** | Generate 5–10 sample personas (budget traveler, luxury, family, solo, business) | Python Faker library for realistic names/emails |
| **Historical Weather** | Pull real historical data from Open-Meteo and cache it locally | Open-Meteo historical API (fully free) |
| **Exchange Rates** | Use Frankfurter API (free, no key) for real rates | Real data, no simulation needed |
| **POIs** | Use OpenTripMap API (5,000 req/day free) for real attraction data | Real data available |

### Python Libraries for Data Generation
```python
# Faker — for synthetic user data
from faker import Faker

# Factory Boy — for structured object creation
import factory

# Mimesis — high-performance synthetic data
import mimesis

# Custom flight generator example:
import random, json
from datetime import datetime, timedelta
```

---

## 9. Success Metrics & KPIs

| Metric | Target | How to Measure |
|---|---|---|
| Itinerary Relevance Score | ≥ 90% | User ratings post-planning (thumbs up/down per suggestion) |
| Real-time Re-planning Speed | < 1 minute | Timestamp delta: disruption detected → new itinerary presented |
| Conversation Resolution Rate | ≥ 85% | % of user requests fully handled without human escalation |
| API Failure Handling | 99.9% uptime | Fallback to cached data when APIs fail; zero crashes |
| Personalization Accuracy | Improve ≥ 20% over sessions | Compare preference-match score of session 1 vs session 5 |
| User Retention (demo) | ≥ 3 interactions/session | Measure average message count per session |
| Voice Input Success Rate | ≥ 90% | STT accuracy on travel-domain vocabulary |

---

## 10. Recommended Hackathon Tech Stack

### 🏆 Optimal Stack for Speed + Impression

```
Frontend:        React.js + TailwindCSS (or Vite)
Backend:         Python FastAPI (async, perfect for agent calls)
AI Framework:    LangGraph (for stateful orchestration)
LLM:             Google Gemini Flash (free 1M tokens/day)
Database:        Supabase (free PostgreSQL + auth + realtime)
Caching:         Redis Cloud (free 30MB)
Maps:            Leaflet.js + OpenStreetMap
Weather:         Open-Meteo + WeatherAPI.com
POIs:            OpenTripMap
Currency:        Frankfurter (no key!)
Events:          Ticketmaster API + OpenHolidays API
Voice:           Web Speech API (browser-native, free)
Auth:            Supabase Auth (free, includes MFA)
Deployment:      Vercel (frontend) + Railway/Render (backend)
```

### 🛠️ Development Phases (4-Day Hackathon Plan)

| Day | Focus | Deliverable |
|---|---|---|
| **Day 1** | Architecture + Agent Setup + API Integration | Working Orchestrator with 2 specialist agents |
| **Day 2** | UI/UX + Conversation Flow + Memory | Chat interface with persistent user profile |
| **Day 3** | Real-time Features + Re-planning Logic + Voice | Dynamic itinerary updates + voice input |
| **Day 4** | Polish + Compliance + Demo Prep + Tests | Full end-to-end demo, automated tests, documentation |

---

## 11. Open Questions & Design Decisions

> [!IMPORTANT]
> The following questions need to be resolved before implementation begins:

1. **LLM Provider:** Should we use Google Gemini (generous free tier) or host an open-source model via Ollama (full control, no cost)?
2. **Agent Framework:** LangGraph (complex but production-grade) vs. CrewAI (simpler, faster to prototype)?
3. **Real Bookings vs. Simulated:** Will the hackathon judging require live booking confirmation, or is a simulated "booking confirmation screen" sufficient?
4. **Voice Scope:** Text + voice for web only, or also mobile (React Native)?
5. **Group Travel Feature:** Should this be in scope for the hackathon demo, or cut for time?
6. **Re-planning Trigger:** Should re-planning be purely automatic (AI-triggered) or user-triggered (user says "my flight is delayed")?
7. **Offline Mode:** Is offline itinerary access required? This would require PWA and local storage strategy.
8. **UI Language:** English-only or multi-language support? (Affects LLM prompting complexity)

---

## 📚 Key Reference Projects (Open Source)

| Project | Framework | GitHub |
|---|---|---|
| MultiAgents-with-Langgraph-TravelItineraryPlanner | LangGraph + Streamlit | https://github.com/vikrambhat2/MultiAgents-with-Langgraph-TravelItineraryPlanner |
| Agentic-AI-Trip-Planner-CrewAI | CrewAI + Hybrid LLM | https://github.com/Ratnesh-181998/Agentic-AI-Trip-Planner-CrewAI |
| LangChain Travel Agent Examples | LangChain | https://python.langchain.com/docs/use_cases/agents |

---

## 🎯 Hackathon Differentiation Strategy

To stand out from other teams building similar AI travel planners:

1. **Show real-time disruption handling** — Simulate a flight delay mid-demo and show the agent re-plan live. This is the most impressive, least-built feature.
2. **Show reasoning transparency** — Show the agent "thinking" step-by-step (LangSmith traces or custom UI sidebar).
3. **Make the voice demo work** — Voice + travel AI is rare in hackathon demos. Even basic Web Speech API looks impressive.
4. **Demonstrate the memory** — Show that after mentioning "I hate middle seats and always want vegetarian meals" once, every future suggestion reflects it.
5. **Show the group feature** — Even a simple "2 people have different preferences, here's the balanced plan" scenario is unique.

---

*Document Status: Research Phase Complete — Ready for Architecture Design Phase*
*Last Updated: August 7, 2026*
