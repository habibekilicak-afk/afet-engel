import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";

const SafeZonesMap = dynamic(() => import("../../components/SafeZonesMap"), { 
  ssr: false, 
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-50 border border-slate-200 rounded-3xl animate-pulse">
      <p className="text-slate-500 font-bold">Harita Yükleniyor...</p>
    </div>
  )
});

export default function GuvenliAlanlarPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="p-2 -ml-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </Link>
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Güvenli Alanlar</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Size en yakın toplanma alanları ve hastaneler</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-[calc(100vh-5rem)]">
        <div className="bg-white dark:bg-slate-800 p-2 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-200 dark:border-slate-700 h-full w-full relative overflow-hidden flex flex-col">
          
          <div className="absolute top-6 left-6 z-[400] bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700 max-w-xs transition-colors hidden sm:block">
            <h3 className="font-bold text-slate-800 dark:text-white mb-3 text-sm">Harita Lejantı</h3>
            <div className="space-y-2 text-sm font-medium">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-500 shadow-sm"></div>
                <span className="text-slate-600 dark:text-slate-300">Hastane (Engelli Erişimi)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-500 shadow-sm"></div>
                <span className="text-slate-600 dark:text-slate-300">Acil Durum Toplanma Alanı</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-blue-500 shadow-sm"></div>
                <span className="text-slate-600 dark:text-slate-300">Merkez / Nöbetçi Eczane</span>
              </div>
            </div>
          </div>

          <div className="flex-1 w-full rounded-2xl overflow-hidden relative z-0">
            <SafeZonesMap />
            {/* Inner shadow */}
            <div className="absolute inset-0 shadow-[inset_0_0_20px_rgba(0,0,0,0.05)] dark:shadow-[inset_0_0_20px_rgba(0,0,0,0.2)] pointer-events-none z-[400]"></div>
          </div>
        </div>
      </main>
    </div>
  );
}
