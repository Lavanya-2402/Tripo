import axiosInstance from '../../axios.config';

export interface FlightSearchQuery {
    destination: string;
    departure_date: string; // YYYY-MM-DD
    origin?: string;
    max_price?: number;
}

export interface HotelSearchQuery {
    city: string;
    max_price_per_night?: number;
    checkin?: string;
    checkout?: string;
}

export interface ItinerarySearchRequest {
    destination: string;
    origin?: string;
    departure_date: string; // YYYY-MM-DD
    return_date?: string; // YYYY-MM-DD
    travelers: number;
    budget_per_day_usd?: number;
    interests: string[];
}

export const travelAPI = {
    searchFlights: async (params: FlightSearchQuery) => {
        return axiosInstance.get('/travel/search/flights', { params });
    },

    searchHotels: async (params: HotelSearchQuery) => {
        return axiosInstance.get('/travel/search/hotels', { params });
    },

    createItinerary: async (search: ItinerarySearchRequest) => {
        return axiosInstance.post('/travel/itineraries', search);
    },

    createItineraryAI: async (search: ItinerarySearchRequest) => {
        return axiosInstance.post('/travel/itineraries/ai', search);
    },

    listItineraries: async () => {
        return axiosInstance.get('/travel/itineraries');
    },

    getItinerary: async (id: string) => {
        return axiosInstance.get(`/travel/itineraries/${id}`);
    },

    deleteItinerary: async (id: string) => {
        return axiosInstance.delete(`/travel/itineraries/${id}`);
    },

    getProfile: async () => {
        return axiosInstance.get('/travel/profile');
    },

    updateProfile: async (data: any) => {
        return axiosInstance.put('/travel/profile', data);
    },

    getWeather: async (location: string, startDate: string, endDate: string) => {
        return axiosInstance.get('/travel/search/weather', {
            params: {
                location,
                start_date: startDate,
                end_date: endDate
            }
        });
    },

    listBookings: async () => {
        return axiosInstance.get('/travel/bookings');
    },

    confirmBooking: async (bookingId: string) => {
        return axiosInstance.post(`/travel/bookings/${bookingId}/confirm`);
    },

    checkDisruptions: async (itineraryId: string) => {
        return axiosInstance.post('/travel/disruptions/check', null, {
            params: { itinerary_id: itineraryId }
        });
    },

    replanItinerary: async (itineraryId: string, alertId: string) => {
        return axiosInstance.post(`/travel/itineraries/${itineraryId}/replan`, null, {
            params: { alert_id: alertId }
        });
    },

    getWishlist: async () => {
        return axiosInstance.get('/travel/wishlist');
    },

    addWishlistItem: async (data: any) => {
        return axiosInstance.post('/travel/wishlist', data);
    },

    deleteWishlistItem: async (id: string) => {
        return axiosInstance.delete(`/travel/wishlist/${id}`);
    }
};
