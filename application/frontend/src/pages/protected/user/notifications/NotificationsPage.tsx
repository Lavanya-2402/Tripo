// NotificationsPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { 
    Bell, 
    BarChart3, 
    User, 
    Sprout, 
    Send, 
    ChevronRight,
    CheckCircle2,
    Search,
    Loader2,
    Plane,
    Building,
    AlertTriangle,
    Check
} from 'lucide-react';
import { useNotificationStore } from '@/stores/notificationStore';
import { notificationsAPI } from '@/services/api/user/notificationsAPI';

interface NotificationItem {
    id: string;
    title: string;
    description: string;
    time: string;
    group: string;
    type: number;
    read: boolean;
}

export default function NotificationsPage() {
    const { fetchUnreadCount } = useNotificationStore();
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const loadNotifications = async () => {
        try {
            const list = (await notificationsAPI.listNotifications()) as any;
            const mapped = list.map((item: any) => {
                const createdDate = new Date(item.created_at);
                const now = new Date();
                
                // Grouping calculation
                const diffTime = Math.abs(now.getTime() - createdDate.getTime());
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                let group = 'Older';
                if (diffDays === 0) {
                    group = 'Today';
                } else if (diffDays === 1) {
                    group = 'Yesterday';
                } else {
                    group = createdDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
                }

                // Time ago label
                const diffMs = now.getTime() - createdDate.getTime();
                const diffMins = Math.round(diffMs / (1000 * 60));
                const diffHrs = Math.round(diffMs / (1000 * 60 * 60));
                let time = 'Just now';
                if (diffMins < 60) {
                    time = `${Math.max(1, diffMins)}m ago`;
                } else if (diffHrs < 24) {
                    time = `${diffHrs}h ago`;
                } else {
                    time = createdDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
                }

                return {
                    id: item.id,
                    title: item.title,
                    description: item.message,
                    time,
                    group,
                    type: item.type,
                    read: item.is_read
                };
            });
            setNotifications(mapped);
        } catch (e) {
            console.error('Failed to load notifications:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadNotifications();
    }, []);

    const unreadCount = useMemo(() => {
        return notifications.filter(n => !n.read).length;
    }, [notifications]);

    const filteredNotifications = useMemo(() => {
        return notifications.filter(n => 
            n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            n.description.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [notifications, searchQuery]);

    const groups = useMemo(() => {
        const set = new Set(filteredNotifications.map(n => n.group));
        // Sort groups so Today and Yesterday are always at top
        return Array.from(set).sort((a, b) => {
            if (a === 'Today') return -1;
            if (b === 'Today') return 1;
            if (a === 'Yesterday') return -1;
            if (b === 'Yesterday') return 1;
            return 0;
        });
    }, [filteredNotifications]);

    const handleMarkAllRead = async () => {
        try {
            const unreads = notifications.filter(n => !n.read);
            await Promise.all(unreads.map(n => notificationsAPI.markAsRead(n.id)));
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            useNotificationStore.setState({ unreadCount: 0 });
        } catch (e) {
            console.error('Failed to mark all as read:', e);
        }
    };

    const handleToggleRead = async (id: string) => {
        try {
            const found = notifications.find(n => n.id === id);
            if (!found || found.read) return; // already read

            await notificationsAPI.markAsRead(id);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
            await fetchUnreadCount();
        } catch (e) {
            console.error('Failed to mark notification as read:', e);
        }
    };

    const renderIcon = (type: number) => {
        switch (type) {
            case 1: // Flight Delay
                return (
                    <div className="h-10 w-10 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-500 shrink-0">
                        <Plane size={18} />
                    </div>
                );
            case 2: // Booking Hold Confirmed
                return (
                    <div className="h-10 w-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-500 shrink-0">
                        <Building size={18} />
                    </div>
                );
            case 3: // Re-plan Warning
                return (
                    <div className="h-10 w-10 rounded-full bg-amber-50 border border-amber-250 flex items-center justify-center text-amber-600 shrink-0">
                        <AlertTriangle size={18} />
                    </div>
                );
            default:
                return (
                    <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                        <Bell size={18} />
                    </div>
                );
        }
    };

    if (loading && notifications.length === 0) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 text-slate-650">
                <Loader2 size={24} className="text-brand-500 animate-spin" />
                <span className="text-xs font-semibold text-slate-400 mt-2">Loading alerts...</span>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col max-w-5xl mx-auto font-sans overflow-hidden">
            {/* Sticky Header Row */}
            <div className="sticky top-0 z-20 pt-0 pb-4 border-b border-slate-200/60 flex-shrink-0 pr-2">
                <div className="flex items-center gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search notifications by title or description..."
                            className="w-full pl-10 pr-4 h-10 text-sm rounded-md border border-slate-200 bg-white placeholder-slate-400 focus:outline-none focus:border-brand-500 transition-colors"
                        />
                    </div>
                    <button
                        onClick={handleMarkAllRead}
                        disabled={unreadCount === 0}
                        className={`text-xs font-bold px-4 rounded-md border transition-all duration-150 cursor-pointer select-none whitespace-nowrap leading-none h-10 flex items-center justify-center
                            ${unreadCount === 0 
                                ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed' 
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                            }`}
                    >
                        Mark all as Read
                    </button>
                </div>
            </div>

            {/* Scrollable List Area */}
            <div className="flex-1 overflow-y-auto py-6 space-y-8 custom-scrollbar pb-16 pr-2">
                {filteredNotifications.length > 0 ? (
                    <div className="space-y-8">
                        {groups.map((groupName) => {
                            const items = filteredNotifications.filter(n => n.group === groupName);
                            if (items.length === 0) return null;

                            return (
                                <div key={groupName} className="space-y-3.5 text-left">
                                    <h3 className="text-xs font-bold text-slate-400 tracking-wider uppercase">{groupName}</h3>
                                    <div className="space-y-2.5">
                                        {items.map((item) => (
                                            <div
                                                key={item.id}
                                                onClick={() => handleToggleRead(item.id)}
                                                className={`bg-white rounded-xl border p-4 transition-all duration-150 flex items-center justify-between gap-4 cursor-pointer hover:border-slate-350 hover:shadow-xs
                                                    ${item.read ? 'border-slate-200/70 opacity-75' : 'border-slate-200/90 ring-1 ring-brand-500/5'}`}
                                            >
                                                <div className="flex items-center gap-4 min-w-0">
                                                    {renderIcon(item.type)}
                                                    <div className="min-w-0 space-y-1">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <h4 className="text-sm font-bold text-slate-800 leading-none">{item.title}</h4>
                                                            <span className="text-[10px] text-slate-450 font-semibold">{item.time}</span>
                                                            {!item.read && (
                                                                <span className="h-1.5 w-1.5 rounded-full bg-brand-500 shrink-0" />
                                                            )}
                                                        </div>
                                                        <p className="text-xs font-medium text-slate-500 leading-relaxed truncate max-w-xl">
                                                            {item.description}
                                                        </p>
                                                    </div>
                                                </div>
                                                
                                                <div className="shrink-0 flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors">
                                                    <span>Dismiss</span>
                                                    <ChevronRight size={13} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl bg-white space-y-2">
                        <Bell size={24} className="text-slate-300 mx-auto" />
                        <p className="text-sm font-semibold text-slate-500">No active alerts found</p>
                        {searchQuery && (
                            <button 
                                onClick={() => setSearchQuery('')}
                                className="text-xs font-bold text-brand-600 hover:text-brand-700 cursor-pointer"
                            >
                                Clear search query
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
