import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowRight } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ROUTES } from '@/routes/routes';
import { Button } from '@/components/ui/Button';

interface NavLink {
    name: string;
    id: string;
}

const Navbar: React.FC = () => {
    const [isScrolled, setIsScrolled] = useState<boolean>(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
    const [activeSection, setActiveSection] = useState<string>('hero');
    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Track active section on scroll
    useEffect(() => {
        const observerOptions: IntersectionObserverInit = {
            root: null,
            rootMargin: '-20% 0px -60% 0px',
            threshold: 0
        };

        const observerCallback: IntersectionObserverCallback = (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    setActiveSection(entry.target.id);
                }
            });
        };

        const observer = new IntersectionObserver(observerCallback, observerOptions);

        const pageSections = ['hero', 'problem', 'features', 'how-it-works'];

        pageSections.forEach((sectionId) => {
            const element = document.getElementById(sectionId);
            if (element) {
                observer.observe(element);
            }
        });

        return () => observer.disconnect();
    }, [location.pathname]);

    // Lock body scroll when mobile menu is open
    useEffect(() => {
        if (isMobileMenuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isMobileMenuOpen]);

    const scrollToSection = (sectionId: string) => {
        setIsMobileMenuOpen(false);

        if (sectionId === 'hero') {
            const scrollToTop = () => {
                document.body.dataset.navScrolling = 'true';
                const targetPosition = 0;

                requestAnimationFrame(() => {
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

            if (location.pathname === '/') {
                scrollToTop();
            } else {
                navigate('/');
                setTimeout(() => {
                    scrollToTop();
                }, 100);
            }
            return;
        }

        const performScroll = (targetElement: HTMLElement | null) => {
            if (!targetElement) return;

            document.body.dataset.navScrolling = 'true';
            const navbarHeight = window.innerWidth >= 1280 ? 80 : 64;

            requestAnimationFrame(() => {
                const rect = targetElement.getBoundingClientRect();
                const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
                const elementTop = rect.top + scrollTop;
                const offsetPosition = Math.max(0, elementTop - navbarHeight);

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });

                let checkCount = 0;
                let lastPosition = window.scrollY;
                let stuckCount = 0;
                const maxChecks = 50;

                const checkProgress = () => {
                    checkCount++;
                    const currentPos = window.scrollY;
                    const distance = Math.abs(currentPos - offsetPosition);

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
                                top: offsetPosition,
                                behavior: 'auto'
                            });
                        }
                        window.history.replaceState(null, '', `#${sectionId}`);
                        document.body.dataset.navScrolling = 'false';
                        return;
                    }

                    if (stuckCount >= 5 && distance > 50) {
                        window.scrollTo({
                            top: offsetPosition,
                            behavior: 'smooth'
                        });
                        stuckCount = 0;
                    }

                    setTimeout(checkProgress, 100);
                };

                setTimeout(checkProgress, 200);
            });
        };

        if (location.pathname === '/') {
            const element = document.getElementById(sectionId);
            performScroll(element);
        } else {
            navigate(`/#${sectionId}`);
            setTimeout(() => {
                const element = document.getElementById(sectionId);
                performScroll(element);
            }, 100);
        }
    };

    const navLinks: NavLink[] = [
        { name: 'Home', id: 'hero' },
        { name: 'Problem', id: 'problem' },
        { name: 'Features', id: 'features' },
        { name: 'How It Works', id: 'how-it-works' },
    ];

    const isLinkActive = (link: NavLink): boolean => {
        return activeSection === link.id;
    };

    const handleNavClick = (link: NavLink) => {
        scrollToSection(link.id);
    };

    return (
        <nav className={`sticky top-0 z-50 w-full transition-all duration-500 ${(location.pathname === ROUTES.PUBLIC.WATCH_DEMO || location.pathname === '/payment') && 'border-b border-slate-100 shadow-sm'} ${isScrolled
            ? 'border-b border-slate-200/60 bg-white/80 backdrop-blur-xl shadow-sm'
            : 'bg-transparent'}`}>
            <div className="w-full flex h-16 xl:h-20 flex-row justify-between items-center relative z-50">
                {/* Logo Section */}
                <Link to="/" className="flex items-center gap-2.5 group" onClick={(e) => {
                    if (location.pathname === '/') {
                        e.preventDefault();
                        scrollToSection('hero');
                    }
                }}>
                    <span className="text-xl font-bold tracking-tight text-slate-900">
                        Tripo
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden lg:flex items-center gap-1 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                    <AnimatePresence mode="popLayout" initial={false}>
                        {navLinks.map((link, index) => {
                            const active = isLinkActive(link);
                            const transitionDelay = index * 0.05;

                            return (
                                <motion.button
                                    layout="position"
                                    layoutId={`nav-item-${link.name}`}
                                    key={link.name}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{
                                        opacity: 1,
                                        scale: 1,
                                        transition: {
                                            delay: transitionDelay,
                                            type: "spring",
                                            stiffness: 400,
                                            damping: 25
                                        }
                                    }}
                                    exit={{
                                        opacity: 0,
                                        scale: 0.8,
                                        transition: { duration: 0.15 }
                                    }}
                                    transition={{
                                        type: "spring",
                                        stiffness: 400,
                                        damping: 30
                                    }}
                                    onClick={() => handleNavClick(link)}
                                    className={`relative px-4 py-2 text-sm font-semibold rounded-md transition-colors duration-200 group cursor-pointer ${active ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600'
                                        }`}
                                >
                                    <span className="relative z-10">
                                        {link.name}
                                        {active && (
                                            <motion.div
                                                layoutId="nav-active-bg"
                                                className="absolute -bottom-1 left-0 right-0 h-0.5 bg-brand-500 rounded-md"
                                                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                            />
                                        )}
                                    </span>
                                </motion.button>
                            );
                        })}
                    </AnimatePresence>
                </div>

                {/* Desktop Auth Buttons */}
                <div className="hidden lg:flex items-center gap-4 ml-auto">
                    <Button
                        as={Link}
                        to={ROUTES.PUBLIC.AUTH.LOGIN}
                        variant='outline'
                        size='sm'
                    >
                        Sign In
                    </Button>
                    <Button
                        as={Link}
                        to={ROUTES.PUBLIC.AUTH.SIGNUP}
                        size='sm'
                    >
                        Get Started
                    </Button>
                </div>

                {/* Mobile/Tablet Menu Controls */}
                <div className="flex lg:hidden items-center ">
                    <Button
                        variant="ghost"
                        size="icon"
                        className={`rounded-md transition-colors ${isMobileMenuOpen ? 'bg-slate-100 text-brand-600' : 'text-slate-600'}`}
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    >
                        {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                    </Button>
                </div>
            </div>

            {/* Mobile/Tablet Menu */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <>
                        <motion.div
                            key="backdrop"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="lg:hidden fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-sm"
                        />
                        <motion.div
                            key="menu"
                            initial={{ opacity: 0, height: 0, y: -20 }}
                            animate={{ opacity: 1, height: 'auto', y: 0 }}
                            exit={{ opacity: 0, height: 0, y: -20 }}
                            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                            className="lg:hidden absolute top-full left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-200 overflow-hidden shadow-2xl"
                        >
                            <div className="container mx-auto px-4 py-6 flex flex-col h-screen max-h-[calc(100vh-80px)] overflow-y-auto pb-20">
                                <div className="flex flex-col gap-2">
                                    {navLinks.map((link, index) => {
                                        const active = isLinkActive(link);
                                        return (
                                            <motion.button
                                                key={link.name}
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: index * 0.05 }}
                                                onClick={() => handleNavClick(link)}
                                                className={`flex items-center justify-between px-4 py-3.5 rounded text-left transition-all duration-200 group cursor-pointer ${active
                                                    ? 'bg-brand-500 text-white font-bold'
                                                    : 'hover:bg-slate-50 text-slate-600 font-medium'
                                                    }`}
                                            >
                                                <span className="text-[15px]">{link.name}</span>
                                                {active ? (
                                                    <ArrowRight className="h-4 w-4 text-white" />
                                                ) : (
                                                    <ArrowRight className="h-4 w-4 text-slate-300 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-200" />
                                                )}
                                            </motion.button>
                                        );
                                    })}
                                </div>

                                <div className="mt-8 flex flex-col gap-3">
                                    <Link to={ROUTES.PUBLIC.AUTH.LOGIN} onClick={() => setIsMobileMenuOpen(false)}>
                                        <Button
                                            className="w-full h-12 rounded-md bg-brand-700 hover:bg-brand-600 focus:bg-brand-500 text-white font-semibold text-[15px] shadow-lg shadow-slate-900/10"
                                        >
                                            Sign In
                                        </Button>
                                    </Link>
                                    <Link to={ROUTES.PUBLIC.AUTH.SIGNUP} onClick={() => setIsMobileMenuOpen(false)}>
                                        <Button
                                            variant="outline"
                                            className="w-full h-12 rounded-md border-slate-200 text-slate-700 font-semibold text-[15px] hover:bg-slate-50"
                                        >
                                            Create Free Account
                                        </Button>
                                    </Link>
                                </div>

                                <p className="text-center text-[10px] sm:text-xs text-slate-400 font-medium mt-6 leading-relaxed px-8">
                                    Join 5,000+ travelers planning smarter trips today.
                                </p>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </nav>
    );
};

export default Navbar;
