"use client";
import KayitFormu from "../components/KayitFormu";

export default function Home() {
  return (
    <main className="min-h-screen relative flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 overflow-hidden py-12 px-4 selection:bg-blue-300 selection:text-blue-900 transition-colors duration-300">

      {/* Background Ornaments */}
      <div className="absolute top-0 -left-10 w-[500px] h-[500px] bg-blue-400/20 dark:bg-blue-600/10 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-[100px] opacity-70 animate-blob"></div>
      <div className="absolute top-0 -right-10 w-[500px] h-[500px] bg-indigo-400/20 dark:bg-indigo-600/10 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-32 left-1/2 transform -translate-x-1/2 w-[800px] h-[400px] bg-emerald-400/20 dark:bg-emerald-500/10 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-[120px] opacity-60 animate-blob animation-delay-4000"></div>

      {/* Main Content Container */}
      <div className="w-full max-w-5xl z-10 flex flex-col items-center">

        {/* Header Section */}
        <div className="text-center mb-12 w-full animate-fade-in-up">
          <div className="inline-flex items-center justify-center p-4 mb-6 bg-white dark:bg-slate-800 rounded-2xl shadow-xl ring-1 ring-slate-900/5 dark:ring-white/10">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tight drop-shadow-sm mb-6">
            EADS Platformu
          </h1>
          <p className="text-lg md:text-xl text-slate-600 dark:text-slate-300 font-medium max-w-2xl mx-auto leading-relaxed">
            Acil durumlarda dezavantajlı bireylerin hayata tutunması ve afet öncesi hazırlık süreci için tasarlanmış yeni nesil kriz yönetim asistanı.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#kayit-formu"
              className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-red-500/30 hover:-translate-y-1 hover:shadow-red-500/40 inline-flex items-center gap-2"
            >
              Acil Yardım İste
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </a>
            <a
              href="#kayit-formu"
              onClick={() => {
                // This will be handled in KayitFormu via a custom event or shared state if I can, 
                // but since they are on the same page, I'll update KayitFormu to listen or I'll just change the text.
                // Actually, let's make it more robust.
                window.dispatchEvent(new CustomEvent('set-form-mode', { detail: 'PRE_DISASTER' }));
              }}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-500/30 hover:-translate-y-1 hover:shadow-blue-500/40 inline-flex items-center gap-2"
            >
              Afet Öncesi Kayıt
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04M12 2.944V12m0 0l-3.5 3.5M12 12l3.5 3.5" /></svg>
            </a>
            <a
              href="/guvenli-alanlar"
              className="px-8 py-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-white font-bold rounded-2xl transition-all shadow-sm border border-slate-200 dark:border-slate-700 hover:-translate-y-1 inline-flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
              Güvenli Alanlar
            </a>
          </div>

          <div className="mt-8 flex items-center justify-center gap-4 text-sm font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5"><svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg> Hızlı Erişim</span>
            <span className="flex items-center gap-1.5"><svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg> Güvenli Altyapı</span>
            <span className="flex items-center gap-1.5"><svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg> 7/24 İzleme</span>
          </div>
        </div>

        {/* Form Section */}
        <div className="w-full px-4 sm:px-0">
          <KayitFormu />
        </div>
      </div>

      {/* Footer text */}
      <div className="absolute bottom-6 text-center text-slate-500 dark:text-slate-400 text-sm font-medium z-10 w-full flex flex-col items-center justify-center gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse ring-4 ring-emerald-500/20"></span>
          Sistem Aktif &bull; {new Date().getFullYear()} EADS Güvencesiyle
        </div>
        <a href="/login" className="mt-1 text-xs hover:text-blue-500 transition-colors opacity-60 hover:opacity-100">Yetkili Girişi</a>
      </div>
    </main>
  );
}
