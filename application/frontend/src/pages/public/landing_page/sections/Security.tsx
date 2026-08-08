import { ShieldCheck, Lock, Cpu } from 'lucide-react'
import { LANDING_PAGE_SECTIONS } from '@/routes/routes'

const Security = () => {
    return (
        <section id={LANDING_PAGE_SECTIONS.SECURITY} className="relative w-full lg:min-h-screen flex flex-col justify-center py-24 bg-white text-slate-900">
            <div className="w-full max-w-screen-2xl mx-auto px-6">
                <div className="text-center mb-16">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-brand-500/30 bg-brand-50 text-[10px] font-mono tracking-widest uppercase text-brand-600 mb-6 font-semibold">
                        Kernel-Level Defense
                    </div>
                    <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-slate-900 mb-4">
                        Zero-Knowledge Architecture
                    </h2>
                    <p className="text-slate-600 max-w-2xl mx-auto text-lg">
                        Designed from the ground up for environments requiring complete stealth and privacy.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-7xl mx-auto">
                    <div className="p-8 bg-slate-50 border border-slate-200 rounded-md shadow-sm hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-md bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600 mb-6">
                            <ShieldCheck size={24} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">DirectX WDA Exclusion</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Bypasses screen recording APIs using native Windows Display Affinity flags. Undetectable by browser proctoring software.
                        </p>
                    </div>

                    <div className="p-8 bg-slate-50 border border-slate-200 rounded-md shadow-sm hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-md bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 mb-6">
                            <Lock size={24} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">Local Audio Loopback</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Captures system output directly via WASAPI memory buffer without creating virtual microphones or audio devices.
                        </p>
                    </div>

                    <div className="p-8 bg-slate-50 border border-slate-200 rounded-md shadow-sm hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-md bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 mb-6">
                            <Cpu size={24} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">Local Inference</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            On-device neural processing ensures sensitive screen data and voice transcripts never leave your machine memory.
                        </p>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default Security
