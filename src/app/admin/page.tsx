"use client";

import React, { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy, doc, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { db, auth } from "../../lib/firebase";
import { AfetzedeVerisi } from "../../types";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import "leaflet/dist/leaflet.css";
import { testCagrilari } from "../../lib/test-data";
import AdminCharts from "../../components/AdminCharts";

const AdminMap = dynamic(() => import("../../components/MapComponent"), { 
  ssr: false, 
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50/50 rounded-3xl animate-pulse">
      <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-4">
        <span className="text-3xl">📍</span>
      </div>
      <span className="text-slate-500 dark:text-slate-400 font-semibold">Acil Durum Haritası Hazırlanıyor...</span>
    </div>
  )
});

export default function AdminDashboard() {
  const [cagrilar, setCagrilar] = useState<AfetzedeVerisi[]>([]);
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [durumFiltre, setDurumFiltre] = useState<string>("Tümü");
  const [aciliyetFiltre, setAciliyetFiltre] = useState<string>("Tümü");
  const [mobilityFiltre, setMobilityFiltre] = useState<string>("Tümü");
  const [electricityFiltre, setElectricityFiltre] = useState<string>("Tümü");
  const [selectedResident, setSelectedResident] = useState<AfetzedeVerisi | null>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = "/login";
      } else {
        setCurrentUser(user);
        setAuthChecking(false);
      }
    }, (error) => {
      console.error("Auth kontrol hatası:", error);
    });

    return () => unsubscribeAuth();
  }, [router]);

  useEffect(() => {
    if (authChecking) return;

    const q = query(
      collection(db, "yardim_cagrilari"),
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

  const handleDurumDegistir = async (id: string, yeniDurum: string) => {
    try {
      const docRef = doc(db, "yardim_cagrilari", id);
      await updateDoc(docRef, { durum: yeniDurum });
      
      const cagri = cagrilar.find(c => c.id === id);
      if (cagri && (yeniDurum === "Ulaşıldı" || yeniDurum === "Müdahale Ediliyor")) {
        fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kullaniciAd: cagri.ad,
            kullaniciTel: cagri.telefon,
            yakinTel: cagri.yakinTelefon,
            durum: yeniDurum,
            acilNotlar: cagri.acilNotlar
          })
        }).catch(err => console.error("Bildirim hatası:", err));
      }
    } catch (error) {
      console.error("Durum güncellenirken hata:", error);
      alert("Durum güncellenemedi.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/login");
    } catch (error) {
      console.error("Çıkış hatası:", error);
    }
  };

  const exportToCSV = () => {
    const headers = ["Ad Soyad", "Telefon", "Konum", "Kat", "Durum", "Aciliyet Skoru", "Mobilite", "Enerji Bağımlılığı", "Refakatçi", "Kayıt Tarihi"];
    const rows = filtrelenmisListe.map(c => [
      c.ad,
      c.telefon,
      c.konum ? `${c.konum.enlem}, ${c.konum.boylam}` : "Yok",
      c.kat,
      c.durum || "Beklemede",
      c.aciliyetSkoru,
      c.mobilityStatus,
      c.electricityRequired ? "Evet" : "Hayır",
      c.caregiverInfo?.ad || "Yok",
      c.olusturulmaTarihi?.toDate ? c.olusturulmaTarihi.toDate().toLocaleString() : "Yok"
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `EADS_Rapor_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const [testYukleniyor, setTestYukleniyor] = useState(false);

  const handleTestVerisiYukle = async () => {
    if (!confirm(`${testCagrilari.length} adet örnek afetzede çağrısı Firebase'e yüklenecek. Devam edilsin mi?`)) return;
    setTestYukleniyor(true);
    try {
      for (const veri of testCagrilari) {
        await addDoc(collection(db, "yardim_cagrilari"), {
          ...veri,
          olusturulmaTarihi: serverTimestamp(),
        });
      }
      alert(`✅ ${testCagrilari.length} adet test verisi başarıyla yüklendi!`);
    } catch (error) {
      console.error("Test verisi yüklenirken hata:", error);
      alert("Hata oluştu!");
    } finally {
      setTestYukleniyor(false);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
          <p className="text-slate-500 font-medium">Sistem Yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Filtreleme
  const filtrelenmisListe = cagrilar.filter(c => {
    const durumOk = durumFiltre === "Tümü" || (c.durum || "Beklemede") === durumFiltre;
    let aciliyetOk = true;
    if (aciliyetFiltre === "Kritik") aciliyetOk = c.aciliyetSkoru >= 7;
    else if (aciliyetFiltre === "Orta") aciliyetOk = c.aciliyetSkoru >= 4 && c.aciliyetSkoru < 7;
    else if (aciliyetFiltre === "Düşük") aciliyetOk = c.aciliyetSkoru < 4;
    
    const mobilityOk = mobilityFiltre === "Tümü" || c.mobilityStatus === mobilityFiltre;
    const electricityOk = electricityFiltre === "Tümü" || (electricityFiltre === "Evet" ? c.electricityRequired : !c.electricityRequired);
    
    return durumOk && aciliyetOk && mobilityOk && electricityOk;
  });

  // İstatistikleri hesapla
  const toplamCagri = cagrilar.length;
  const kritikVakalar = cagrilar.filter(c => !c.isPreDisaster && c.aciliyetSkoru >= 7).length;
  const ulasilanlar = cagrilar.filter(c => c.durum === 'Ulaşıldı').length;
  const vprSayisi = cagrilar.filter(c => c.isPreDisaster || c.durum === 'Ön Kayıtlı').length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900/50 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300">
      
      {/* Profesyonel Premium Header */}
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/60 dark:border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white hidden sm:block">
                EADS Kontrol Merkezi
              </h1>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:hidden">
                EADS
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">Yetkili Erişimi - Gizli Veri</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:gap-6">
            <div className="hidden md:flex items-center gap-3 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Bağlantı Aktif
              </span>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block"></div>
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200 leading-none">{currentUser?.email?.split('@')[0]}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Koordinatör</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md">
                  {currentUser?.email ? currentUser.email[0].toUpperCase() : 'A'}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="p-2.5 sm:px-4 sm:py-2.5 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700 flex items-center gap-2 shadow-sm"
                title="Güvenli Çıkış"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                <span className="hidden sm:block">Çıkış</span>
              </button>
              <button
                onClick={handleTestVerisiYukle}
                disabled={testYukleniyor}
                className="p-2.5 sm:px-4 sm:py-2.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 font-semibold text-sm rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-all border border-amber-200 dark:border-amber-500/30 flex items-center gap-2 shadow-sm"
                title="Demo için örnek veri yükle"
              >
                {testYukleniyor ? (
                  <svg className="animate-spin w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                )}
                <span className="hidden sm:block">{testYukleniyor ? 'Yükleniyor...' : 'Test Verisi'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* İstatistik Kartları */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Kart 1: Toplam Çağrı */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-700 p-6 flex items-center justify-between hover:-translate-y-1 transition-transform duration-300 overflow-hidden relative group">
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-blue-50 dark:bg-blue-500/10 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Toplam Operasyon</h3>
              <div className="text-4xl font-black text-slate-800 dark:text-white tracking-tight">{toplamCagri}</div>
            </div>
            <div className="relative z-10 w-14 h-14 bg-blue-100 dark:bg-blue-900/40 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
            </div>
          </div>

          {/* Kart 2: Kritik Vakalar */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-700 p-6 flex items-center justify-between hover:-translate-y-1 transition-transform duration-300 overflow-hidden relative group">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-500 to-rose-400"></div>
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-red-50 dark:bg-red-500/10 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Acil Vakalar</h3>
              <div className="text-4xl font-black text-slate-800 dark:text-white tracking-tight">{kritikVakalar}</div>
            </div>
            <div className="relative z-10 w-14 h-14 bg-red-100 dark:bg-red-900/40 rounded-2xl flex items-center justify-center text-red-600 dark:text-red-400 shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
          </div>

          {/* Kart 3: Ulaşılanlar */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-700 p-6 flex items-center justify-between hover:-translate-y-1 transition-transform duration-300 overflow-hidden relative group">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400"></div>
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-emerald-50 dark:bg-emerald-500/10 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Kurtarılanlar</h3>
              <div className="text-4xl font-black text-slate-800 dark:text-white tracking-tight">{ulasilanlar}</div>
            </div>
            <div className="relative z-10 w-14 h-14 bg-emerald-100 dark:bg-emerald-900/40 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
          </div>

          {/* Kart 4: VPR Kayıtları */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-700 p-6 flex items-center justify-between hover:-translate-y-1 transition-transform duration-300 overflow-hidden relative group">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-400"></div>
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-blue-50 dark:bg-blue-500/10 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Hassas Nüfus (VPR)</h3>
              <div className="text-4xl font-black text-slate-800 dark:text-white tracking-tight">{vprSayisi}</div>
            </div>
            <div className="relative z-10 w-14 h-14 bg-blue-100 dark:bg-blue-900/40 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04M12 2.944V12m0 0l-3.5 3.5M12 12l3.5 3.5" /></svg>
            </div>
          </div>
        </div>

        {/* Grafikler */}
        <AdminCharts cagrilar={filtrelenmisListe} />

        {/* Filtreleme Toolbar */}
        <div className="mb-6 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-700 p-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Gelişmiş Filtreler:</span>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <select value={durumFiltre} onChange={(e) => setDurumFiltre(e.target.value)} className="text-sm font-bold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 dark:text-slate-300 cursor-pointer">
              <option value="Tümü">Durum: Hepsi</option>
              <option value="Ön Kayıtlı">🛡️ Ön Kayıtlı</option>
              <option value="Beklemede">⏳ Beklemede</option>
              <option value="Müdahale Ediliyor">🧑‍🚒 Müdahale Ediliyor</option>
              <option value="Ulaşıldı">✅ Ulaşıldı</option>
            </select>
            <select value={aciliyetFiltre} onChange={(e) => setAciliyetFiltre(e.target.value)} className="text-sm font-bold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 dark:text-slate-300 cursor-pointer">
              <option value="Tümü">Aciliyet: Tümü</option>
              <option value="Kritik">🔴 Kritik (≥7)</option>
              <option value="Orta">🟠 Orta (4-6)</option>
              <option value="Düşük">🟢 Düşük (&lt;4)</option>
            </select>
            <select value={mobilityFiltre} onChange={(e) => setMobilityFiltre(e.target.value)} className="text-sm font-bold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 dark:text-slate-300 cursor-pointer">
              <option value="Tümü">Mobilite: Tümü</option>
              <option value="WALKING">Yürüyebiliyor</option>
              <option value="WHEELCHAIR">T. Sandalye</option>
              <option value="BEDBOUND">Yatağa Bağımlı</option>
            </select>
            <select value={electricityFiltre} onChange={(e) => setElectricityFiltre(e.target.value)} className="text-sm font-bold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 dark:text-slate-300 cursor-pointer">
              <option value="Tümü">Elektrik: Hepsi</option>
              <option value="Evet">⚡ Elektrik Gerekli</option>
              <option value="Hayır">Gerekli Değil</option>
            </select>
          </div>
          {(durumFiltre !== "Tümü" || aciliyetFiltre !== "Tümü" || mobilityFiltre !== "Tümü" || electricityFiltre !== "Tümü") && (
            <button onClick={() => { setDurumFiltre("Tümü"); setAciliyetFiltre("Tümü"); setMobilityFiltre("Tümü"); setElectricityFiltre("Tümü"); }} className="ml-auto text-xs font-bold text-red-500 hover:text-red-700 transition-colors flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              Temizle ({filtrelenmisListe.length} sonuç)
            </button>
          )}
        </div>

        {/* Harita Alanı */}
        <div className="mb-8 w-full h-[450px] bg-white dark:bg-slate-800 p-2 rounded-3xl shadow-sm border border-slate-200/60 dark:border-slate-700 overflow-hidden relative z-0">
          <div className="w-full h-full rounded-2xl overflow-hidden relative">
            <AdminMap cagrilar={filtrelenmisListe} />
            {/* Inner shadow overlay for map */}
            <div className="absolute inset-0 shadow-[inset_0_0_20px_rgba(0,0,0,0.05)] pointer-events-none z-[400]"></div>
          </div>
        </div>

        {/* Tablo Alanı */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200/60 dark:border-slate-700 overflow-hidden">
          <div className="p-6 border-b border-slate-100 dark:border-slate-700/50 flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
                Kayıt & Operasyon Listesi
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Aciliyet skoruna göre sıralanmıştır</p>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={exportToCSV}
                className="px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 font-bold text-xs rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-all border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                Excel/CSV İndir
              </button>
              {loading && <span className="text-sm flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-full">
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Sync
              </span>}
            </div>
          </div>

          {filtrelenmisListe.length === 0 && !loading ? (
            <div className="text-center py-24 text-slate-500 dark:text-slate-400 flex flex-col items-center">
              <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6 shadow-inner border border-slate-100 dark:border-slate-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white">Şu anlık aktif çağrı yok.</h3>
              <p className="text-sm mt-2 font-medium">Tüm afetzede vakaları başarıyla koordine edildi.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-200/60 dark:border-slate-700">
                    <th className="p-5 font-bold text-xs tracking-wider text-slate-500 uppercase">Kimlik & Lokasyon</th>
                    <th className="p-5 font-bold text-xs tracking-wider text-slate-500 uppercase">VPR İhtiyaçları</th>
                    <th className="p-5 font-bold text-xs tracking-wider text-slate-500 uppercase">İletişim</th>
                    <th className="p-5 font-bold text-xs tracking-wider text-slate-500 uppercase text-center">Skor</th>
                    <th className="p-5 font-bold text-xs tracking-wider text-slate-500 uppercase">Durum</th>
                    <th className="p-5 font-bold text-xs tracking-wider text-slate-500 uppercase text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                  {filtrelenmisListe.map((cagri) => (
                    <tr
                      key={cagri.id}
                      className="bg-white dark:bg-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors duration-200"
                    >
                      <td className="p-5 align-middle">
                        <div className="font-bold text-slate-900 dark:text-white text-base">{cagri.ad}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                          Kat: {cagri.kat}
                          {cagri.isPreDisaster && (
                            <span className="ml-2 px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded text-[10px] uppercase font-black tracking-tighter">ÖN KAYIT</span>
                          )}
                        </div>
                      </td>
                      <td className="p-5 align-middle">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${cagri.mobilityStatus === 'BEDBOUND' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                              {cagri.mobilityStatus === 'BEDBOUND' ? 'YATAĞA BAĞIMLI' : cagri.mobilityStatus === 'WHEELCHAIR' ? 'TEKERLEKLİ SANDALYE' : 'YÜRÜYEBİLİYOR'}
                            </span>
                            {cagri.electricityRequired && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded animate-pulse">⚡ ELEKTRİK ŞART</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                            🚑 Tahliye: {cagri.transportationNeeds === 'AMBULANCE' ? 'Ambulans' : cagri.transportationNeeds === 'LIFT_VAN' ? 'Engelli Aracı' : 'Otobüs'}
                          </div>
                        </div>
                      </td>
                      <td className="p-5 align-middle">
                        <span className="inline-flex items-center font-semibold text-slate-700 dark:text-slate-300 text-sm">
                          {cagri.telefon}
                        </span>
                        {cagri.hasConsent && <div className="text-[9px] text-emerald-500 font-bold uppercase mt-1">✓ KVKK ONAYLI</div>}
                      </td>
                      <td className="p-5 align-middle text-center">
                        <div className={`mx-auto inline-flex items-center justify-center w-10 h-10 rounded-full font-black text-lg ${cagri.aciliyetSkoru >= 7
                            ? 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400'
                            : cagri.aciliyetSkoru >= 4
                              ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}>
                          {cagri.aciliyetSkoru}
                        </div>
                      </td>
                      <td className="p-5 align-middle">
                         <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold ${cagri.durum === 'Ulaşıldı'
                            ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                            : (cagri.durum === 'Ön Kayıtlı' || cagri.isPreDisaster)
                              ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30'
                              : 'bg-slate-50 dark:bg-slate-500/20 text-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-500/30'
                          }`}>
                          <span className={`w-2 h-2 rounded-full mr-2 ${cagri.durum === 'Ulaşıldı' ? 'bg-emerald-500' : (cagri.durum === 'Ön Kayıtlı' || cagri.isPreDisaster) ? 'bg-blue-500' : 'bg-slate-400 animate-pulse'}`}></span>
                          {cagri.durum || (cagri.isPreDisaster ? 'Ön Kayıtlı' : 'Beklemede')}
                        </span>
                      </td>
                      <td className="p-5 align-middle text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => setSelectedResident(cagri)}
                            className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                            title="Detaylı Profil"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                          </button>
                          <div className="relative inline-block w-[140px]">
                            <select
                              value={cagri.durum || 'Beklemede'}
                              onChange={(e) => handleDurumDegistir(cagri.id as string, e.target.value)}
                              className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold rounded-xl focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 focus:border-blue-500 dark:focus:border-blue-500 block w-full px-3 py-2 outline-none cursor-pointer hover:border-slate-300 transition-all appearance-none"
                            >
                              <option value="Beklemede">⏳ Beklemede</option>
                              <option value="Müdahale Ediliyor">🧑‍🚒 Müdahale Ediliyor</option>
                              <option value="Ulaşıldı">✅ Ulaşıldı</option>
                              <option value="Ön Kayıtlı">🛡️ Ön Kayıtlı</option>
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-slate-500">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Resident Profile Modal */}
      {selectedResident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-800 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl ${selectedResident.aciliyetSkoru >= 7 ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                  {selectedResident.aciliyetSkoru}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">{selectedResident.ad}</h3>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{selectedResident.isPreDisaster ? '🛡️ Ön Kayıtlı Sakin' : '🚨 Acil Durum Vakası'}</p>
                </div>
              </div>
              <button onClick={() => setSelectedResident(null)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8 max-h-[70vh] overflow-y-auto">
               <div className="space-y-6">
                  <section>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 pb-1">İletişim & Konum</h4>
                    <div className="space-y-2">
                       <p className="text-sm font-semibold flex justify-between"><span>Telefon:</span> <span className="text-blue-600">{selectedResident.telefon}</span></p>
                       <p className="text-sm font-semibold flex justify-between"><span>Y. Telefon:</span> <span className="text-slate-600">{selectedResident.yakinTelefon || '-'}</span></p>
                       <p className="text-sm font-semibold flex justify-between"><span>Kat:</span> <span className="text-slate-900 dark:text-white">{selectedResident.kat}</span></p>
                    </div>
                  </section>
                  <section>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 pb-1">Özel Gereksinimler</h4>
                    <div className="space-y-3">
                       <div className="flex flex-wrap gap-2">
                          <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded text-[11px] font-bold">{selectedResident.engelGrubu}</span>
                          {selectedResident.electricityRequired && <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded text-[11px] font-bold">⚡ ENERJİ BAĞIMLI</span>}
                          {selectedResident.hasServiceAnimal && <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-[11px] font-bold">🐕 HİZMET HAYVANI</span>}
                       </div>
                       <p className="text-[11px] text-slate-600 leading-relaxed italic border-l-2 border-blue-200 pl-3">
                         {selectedResident.medicalEquipmentDetails || "Tıbbi ekipman detayı girilmemiş."}
                       </p>
                    </div>
                  </section>
               </div>

               <div className="space-y-6">
                  <section>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 pb-1">Bakıcı / Refakatçi</h4>
                    {selectedResident.caregiverInfo?.ad ? (
                      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800">
                        <p className="text-sm font-bold text-blue-900 dark:text-blue-200">{selectedResident.caregiverInfo.ad}</p>
                        <p className="text-xs text-blue-700 dark:text-blue-400 mt-1 font-mono">{selectedResident.caregiverInfo.telefon}</p>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 font-medium">Kayıtlı bakıcı bilgisi yok.</p>
                    )}
                  </section>
                  <section>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 pb-1">Notlar</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900 p-3 rounded-2xl">
                      {selectedResident.acilNotlar || "Ek not bulunmuyor."}
                    </p>
                  </section>
               </div>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3">
                <button 
                  onClick={() => setSelectedResident(null)}
                  className="px-6 py-2.5 bg-white dark:bg-slate-800 text-slate-600 font-bold text-xs rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                >
                  Kapat
                </button>
                <a 
                  href={`tel:${selectedResident.telefon}`}
                  className="px-6 py-2.5 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                  Hemen Ara
                </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
