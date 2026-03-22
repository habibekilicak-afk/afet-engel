"use client";

import React, { useEffect, useState } from "react";
import { collection, onSnapshot, query, where, orderBy, doc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { db, auth } from "../../lib/firebase";
import { AfetzedeVerisi } from "../../types";
import { useRouter } from "next/navigation";

export default function SahaCalisaniPaneli() {
  const [cagrilar, setCagrilar] = useState<AfetzedeVerisi[]>([]);
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const router = useRouter();

  // Auth kontrolü
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = "/login";
      } else {
        setCurrentUser(user);
        setAuthChecking(false);
      }
    });
    return () => unsubscribeAuth();
  }, [router]);

  // Firestore Veri Çekme (Sadece Bekleyen veya Müdahale Edilenler)
  useEffect(() => {
    if (authChecking) return;

    const q = query(
      collection(db, "yardim_cagrilari"),
      where("durum", "in", ["Beklemede", "Müdahale Ediliyor"]),
      orderBy("aciliyetSkoru", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as AfetzedeVerisi[];

      setCagrilar(data);
      setLoading(false);
    }, (error) => {
      console.error("Firestore dinleme hatası:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [authChecking]);

  const handleMudahaleEt = async (cagri: AfetzedeVerisi) => {
    if(!cagri.id) return;
    try {
      const docRef = doc(db, "yardim_cagrilari", cagri.id);
      await updateDoc(docRef, { durum: "Müdahale Ediliyor" });
      
      // MOCK SMS API Çağrısı
      fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kullaniciAd: cagri.ad,
          kullaniciTel: cagri.telefon,
          yakinTel: cagri.yakinTelefon,
          durum: "Müdahale Ediliyor",
          acilNotlar: cagri.acilNotlar
        })
      }).catch(err => console.error(err));

    } catch (error) {
      console.error("Durum güncellenirken hata:", error);
      alert("Durum güncellenemedi.");
    }
  };

  const handleTamamlandi = async (id: string, cagri: AfetzedeVerisi) => {
    try {
      const docRef = doc(db, "yardim_cagrilari", id);
      await updateDoc(docRef, { durum: "Ulaşıldı" });
      
      fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kullaniciAd: cagri.ad,
          kullaniciTel: cagri.telefon,
          yakinTel: cagri.yakinTelefon,
          durum: "Ulaşıldı",
          acilNotlar: cagri.acilNotlar
        })
      }).catch(err => console.error(err));
    } catch (error) {
      alert("Hata");
    }
  };

  const handleSesliMesaj = async (cagri: AfetzedeVerisi) => {
    if (!cagri.id) return;
    const mesaj = prompt("Afetzedeye sesli olarak iletilecek mesajı yazın\n(Cihazında yüksek sesle okunacaktır):", "Sakin olun, ekibimiz yaklaşıyor. Lütfen bulunduğunuz yerde bekleyin.");
    if (!mesaj) return;

    try {
      const docRef = doc(db, "yardim_cagrilari", cagri.id);
      await updateDoc(docRef, { sesliMesaj: mesaj });
      alert("Sesli mesajınız afetzedenin cihazına iletildi!");
    } catch (error) {
      console.error("Sesli mesaj gönderilirken hata:", error);
      alert("Mesaj gönderilemedi.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/login");
    } catch (error) {
      console.error(error);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900/50 pb-20 transition-colors">
      <header className="bg-emerald-600 text-white shadow-md sticky top-0 z-40">
        <div className="px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            <div>
              <h1 className="font-bold text-lg tracking-tight leading-none">Saha Ekibi</h1>
              {currentUser?.email && (
                <span className="text-[11px] text-emerald-200 font-medium">{currentUser.email.split('@')[0]}</span>
              )}
            </div>
          </div>
          <button onClick={handleLogout} className="p-2 bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors" title="Güvenli Çıkış">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
          </button>
        </div>
        <div className="px-4 pb-3 flex justify-between items-center text-emerald-100 text-xs font-medium">
          <span>Bekleyen / Aktif Vakalar ({cagrilar.length})</span>
          {loading && <span className="animate-pulse">Güncelleniyor...</span>}
        </div>
      </header>

      <main className="p-4 space-y-4 max-w-xl mx-auto">
        {cagrilar.length === 0 && !loading && (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
            <p className="text-slate-500 font-bold">Harika! Müdahale bekleyen vaka yok.</p>
          </div>
        )}

        {cagrilar.map((cagri) => (
          <div key={cagri.id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border-l-4 border-slate-200 dark:border-slate-700 relative overflow-hidden" style={{ borderLeftColor: cagri.durum === "Müdahale Ediliyor" ? '#3b82f6' : (cagri.aciliyetSkoru >= 7 ? '#ef4444' : '#f59e0b') }}>
            
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-lg">{cagri.ad}</h3>
                <span className="text-xs font-semibold text-slate-500 block mt-0.5">{cagri.engelGrubu !== 'DIGER' ? cagri.engelGrubu : 'Özel Durum Belirtilmedi'}</span>
              </div>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${cagri.aciliyetSkoru >= 7 ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                {cagri.aciliyetSkoru}
              </div>
            </div>

            <div className="space-y-2 mb-4 text-sm text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-2 font-medium">
                <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                {cagri.telefon}
              </p>
              <p className="flex items-center gap-2">
                <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
                Tahmini Kat: {cagri.kat}
              </p>
              {cagri.acilNotlar && (
                <div className="mt-2 p-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-lg text-red-700 dark:text-red-400 font-medium text-xs">
                  <span className="font-bold mr-1">TELSİZ / NOT:</span>{cagri.acilNotlar}
                </div>
              )}
            </div>

            {cagri.konum && (
              <a 
                href={`https://maps.google.com/?q=${cagri.konum.enlem},${cagri.konum.boylam}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full mb-3 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-sm border border-slate-200 dark:border-slate-600 shadow-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                Haritada Aç ve Yol Tarifi Al
              </a>
            )}

            {cagri.durum === "Müdahale Ediliyor" ? (
              <div className="space-y-2">
                <button 
                  onClick={() => handleSesliMesaj(cagri)}
                  className="w-full py-2.5 bg-purple-600 text-white rounded-xl font-bold shadow-md hover:bg-purple-700 active:scale-95 transition-all text-sm flex justify-center items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072" /></svg>
                  Sesli Mesaj Gönder
                </button>
                <button 
                  onClick={() => handleTamamlandi(cagri.id as string, cagri)}
                  className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold shadow-md hover:bg-emerald-700 active:scale-95 transition-all text-sm flex justify-center items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                  Kurtarma Tamamlandı (Merkeze Bildir)
                </button>
              </div>
            ) : (
              <button 
                onClick={() => handleMudahaleEt(cagri)}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold shadow-md hover:bg-blue-700 active:scale-95 transition-all text-sm flex justify-center items-center gap-2"
              >
                Vakaya Yöneldim
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
              </button>
            )}

          </div>
        ))}
      </main>
    </div>
  );
}
