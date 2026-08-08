import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Hero from './sections/Hero'
import ProblemSection from './sections/ProblemSection'
import Features from './sections/Features'
import HowItWorks from './sections/HowItWorks'

const LandingPage = () => {
    const location = useLocation();

    useEffect(() => {
        if (location.hash) {
            const id = location.hash.replace('#', '');

            setTimeout(() => {
                const element = document.getElementById(id);
                if (element) {
                    const navbarHeight = 80;
                    const rect = element.getBoundingClientRect();
                    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
                    const elementTop = rect.top + scrollTop;
                    const offsetPosition = Math.max(0, elementTop - navbarHeight);

                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                }
            }, 200);
        }
    }, [location]);

    return (
        <main className="w-full flex flex-col items-center">
            <Hero />
            <ProblemSection />
            <Features />
            <HowItWorks />
        </main>
    )
}

export default LandingPage
