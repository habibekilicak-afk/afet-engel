"use client";

import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { useRouter } from "next/navigation";

type LoginRole = "admin" | "saha";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<LoginRole>("admin");
  const router = useRouter();

  const isAdmin = role === "admin";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push(isAdmin ? "/admin" : "/saha");
    } catch (err: any) {
      console.error("Giriş hatası:", err);
      setError("Yetkisiz erişim veya hatalı şifre.");
    } finally {
      setLoading(false);
    }
  };

  const accentColor = isAdmin ? "blue" : "orange";

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-slate-50 dark:bg-slate-900 px-4 transition-colors duration-300 overflow-hidden">
      {/* Background Ambience */}
      <div className={`absolute top-1/4 -left-20 w-72 h-72 ${isAdmin ? 'bg-blue-500/20' : 'bg-orange-500/20'} rounded-full mix-blend-multiply filter blur-[80px] opacity-70 animate-blob transition-colors duration-700`}></div>
      <div className={`absolute top-1/3 -right-20 w-72 h-72 ${isAdmin ? 'bg-indigo-500/20' : 'bg-amber-500/20'} rounded-full mix-blend-multiply filter blur-[80px] opacity-70 animate-blob animation-delay-2000 transition-colors duration-700`}></div>
      <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2 w-96 h-96 bg-purple-500/20 rounded-full mix-blend-multiply filter blur-[80px] opacity-70 animate-blob animation-delay-4000"></div>

      <div className="max-w-md w-full relative z-10 perspective-1000">
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl p-8 sm:p-10 rounded-3xl shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10">
          
          <div className="text-center mb-8">
            <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-6 shadow-lg transition-all duration-500 ${isAdmin ? 'bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-blue-500/30' : 'bg-gradient-to-tr from-orange-500 to-amber-500 shadow-orange-500/30'}`}>
              {isAdmin ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isAdmin ? "Yönetici Girişi" : "Saha Ekibi Girişi"}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">
              {isAdmin ? "Kontrol merkezine erişmek için kimliğinizi doğrulayın." : "Saha müdahale paneline erişmek için giriş yapın."}
            </p>
          </div>

          {/* Rol Seçimi Toggle */}
          <div className="mb-6 bg-slate-100 dark:bg-slate-900/50 p-1.5 rounded-2xl flex gap-1.5 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setRole("admin")}
              className={`flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 ${
                isAdmin 
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-md ring-1 ring-slate-200 dark:ring-slate-600' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
              Yönetici
            </button>
            <button
              type="button"
              onClick={() => setRole("saha")}
              className={`flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 ${
                !isAdmin 
                  ? 'bg-white dark:bg-slate-700 text-orange-600 dark:text-orange-400 shadow-md ring-1 ring-slate-200 dark:ring-slate-600' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Saha Ekibi
            </button>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 text-sm font-medium rounded-xl flex items-start gap-3 animate-fade-in-up">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">E-posta Adresi</label>
              <input
                type="email"
                required
                placeholder={isAdmin ? "koordinator@eads.gov.tr" : "gonullu@eads.gov.tr"}
                className={`w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 ${isAdmin ? 'focus:ring-blue-500 focus:border-blue-500' : 'focus:ring-orange-500 focus:border-orange-500'} outline-none text-slate-900 dark:text-white placeholder-slate-400 transition-all font-medium`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Şifre</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                className={`w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 ${isAdmin ? 'focus:ring-blue-500 focus:border-blue-500' : 'focus:ring-orange-500 focus:border-orange-500'} outline-none text-slate-900 dark:text-white placeholder-slate-400 transition-all font-medium`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 mt-2 rounded-xl text-white font-bold transition-all shadow-lg flex items-center justify-center gap-2 outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-900 ${
                loading 
                  ? `${isAdmin ? 'bg-blue-400' : 'bg-orange-400'} cursor-not-allowed opacity-80` 
                  : `${isAdmin ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500 hover:shadow-blue-600/30' : 'bg-orange-600 hover:bg-orange-700 focus:ring-orange-500 hover:shadow-orange-600/30'} hover:-translate-y-0.5`
              }`}
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Kimlik Doğrulanıyor...
                </>
              ) : (
                <>
                  {isAdmin ? "Kontrol Merkezine Giriş" : "Saha Paneline Giriş"}
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </>
              )}
            </button>
          </form>
          
          <div className="mt-8 text-center border-t border-slate-100 dark:border-slate-700 pt-6">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              EADS Platformu yalnızca yetkili personel içindir.<br/>Tüm giriş denemeleri kayıt altına alınmaktadır.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
