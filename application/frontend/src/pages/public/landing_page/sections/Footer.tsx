import React from 'react';
import { Sparkles, Heart, ArrowUp, Globe, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/routes/routes';
import { Button } from '@/components/ui/Button';

export const Footer: React.FC = () => {
    const scrollToTop = () => {
        document.body.dataset.navScrolling = 'true';

        requestAnimationFrame(() => {
            const targetPosition = 0;

            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });

            let checkCount = 0;
            let lastPosition = window.scrollY;
            let stuckCount = 0;
            const maxChecks = 50;

            const checkProgress = () => {
                checkCount++;
                const currentPos = window.scrollY;
                const distance = Math.abs(currentPos - targetPosition);

                const isMoving = Math.abs(currentPos - lastPosition) > 2;
                if (!isMoving) {
                    stuckCount++;
                } else {
                    stuckCount = 0;
                }
                lastPosition = currentPos;

                if (distance <= 20 || checkCount >= maxChecks) {
                    if (distance > 5) {
                        window.scrollTo({
                            top: targetPosition,
                            behavior: 'auto'
                        });
                    }
                    window.history.replaceState(null, '', '/');
                    document.body.dataset.navScrolling = 'false';
                    return;
                }

                if (stuckCount >= 5 && distance > 50) {
                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                    stuckCount = 0;
                }

                setTimeout(checkProgress, 100);
            };

            setTimeout(checkProgress, 200);
        });
    };

    return (
        <footer className="w-full border-t border-slate-200 bg-white py-6 md:py-8 lg:py-12">
            <div className="w-full mx-auto">
                <div className="grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4 lg:gap-y-12">

                    {/* Brand Column */}
                    <div className="col-span-2 md:col-span-1">
                        <div className="flex items-center gap-3 md:gap-4 mb-3 md:mb-4">
                            <div className="flex h-7 w-7 md:h-8 md:w-8 items-center justify-center rounded-md bg-brand-600 text-white shadow-lg shadow-brand-600/20">
                                <Sparkles size={16} fill="currentColor" className="md:w-[18px] md:h-[18px]" />
                            </div>
                            <span className="text-lg md:text-xl font-bold text-slate-900">Tripo</span>
                        </div>
                        <p className="text-xs md:text-sm text-slate-500 leading-relaxed mb-4 max-w-sm">
                            Multi-agent AI travel planning platform designed to generate personalized, dynamic itineraries in seconds.
                        </p>
                        <div className="flex gap-4">
                            <a href="https://github.com" target="_blank" rel="noreferrer" className="text-slate-400 hover:text-brand-600 transition-colors" title="GitHub">
                                <Globe size={18} className="md:w-5 md:h-5" />
                            </a>
                            <a href="https://twitter.com" target="_blank" rel="noreferrer" className="text-slate-400 hover:text-brand-600 transition-colors" title="Twitter">
                                <Share2 size={18} className="md:w-5 md:h-5" />
                            </a>
                        </div>
                    </div>

                    {/* Links Columns */}
                    <div>
                        <h3 className="text-xs md:text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3 md:mb-4">Product</h3>
                        <ul className="space-y-2 md:space-y-3">
                            <li><a href="/#features" className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Features</a></li>
                            <li><a href="/#how-it-works" className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">How it Works</a></li>
                            <li><Link to={ROUTES.PUBLIC.WATCH_DEMO} className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Watch Demo</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-xs md:text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3 md:mb-4">Resources</h3>
                        <ul className="space-y-2 md:space-y-3">
                            <li><Link to={ROUTES.PUBLIC.DOCS} className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Docs</Link></li>
                            <li><a href="#" className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Community</a></li>
                            <li><a href="#" className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Blog</a></li>
                            <li><a href="#" className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Help Center</a></li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-xs md:text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3 md:mb-4">Legal</h3>
                        <ul className="space-y-2 md:space-y-3">
                            <li><a href="#" className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Privacy Policy</a></li>
                            <li><a href="#" className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Terms of Service</a></li>
                            <li><a href="#" className="text-xs md:text-sm text-slate-500 hover:text-slate-900 transition-colors">Cookie Policy</a></li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-slate-200 flex flex-col md:flex-row items-center justify-between mt-6 pt-6 gap-3 md:mt-8 md:pt-8 md:gap-4">
                    <p className="text-xs md:text-sm text-slate-500">&copy; {new Date().getFullYear()} Tripo. All rights reserved.</p>
                    <p className="text-xs md:text-sm text-slate-500 flex items-center gap-2 md:gap-4">
                        Made with <Heart size={12} className="text-red-500 fill-current md:w-[14px] md:h-[14px]" /> in India
                    </p>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={scrollToTop}
                        className="flex items-center gap-1.5 text-xs md:text-sm text-slate-500 hover:text-brand-600 transition-colors group cursor-pointer"
                        aria-label="Scroll to top"
                    >
                        <span className="hidden sm:inline">Back to top</span>
                        <ArrowUp size={16} className="group-hover:-translate-y-0.5 transition-transform" />
                    </Button>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
