import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
    Briefcase,
    FileText,
    Bell,
    Settings,
    HelpCircle,
    LogOut,
    User,
    Menu,
    LayoutDashboard,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Monitor,
    Maximize2,
    Sparkles as SparklesIcon,
    Plane,
    Building,
    Map,
    Compass,
    Heart,
    CreditCard,
    Home,
    CalendarDays,
    MessageSquare,
    Plus,
    Terminal,
    Mail
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { ROUTES } from '@/routes/routes';
import { Button } from "@/components/ui/Button";

import { useNotificationStore } from '@/stores/notificationStore';
import { useAgentStore } from '@/stores/agentStore';
import ConversationHistoryModal from '@/components/companion/ConversationHistoryModal';
import { useChatStore } from '@/stores/chatStore';
import { CommandPalette } from '@/components/weave/CommandPalette';

export default function ProtectedLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [, setUserMenuOpen] = useState(false);
    const [profileSubMenuOpen, setProfileSubMenuOpen] = useState(false);
    const [logoutVisible, setLogoutVisible] = useState(false);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [activeHistoryTitle, setActiveHistoryTitle] = useState<string | null>(null);
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
    const { sessions, fetchSessions } = useChatStore();
    const { unreadCount, fetchUnreadCount, connect, disconnect } = useNotificationStore();
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, user, isAuthenticated } = useAuthStore();
    const userMenuRef = useRef<HTMLDivElement>(null);

    const commands = useMemo(() => [
        { id: 'home', label: 'Go to Home Dashboard', hint: 'Overview maps, notifications and stats', icon: Home, run: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.HOME) },
        { id: 'companion', label: 'Open AI Companion Chat', hint: 'Conversational travel assistant', icon: MessageSquare, run: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION) },
        { id: 'trips', label: 'Saved Journeys & Itineraries', hint: 'Day-by-day vertical timelines', icon: Map, run: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.MY_TRIPS) },
        { id: 'explore', label: 'Explore & Discover Points', hint: 'Wishlisted places and attractions', icon: Heart, run: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.WISHLIST) },
        { id: 'notifications', label: 'Alerts & Notifications', hint: 'Weather and transit warning logs', icon: Bell, run: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.NOTIFICATIONS) },
        { id: 'settings', label: 'Account Settings', hint: 'MFA, profile and budget tier options', icon: Settings, run: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.SETTINGS.BASE) }
    ], [navigate]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setCommandPaletteOpen(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const handleAskCopilot = async (query: string) => {
        const { sendMessage } = useChatStore.getState();
        await sendMessage(query);
        navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION);
    };

    useEffect(() => {
        if (!isAuthenticated) {
            navigate(ROUTES.PUBLIC.HOME);
        }
    }, [isAuthenticated, navigate]);

    // Profile Setup Steps for Tripo mobile submenu
    const PROFILE_SETUP_STEPS = [
        { id: 'personal', title: 'Personal Info', icon: User, path: ROUTES.PROTECTED_ROUTES.USERS.PROFILE_SETUP.BASE + '/personal' },
        { id: 'documents', title: 'Travel Documents', icon: FileText, path: '/profile/documents' },
        { id: 'preferences', title: 'Travel Style', icon: SparklesIcon, path: '/profile/preferences' },
        { id: 'payments', title: 'Payment Vault', icon: CreditCard, path: '/profile/payments' },
        { id: 'security', title: 'Security & MFA', icon: Settings, path: '/profile/security' },
    ];

    const isOnProfileSetup = location.pathname.startsWith(ROUTES.PROTECTED_ROUTES.USERS.PROFILE_SETUP.BASE);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
                setUserMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        fetchUnreadCount();
        connect();
        fetchSessions();

        useAgentStore.getState().startPolling();

        return () => {
            disconnect();
            useAgentStore.getState().stopPolling();
        };
    }, [fetchUnreadCount, connect, disconnect, fetchSessions]);

    useEffect(() => {
        fetchUnreadCount();
    }, [location.pathname, fetchUnreadCount]);

    useEffect(() => {
        if (isOnProfileSetup) {
            setProfileSubMenuOpen(true);
        }
    }, [isOnProfileSetup]);

    useEffect(() => {
        const match = location.pathname.match(/^\/companion\/chat\/([^/]+)$/);
        if (match) {
            const id = match[1];
            const found = sessions.find(s => s.id === id);
            if (found) {
                setActiveHistoryTitle(found.title || 'Trip Plan');
                return;
            }
        }
        if (location.pathname === ROUTES.PROTECTED_ROUTES.USERS.COMPANION) {
            setActiveHistoryTitle(null);
            return;
        }
    }, [location.pathname, sessions]);

    const handleLogout = () => {
        logout();
        navigate(ROUTES.PUBLIC.HOME);
    };

    // Exactly 6 navigation items representing the requested screens
    const generalItems = [
        {
            label: 'Home',
            icon: Home,
            path: ROUTES.PROTECTED_ROUTES.USERS.HOME,
        },
        {
            label: 'Companion',
            icon: MessageSquare,
            path: ROUTES.PROTECTED_ROUTES.USERS.COMPANION,
        },
        {
            label: 'My Trips',
            icon: Map,
            path: ROUTES.PROTECTED_ROUTES.USERS.MY_TRIPS,
        },
        {
            label: 'Explore & Discover',
            icon: Heart,
            path: ROUTES.PROTECTED_ROUTES.USERS.WISHLIST,
        },
    ];

    const isAdmin = user?.role === 'admin' || user?.email === 'admin@tripo.com';

    const bottomItems = [
        ...(isAdmin ? [{
            label: 'AI Command Center',
            icon: Terminal,
            path: ROUTES.PROTECTED_ROUTES.ADMIN.OPERATIONS,
        }] : []),
        {
            label: 'Notifications',
            icon: Bell,
            path: ROUTES.PROTECTED_ROUTES.USERS.NOTIFICATIONS,
        },
        {
            label: 'Settings',
            icon: Settings,
            path: ROUTES.PROTECTED_ROUTES.USERS.SETTINGS.BASE,
        },
        {
            label: 'Help & Support',
            icon: HelpCircle,
            path: ROUTES.PROTECTED_ROUTES.USERS.HELP,
        },
    ];

    const navItems = [...generalItems, ...bottomItems];

    const isActive = (path: string) => {
        if (path === ROUTES.PROTECTED_ROUTES.USERS.HOME && (location.pathname === ROUTES.PROTECTED_ROUTES.USERS.HOME || location.pathname === '/dashboard')) {
            return true;
        }
        if (path === ROUTES.PROTECTED_ROUTES.USERS.COMPANION) {
            return location.pathname === ROUTES.PROTECTED_ROUTES.USERS.COMPANION || location.pathname.startsWith('/companion/chat/');
        }
        if (path === ROUTES.PROTECTED_ROUTES.USERS.PROFILE_SETUP.BASE || path === ROUTES.PROTECTED_ROUTES.USERS.SETTINGS.BASE || path === ROUTES.PROTECTED_ROUTES.USERS.MY_TRIPS || path === ROUTES.PROTECTED_ROUTES.USERS.HELP || path === ROUTES.PROTECTED_ROUTES.USERS.NOTIFICATIONS || path === ROUTES.PROTECTED_ROUTES.ADMIN.OPERATIONS) {
            return location.pathname.startsWith(path);
        }
        return location.pathname === path;
    };

    const getBreadcrumbSegments = () => {
        const segments: { label: string; path: string | null }[] = [];

        const activeItem = navItems.find((item) => isActive(item.path));
        if (!activeItem) {
            segments.push({ label: 'Home', path: null });
            return segments;
        }

        if (activeItem.path === ROUTES.PROTECTED_ROUTES.USERS.MY_TRIPS) {
            segments.push({ label: 'My Trips', path: ROUTES.PROTECTED_ROUTES.USERS.MY_TRIPS });
            if (location.pathname !== ROUTES.PROTECTED_ROUTES.USERS.MY_TRIPS) {
                segments.push({ label: 'Itinerary Detail', path: null });
            }
            return segments;
        }

        if (activeItem.path === ROUTES.PROTECTED_ROUTES.USERS.COMPANION) {
            segments.push({ label: 'Companion', path: ROUTES.PROTECTED_ROUTES.USERS.COMPANION });
            if (location.pathname.startsWith('/companion/chat/')) {
                const parts = location.pathname.split('/companion/chat/');
                const chatId = parts[1];
                const found = sessions.find((s) => s.id === chatId);
                const title = activeHistoryTitle || found?.title || 'Trip Plan';
                segments.push({ label: `Chat | ${title}`, path: null });
            }
            return segments;
        }

        segments.push({ label: activeItem.label, path: null });
        return segments;
    };

    const userInitials = user?.name
        ? user.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
        : 'T';

    const userName = user?.name || user?.full_name || 'Traveler';

    const renderNavItem = (item: any, onClickCallback: any = null) => {
        const isNotif = item.label === 'Notifications';
        const count = isNotif ? Number(unreadCount) : 0;
        const hasUnread = count > 0;
        const active = isActive(item.path);

        return (
            <Link
                key={item.path}
                to={item.path}
                onClick={onClickCallback}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 relative
                    ${active
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-brand-700'
                }`}
            >
                <div className="relative">
                    <item.icon className={`h-5 w-5 flex-shrink-0 ${active ? 'text-white' : 'text-slate-500 hover:text-brand-600'}`} />
                    {hasUnread && (
                        <span className="absolute -top-1 -right-1 flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-md bg-brand-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-md h-2 w-2 bg-brand-500"></span>
                        </span>
                    )}
                </div>
                <span className="flex-1 truncate">{item.label}</span>
                {hasUnread && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                        {count > 99 ? '99+' : count}
                    </span>
                )}
            </Link>
        );
    };

    const renderCompanionNavItem = (item: any, onClickCallback: any = null) => {
        const active = isActive(item.path);

        const handleNewChatClick = (e: React.MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            window.dispatchEvent(new CustomEvent('tripo-new-chat'));
            setActiveHistoryTitle(null);
            navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION);
            if (onClickCallback) onClickCallback();
        };

        const handleToggleHistory = (e: React.MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setHistoryOpen(!historyOpen);
        };

        const handleHistoryClick = (id: string, title: string) => {
            setActiveHistoryTitle(title);
            navigate(`/companion/chat/${id}`);
            if (onClickCallback) onClickCallback();
        };

        return (
            <div key={item.path} className="space-y-1">
                <div
                    className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 relative group
                        ${active
                        ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-brand-700'
                    }`}
                >
                    <Link
                        to={item.path}
                        onClick={onClickCallback}
                        className="flex items-center gap-3 flex-1 min-w-0"
                    >
                        <div className="relative">
                            <item.icon className={`h-5 w-5 flex-shrink-0 ${active ? 'text-white' : 'text-slate-505 hover:text-brand-650'}`} />
                        </div>
                        <span className="truncate">{item.label}</span>
                    </Link>

                    <div className="flex items-center gap-1 shrink-0 ml-2">
                        <button
                            onClick={handleNewChatClick}
                            title="New Chat"
                            className={`p-1 rounded-md transition-all cursor-pointer
                                ${active 
                                    ? 'text-white/80 hover:text-white hover:bg-white/20' 
                                    : 'text-slate-400 hover:text-slate-750 hover:bg-slate-200'
                                }`}
                        >
                            <Plus className="h-4 w-4" />
                        </button>
                        <button
                            onClick={handleToggleHistory}
                            title="Toggle History"
                            className={`p-1 rounded-md transition-all cursor-pointer
                                ${active 
                                    ? 'text-white/80 hover:text-white hover:bg-white/20' 
                                    : 'text-slate-400 hover:text-slate-750 hover:bg-slate-200'
                                }`}
                        >
                            {historyOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                    </div>
                </div>

                {historyOpen && (
                    <div className="pl-2 py-1 space-y-1 border-l border-slate-200 ml-4">
                        {sessions.slice(0, 4).map((hist) => (
                            <button
                                key={hist.id}
                                onClick={() => handleHistoryClick(hist.id, hist.title || 'Trip Plan')}
                                className={`w-full text-left py-1 px-2 text-xs rounded-md transition-colors truncate block cursor-pointer
                                    ${
                                        location.pathname === `/companion/chat/${hist.id}`
                                            ? 'text-slate-800 font-bold bg-slate-100'
                                            : 'text-slate-500 hover:bg-brand-50 hover:text-brand-600 font-semibold'
                                    }`}
                            >
                                {hist.title || `Trip Plan (${hist.id.slice(0, 6)})`}
                            </button>
                        ))}
                        {sessions.length > 4 && (
                            <button
                                onClick={() => setHistoryModalOpen(true)}
                                className="group w-full py-1 px-2 text-xs rounded-md text-brand-600 hover:bg-brand-50 hover:text-brand-700 transition-colors font-semibold hover:font-bold cursor-pointer"
                            >
                                <div className="flex items-center gap-1">
                                    <span>View all ({sessions.length})</span>
                                    <ChevronRight className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-[100px]" />
                                </div>
                            </button>
                        )}
                    </div>
                )}
            </div>
        );
    };

    const renderSectionHeader = (title: string, hasMenu = false) => {
        return (
            <div className="flex items-center justify-between px-3 pt-6 pb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</span>
                {hasMenu && (
                    <button className="text-slate-400 hover:text-slate-600">
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                            <circle cx="8" cy="3" r="1.5" />
                            <circle cx="8" cy="8" r="1.5" />
                            <circle cx="8" cy="13" r="1.5" />
                        </svg>
                    </button>
                )}
            </div>
        );
    };

    const renderProfileToggleBlock = () => {
        return (
            <div className="space-y-1.5 w-full mt-2">
                {logoutVisible && (
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-semibold text-red-650 bg-red-50 hover:bg-red-100 transition-colors duration-150 w-full cursor-pointer shadow-xs border border-red-100/50"
                    >
                        <LogOut className="h-5 w-5" />
                        <span>Logout</span>
                    </button>
                )}
                <button
                    onClick={() => setLogoutVisible(!logoutVisible)}
                    className={`flex items-center gap-3 p-2.5 rounded-md text-left transition-all duration-200 w-full cursor-pointer bg-slate-50 border border-slate-200/60 hover:bg-slate-100 hover:border-slate-350/80
                        ${logoutVisible ? 'ring-1 ring-brand-500/20 bg-slate-100 border-slate-300' : ''}`}
                >
                    <div className="h-9 w-9 rounded-full bg-brand-600 text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-xs">
                        {userInitials}
                    </div>
                    <div className="flex-1 min-w-0">
                        <span className="text-xs font-bold text-slate-800 truncate block">{userName}</span>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">{user?.email || 'no-email@tripo.com'}</p>
                    </div>
                    <div className="shrink-0 flex items-center justify-center">
                        {logoutVisible ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                        )}
                    </div>
                </button>
            </div>
        );
    };

    return (
        <>
        <div className="h-screen w-full overflow-hidden flex bg-slate-100 font-sans">
            {/* Mobile Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-72 my-2 bg-white rounded-r-md border-r border-slate-200 shadow-xl transform transition-transform duration-300 ease-in-out lg:hidden
                    ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                <div className="flex flex-col h-full overflow-hidden">
                    {/* Mobile Logo Section */}
                    <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 flex-shrink-0">
                        <Link to={ROUTES.PROTECTED_ROUTES.USERS.HOME} className="flex items-center gap-3">
                            <div className="flex flex-row items-center gap-2">
                                <span className="font-bold text-slate-900 text-base">Tripo</span>
                                <span className="text-xs text-brand-600 font-semibold bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200/50">v1.0</span>
                            </div>
                        </Link>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSidebarOpen(false)}
                            className="text-slate-400 hover:text-slate-600"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </Button>
                    </div>

                    {/* Mobile Navigation Links */}
                    <nav className="flex-1 overflow-y-auto custom-scrollbar px-3 py-2">
                        {renderSectionHeader('General')}
                        <div className="space-y-0.5 pb-2 border-b border-slate-200">
                            {generalItems.map((item) => {
                                if (item.label === 'Companion') {
                                    return renderCompanionNavItem(item, () => setSidebarOpen(false));
                                }
                                return renderNavItem(item, () => setSidebarOpen(false));
                            })}
                        </div>
                    </nav>

                    {/* Mobile Bottom Section */}
                    <div className="border-t border-slate-200 px-3 py-3 space-y-0.5">
                        {bottomItems.map((item) => renderNavItem(item, () => setSidebarOpen(false)))}
                        {renderProfileToggleBlock()}
                    </div>
                </div>
            </aside>

            {/* Mobile Sidebar Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Desktop Sidebar (Fixed Width 64, No Collapse Button) */}
            <aside className="hidden lg:flex flex-col relative h-full bg-slate-100 w-64 flex-shrink-0">
                <div className="flex flex-col h-full overflow-hidden">
                    {/* Desktop Logo Section */}
                    <div className="h-16 flex items-center mt-2.5 pl-4 border-b border-slate-200 flex-shrink-0">
                        <Link to={ROUTES.PROTECTED_ROUTES.USERS.HOME} className="flex items-center gap-3 hover:opacity-90 p-2 rounded-md">
                            <div className="flex flex-row items-center gap-2">
                                <span className="font-bold text-slate-900 text-lg tracking-tight">Tripo</span>
                                <span className="text-xs text-brand-600 font-semibold bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200/50">v1.0</span>
                            </div>
                        </Link>
                    </div>

                    {/* Desktop Navigation Links */}
                    <nav className="flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden px-3 py-2">
                        {renderSectionHeader('General')}
                        <div className="space-y-0.5 pb-2 border-b border-slate-200">
                            {generalItems.map((item) => {
                                if (item.label === 'Companion') {
                                    return renderCompanionNavItem(item);
                                }
                                return renderNavItem(item);
                            })}
                        </div>
                    </nav>

                    {/* Desktop Bottom Section */}
                    <div className="border-t border-slate-200 px-3 py-3 space-y-0.5" ref={userMenuRef}>
                        {bottomItems.map((item) => renderNavItem(item))}
                        {renderProfileToggleBlock()}
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden bg-white rounded-md lg:border lg:border-slate-200 m-2 lg:m-0 lg:my-2 lg:mr-2 shadow-sm">
                {/* Mobile Header */}
                <header className="lg:hidden h-14 flex-none bg-white border-b border-slate-200 flex items-center justify-between px-3">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSidebarOpen(true)}
                            className="text-brand-600 -ml-2"
                        >
                            <Menu className="h-5 w-5" />
                        </Button>
                        <div className="flex items-center gap-1.5 text-sm overflow-hidden truncate">
                            <span
                                onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.HOME)}
                                className="text-slate-500 cursor-pointer text-xs"
                            >
                                Tripo
                            </span>
                            {getBreadcrumbSegments().map((segment, index, arr) => (
                                <React.Fragment key={index}>
                                    <ChevronRight className="h-3 w-3 text-slate-300 shrink-0" />
                                    {segment.path && index < arr.length - 1 ? (
                                        <span
                                            onClick={() => navigate(segment.path!)}
                                            className="text-slate-500 cursor-pointer truncate text-xs"
                                        >
                                            {segment.label}
                                        </span>
                                    ) : (
                                        <span className="font-bold text-slate-900 truncate text-xs">
                                            {segment.label}
                                        </span>
                                    )}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>

                    {/* Mobile Header Right Controls */}
                    <div className="flex items-center gap-2">
                        {location.pathname.startsWith(ROUTES.PROTECTED_ROUTES.USERS.COMPANION) ? (
                            <button
                                onClick={() => {
                                    const parts = location.pathname.split('/companion/chat/');
                                    const chatId = parts.length > 1 ? parts[1] : undefined;
                                    navigate(chatId ? `/companion/workspace/${chatId}` : '/companion/workspace');
                                }}
                                title="Workspace"
                                className="h-8 w-8 rounded-md flex items-center justify-center text-slate-500 hover:text-brand-600 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 transition-all cursor-pointer"
                            >
                                <Maximize2 size={15} />
                            </button>
                        ) : (
                            <button
                                onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION)}
                                title="Open Companion"
                                className="h-8 w-8 rounded-md flex items-center justify-center text-slate-400 hover:text-brand-600 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 transition-all cursor-pointer"
                            >
                                <MessageSquare size={15} />
                            </button>
                        )}
                    </div>
                </header>

                {/* Desktop Top Bar */}
                <header className="hidden lg:flex h-16 flex-none items-center justify-between px-6 border-b border-slate-200">
                    <div className="flex items-center gap-2 text-sm">
                        <span onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.HOME)} className="text-slate-500 cursor-pointer hover:underline">Tripo</span>
                        {getBreadcrumbSegments().map((segment, index, arr) => (
                            <span key={index} className="flex items-center gap-2">
                                <ChevronRight className="h-4 w-4 text-slate-300" />
                                {segment.path && index < arr.length - 1 ? (
                                    <span
                                        onClick={() => navigate(segment.path!)}
                                        className="text-slate-500 cursor-pointer hover:underline"
                                    >
                                        {segment.label}
                                    </span>
                                ) : (
                                    <span className="font-semibold text-slate-900">{segment.label}</span>
                                )}
                            </span>
                        ))}
                    </div>

                    {/* Right side: Companion / Workspace shortcuts */}
                    {location.pathname.startsWith(ROUTES.PROTECTED_ROUTES.USERS.COMPANION) ? (
                        <button
                            onClick={() => {
                                const parts = location.pathname.split('/companion/chat/');
                                const chatId = parts.length > 1 ? parts[1] : undefined;
                                navigate(chatId ? `/companion/workspace/${chatId}` : '/companion/workspace');
                            }}
                            title="Launch Workspace"
                            className="flex items-center gap-1.5 text-xs font-bold text-slate-505 hover:text-brand-600 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 py-1.5 px-3 rounded-md transition-all cursor-pointer select-none"
                        >
                            <Maximize2 size={13} />
                            <span>Workspace</span>
                        </button>
                    ) : (
                        <button
                            onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION)}
                            title="Open Companion"
                            className="h-8 w-8 rounded-md flex items-center justify-center text-slate-400 hover:text-brand-600 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 transition-all cursor-pointer"
                        >
                            <MessageSquare size={15} />
                        </button>
                    )}
                </header>

                {/* Page Content */}
                <main className={`flex-1 overflow-hidden ${location.pathname.startsWith('/companion') ? '' : 'p-6 md:p-8'}`}>
                    <Outlet />
                </main>
            </div>
        </div>

        {/* Conversation History Modal */}
        {historyModalOpen && (
            <ConversationHistoryModal
                histories={sessions.map(s => ({ id: s.id, title: s.title || `Trip Plan (${s.id.slice(0, 6)})` }))}
                onClose={() => setHistoryModalOpen(false)}
                onSelect={(id) => {
                    navigate(`/companion/chat/${id}`);
                }}
            />
        )}

        {commandPaletteOpen && (
            <CommandPalette
                commands={commands}
                onClose={() => setCommandPaletteOpen(false)}
                onAsk={handleAskCopilot}
            />
        )}
    </>
    );
}
