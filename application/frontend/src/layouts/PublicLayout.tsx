import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { ROUTES } from '@/routes/routes';
import Navbar from '@/components/Navbar';
import Footer from '@/pages/public/landing_page/sections/Footer';

export default function PublicLayout() {
    const location = useLocation();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuthStore();
    const isAuthPage = ['/login', '/signup', '/forgot-password'].includes(location.pathname) || location.pathname.startsWith('/reset-password');

    useEffect(() => {
        if (isAuthenticated) {
            navigate(ROUTES.PROTECTED_ROUTES.USERS.HOME);
        }
    }, [isAuthenticated, navigate]);

    return (
        <div className="min-h-screen w-full max-w-[1536px] mx-auto px-4 sm:px-6 md:px-8 lg:px-20 bg-slate-50 flex flex-col items-center">
            {!isAuthPage && (
                <div className="w-full">
                    <Navbar />
                </div>
            )}
            <main className={`w-full flex-1 flex flex-col items-center ${isAuthPage ? 'justify-center my-auto min-h-screen' : ''}`}>
                <Outlet />
            </main>
            {!isAuthPage && (
                <div className="w-full">
                    <Footer />
                </div>
            )}
        </div>
    );
}
