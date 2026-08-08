# Tripo - Integration Roadmap (Next Steps)

This roadmap details a phase-by-phase implementation plan to remove mock data and link the React frontend to the FastAPI backend.

---

## 🗺️ Phase-by-Phase Integration Plan

```mermaid
graph TD
    P1[Phase 1: Auth & API Interceptor] --> P2[Phase 2: RAG Chat & Companion]
    P2 --> P3[Phase 3: Live Itinerary Assembly]
    P3 --> P4[Phase 4: Booking Orchestration]
    P4 --> P5[Phase 5: Real-time Disruption Event Loop]
```

### 🔐 Phase 1: Authentication & API Interceptor
* **Objective:** Secure the client-server boundary and maintain sessions.
* **Steps:**
  1. Create a centralized HTTP client instance (e.g. using `axios` or a customized `fetch` wrapper) in `src/services/api/client.ts`.
  2. Implement an interceptor that automatically appends the `Authorization: Bearer <token>` header to all outgoing requests.
  3. Update `authStore.ts` to persist user sessions and tokens (e.g., using `localStorage` or `sessionStorage`).
  4. Replace `auth.api.ts` mock login/signup endpoints with requests to `/api/v1/auth/login` and `/api/v1/auth/signup`.
  5. Fetch actual traveler profile information from `/api/v1/travel/profile` to populate user preferences on login.

---

### 💬 Phase 2: RAG Chat & Companion
* **Objective:** Enable multi-agent conversational travel planning.
* **Steps:**
  1. Replace static mock messages inside `CompanionPage.tsx` and `CompanionWorkspacePage.tsx` with active chat logs.
  2. Implement the text submission handler to post queries to the backend chat API:
     * **Endpoint:** `POST /api/v1/chat`
     * **Body:** `{ "message": "...", "session_id": "..." }`
  3. Render active citations, grounding scores (`groundingScore`), and timing data (`latencyMs`) dynamically from the backend `ChatResponse`.
  4. Establish WebSockets or simple polling if streaming response chunks is desired for typing animations.

---

### 📅 Phase 3: Live Itinerary & Search Integration
* **Objective:** Generate and display real-time flights, hotels, and custom travel itineraries.
* **Steps:**
  1. Wire the search cards in `FlightsPage.tsx` and `HotelsPage.tsx` to search queries:
     * `GET /api/v1/travel/search/flights`
     * `GET /api/v1/travel/search/hotels`
  2. Map the "Create AI Itinerary" button on the planner dashboard to call the AI-powered assembly service:
     * **Endpoint:** `POST /api/v1/travel/itineraries/ai`
     * **Body:** `TravelSearchRequest` schema (dates, destination, interests, budget).
  3. Replace the static trip list in `MyTripsPage.tsx` with a call to `GET /api/v1/travel/itineraries`.
  4. Dynamically populate `ItineraryPanel.tsx` in the companion workspace by fetching itinerary items (`GET /api/v1/travel/itineraries/{itinerary_id}`) for the current chat session.

---

### 💳 Phase 4: Booking Orchestration
* **Objective:** Support draft booking creation and explicit payment confirmations.
* **Steps:**
  1. Bind the "Draft Booking" buttons on itinerary item cards (flights or hotel rooms) to:
     * **Endpoint:** `POST /api/v1/travel/bookings/draft`
     * **Body:** `BookingDraftRequest` (itinerary item details, prices, booking type).
  2. Update the UI to render a "Booking Pending Confirmation" state when a draft exists.
  3. Bind the "Confirm Booking" button (which shows a payment voucher/QR card) to:
     * **Endpoint:** `POST /api/v1/travel/bookings/{booking_id}/confirm`
  4. Load the confirmed itinerary updates to reflect successfully booked items.

---

### 🚨 Phase 5: Real-time Disruption Event Loop
* **Objective:** Demonstrate live AI-guided itinerary alterations during flight delays or weather changes.
* **Steps:**
  1. Implement a manual refresh button on active itinerary timelines to trigger disruption inspection:
     * **Endpoint:** `POST /api/v1/travel/disruptions/check?itinerary_id={id}`
  2. When the backend returns an alert (e.g. flight cancellation), trigger a visual overlay modal highlighting the conflict.
  3. Wire the "Auto Re-plan with AI" button on the conflict modal to:
     * **Endpoint:** `POST /api/v1/travel/itineraries/{itinerary_id}/replan?alert_id={alert_id}`
  4. Once resolved, reload the timeline in `ItineraryPanel.tsx` to show the corrected travel slots.
