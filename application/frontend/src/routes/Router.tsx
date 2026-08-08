import { Routes, Route, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import PublicLayout from '../layouts/PublicLayout';
import ProtectedLayout from '../layouts/ProtectedLayout';
import LandingPage from '../pages/public/landing_page/landing_page';
import LoginPage from '../pages/auth/LoginPage';
import SignupPage from '../pages/auth/SignupPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';

// Protected Pages
import WelcomePage from '../pages/protected/user/welcome/WelcomePage';
import HomePage from '../pages/protected/user/home/HomePage';
import CompanionPage from '../pages/protected/user/companion/CompanionPage';
import CompanionWorkspacePage from '../pages/protected/user/companion/CompanionWorkspacePage';
import MyTripsPage from '../pages/protected/user/my_trips/MyTripsPage';
import FlightsPage from '../pages/protected/user/flights/FlightsPage';
import HotelsPage from '../pages/protected/user/hotels/HotelsPage';
import WishlistPage from '../pages/protected/user/wishlist/WishlistPage';
import ProfilePage from '../pages/protected/user/profile/ProfilePage';
import NotificationsPage from '../pages/protected/user/notifications/NotificationsPage';
import AgentsPage from '../pages/protected/user/agents/AgentsPage';
import SettingsPage from '../pages/protected/user/settings/SettingsPage';
import HelpPage from '../pages/protected/user/help/HelpPage';
import JourneyPage from '../pages/protected/user/journey/JourneyPage';

import AdminPage from '../pages/protected/admin/AdminPage';

import { ROUTES } from './routes';

const Router = () => {
    return (
        <AnimatePresence mode="wait">
            <Routes>
                {/* Public Routes with PublicLayout */}
                <Route element={<PublicLayout />}>
                    <Route
                        path={ROUTES.PUBLIC.HOME}
                        element={
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.5 }}
                                className="w-full flex flex-col items-center"
                            >
                                <LandingPage />
                            </motion.div>
                        }
                    /> 
                    <Route path={ROUTES.PUBLIC.AUTH.LOGIN} element={<LoginPage />} />
                    <Route path={ROUTES.PUBLIC.AUTH.SIGNUP} element={<SignupPage />} />
                    <Route path={ROUTES.PUBLIC.AUTH.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
                    <Route path={ROUTES.PUBLIC.AUTH.RESET_PASSWORD} element={<ResetPasswordPage />} />
                </Route>

                {/* Protected Routes with ProtectedLayout */}
                <Route element={<ProtectedLayout />}>
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.WELCOME} element={<WelcomePage />} />
                    <Route path="/dashboard" element={<Navigate to={ROUTES.PROTECTED_ROUTES.USERS.HOME} replace />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.HOME} element={<HomePage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.COMPANION} element={<CompanionPage />} />
                    <Route path="/companion/chat" element={<Navigate to={ROUTES.PROTECTED_ROUTES.USERS.COMPANION} replace />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.COMPANION_CHAT} element={<CompanionPage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.MY_TRIPS} element={<MyTripsPage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.FLIGHTS} element={<FlightsPage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.HOTELS} element={<HotelsPage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.WISHLIST} element={<WishlistPage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.PROFILE_SETUP.BASE} element={<ProfilePage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.NOTIFICATIONS} element={<NotificationsPage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.MY_AGENTS} element={<AgentsPage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.SETTINGS.BASE} element={<SettingsPage />} />
                    <Route path={ROUTES.PROTECTED_ROUTES.USERS.HELP} element={<HelpPage />} />
                    <Route path="/journey/:tripId" element={<JourneyPage />} />
                    {/* Admin routes */}
                    <Route path={ROUTES.PROTECTED_ROUTES.ADMIN.OPERATIONS} element={<AdminPage />} />
                </Route>

                {/* Standalone Fullscreen Companion Workspace */}
                <Route path={ROUTES.PROTECTED_ROUTES.USERS.COMPANION_WORKSPACE} element={<CompanionWorkspacePage />} />
                <Route path={ROUTES.PROTECTED_ROUTES.USERS.COMPANION_WORKSPACE_CHAT} element={<CompanionWorkspacePage />} />
            </Routes>
        </AnimatePresence>
    );
};

export default Router;
