export const ROUTES = {
    PUBLIC : {
        HOME: '/',
        DOCS: '/docs',
        WATCH_DEMO: '/demo',
        AUTH : {
            LOGIN: '/login',
            SIGNUP: '/signup',
            FORGOT_PASSWORD: '/forgot-password',
            RESET_PASSWORD: '/reset-password/:token',
        }
    },    
    // Protected Routes
    PROTECTED_ROUTES : {
        USERS : {
            WELCOME: '/welcome',
            HOME: '/home',
            COMPANION: '/companion',
            COMPANION_CHAT: '/companion/chat/:chatId',
            COMPANION_WORKSPACE: '/companion/workspace',
            COMPANION_WORKSPACE_CHAT: '/companion/workspace/:chatId',
            MY_TRIPS: '/trips',
            FLIGHTS: '/flights',
            HOTELS: '/hotels',
            WISHLIST: '/wishlist',
            BOOKINGS: '/bookings',
            PROFILE: '/profile',
            NOTIFICATIONS: '/notifications',
            MY_AGENTS: '/agents',
            HELP: '/help',
            SETTINGS: {
                BASE: '/settings',
            },
            PROFILE_SETUP: {
                BASE: '/profile',
            },
        },
        ADMIN : {
            OPERATIONS: '/admin/operations',
        }
    }
};

export const LANDING_PAGE_SECTIONS = {
    HERO: 'hero',
    FEATURES: 'features',
    HOW_IT_WORKS: 'how-it-works',
    SECURITY: 'security',
    FOOTER: 'footer',
};

/**
 * Returns the anchor path for a given section ID.
 */
export const getSectionAnchor = (sectionId: string): string => `${ROUTES.PUBLIC.HOME}#${sectionId}`;
