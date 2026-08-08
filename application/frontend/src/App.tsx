import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import Router from './routes/Router';
import { useAuthStore } from './stores/authStore';
import { Loader2 } from 'lucide-react';

function getScreenSize(width: number): { name: string; range: string } {
  if (width < 640) return { name: '< sm', range: '< 640px' }
  if (width < 768) return { name: 'sm', range: '640px - 767px' }
  if (width < 1024) return { name: 'md', range: '768px - 1023px' }
  if (width < 1280) return { name: 'lg', range: '1024px - 1279px' }
  if (width < 1536) return { name: 'xl', range: '1280px - 1535px' }
  return { name: '2xl', range: '>= 1536px' }
}

function ScreenSizeLogger() {
  const [screenInfo, setScreenInfo] = useState(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1024
    return { width, ...getScreenSize(width) }
  })

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth
      const size = getScreenSize(width)
      setScreenInfo({ width, ...size })

      console.log(
        `%c[Device Size]%c Breakpoint: %c${size.name}%c (${width}px | ${size.range})`,
        'color: #059669; font-weight: bold;',
        'color: #64748b;',
        'color: #2563eb; font-weight: bold;',
        'color: #475569;'
      )
    }

    handleResize()

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <div
      title="Tailwind Breakpoint Indicator"
      className="fixed bottom-3 right-3 z-[9999] flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 text-white text-xs font-mono shadow-lg border border-slate-700 pointer-events-none opacity-80 transition-opacity"
    >
      <span className="h-2 w-2 rounded-md bg-emerald-400 animate-pulse"></span>
      <span className="font-bold text-emerald-400">{screenInfo.name}</span>
      <span className="text-slate-400">({screenInfo.width}px)</span>
    </div>
  )
}

function App() {
  const { restoreSession, isInitializing } = useAuthStore();

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  if (isInitializing) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 text-slate-500 font-sans">
        <Loader2 className="h-10 w-10 text-brand-600 animate-spin mb-4" />
        <p className="text-sm font-semibold animate-pulse text-slate-600">Reconnecting your session...</p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen w-full bg-slate-50 text-slate-700 font-sans selection:bg-brand-500 selection:text-white flex flex-col items-center">
        <ScreenSizeLogger />
        <Router />
      </div>
    </BrowserRouter>
  )
}

export default App