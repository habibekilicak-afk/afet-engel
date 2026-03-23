"use client";

import React, { useState, useEffect, useRef } from "react";
import { collection, addDoc, serverTimestamp, doc, onSnapshot as firestoreOnSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase";
import { EngelGrubu, AfetzedeVerisi } from "../types";
import { calculateUrgencyScore } from "../utils/scoring";

export default function KayitFormu() {
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [ttsEnabled, setTtsEnabled] = useState(false); // Text-To-Speech status
  const [ttsSupported, setTtsSupported] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [sosActive, setSosActive] = useState(false);
  const [cagriDocId, setCagriDocId] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [formMode, setFormMode] = useState<'EMERGENCY' | 'PRE_DISASTER'>('EMERGENCY');
  const sosIntervalRef = useRef<any>(null);
  
  const [formData, setFormData] = useState<Partial<AfetzedeVerisi>>({
    ad: "",
    telefon: "",
    yakinTelefon: "",
    engelGrubu: EngelGrubu.DIGER,
    cihazBagimliligi: false,
    kat: 1,
    aciliyetSkoru: 0,
    acilNotlar: "",
    mobilityStatus: "WALKING",
    electricityRequired: false,
    transportationNeeds: "BUS",
    languagePreference: "Türkçe",
    hasConsent: false,
    hasServiceAnimal: false,
    caregiverInfo: { ad: "", telefon: "" },
    medicalEquipmentDetails: "",
  });

  const [konum, setKonum] = useState<{ lat: number; lng: number } | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      // Speech to Text
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = "tr-TR";

        recognitionRef.current.onresult = (event: any) => {
          let currentTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          
          if (event.results[0].isFinal) {
            setFormData(prev => ({
              ...prev,
              acilNotlar: prev.acilNotlar ? prev.acilNotlar + " " + currentTranscript : currentTranscript
            }));
            setIsListening(false);
          }
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
        
        recognitionRef.current.onerror = (event: any) => {
          console.error("Ses tanıma hatası: ", event.error);
          setIsListening(false);
        };
      } else {
        setSpeechSupported(false);
      }

      // Text to Speech
      if (!window.speechSynthesis) {
        setTtsSupported(false);
      }

      // Mode listener
      const handleModeChange = (e: any) => {
        setFormMode(e.detail);
        if (e.detail === 'PRE_DISASTER') {
          speakText("Afet öncesi kayıt modu seçildi. Bu form ile bilgilerinizi önceden sisteme kaydedebilirsiniz.");
        } else {
          speakText("Acil yardım modu seçildi.");
        }
      };
      window.addEventListener('set-form-mode', handleModeChange);
      return () => window.removeEventListener('set-form-mode', handleModeChange);
    }
  }, [ttsEnabled]); // Added ttsEnabled to ensure speakText has latest state or use a ref

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => {
      setIsOffline(true);
      speakText("İnternet bağlantınız koptu. Çevrimdışı moda geçildi, çağrınızı SMS ile gönderebileceksiniz.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch(e) {
        console.error(e);
      }
    }
  };

  const toggleTts = () => {
    const newState = !ttsEnabled;
    setTtsEnabled(newState);
    
    if (newState) {
      speakText("Sesli okuma modu aktifleştirildi. Tıkladığınız her alan size sesli olarak açıklanacaktır.");
    } else {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text: string) => {
    if (ttsEnabled && ttsSupported && window.speechSynthesis) {
      // Önceki konuşmayı iptal et
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "tr-TR";
      utterance.rate = 1; // Konuşma hızı
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleFocus = (text: string) => {
    speakText(text);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const target = e.target as HTMLInputElement;
    const { name, value, type } = target;
    
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" 
        ? target.checked 
        : name === "kat" 
          ? parseInt(value) || 1 
          : value,
    }));
  };

  const handleKonumAl = () => {
    if (typeof window !== "undefined" && navigator.geolocation) {
      speakText("Konumunuz tespit ediliyor. Lütfen cihazınıza izin veriniz.");
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setKonum({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          speakText("Konumunuz başarıyla alındı.");
        },
        (error) => {
          alert("Konum alınamadı: " + error.message);
          speakText("Konumunuz alınamadı. Lütfen cihaz izinlerinizi kontrol edin.");
        }
      );
    } else {
      alert("Tarayıcınız konum özelliğini desteklemiyor.");
    }
  };

  const handleYardimCagrisi = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.ad || !formData.telefon) {
      speakText("Lütfen ad ve telefon bilgilerini eksiksiz doldurun.");
      alert("Lütfen ad ve telefon bilgilerini doldurun.");
      return;
    }

    setLoading(true);

    try {
      const skor = calculateUrgencyScore(formData as AfetzedeVerisi);
      
      const tamVeri = {
        ...formData,
        aciliyetSkoru: skor,
        durum: formMode === 'PRE_DISASTER' ? "Ön Kayıtlı" : "Beklemede",
        isPreDisaster: formMode === 'PRE_DISASTER',
        konum: konum ? { enlem: konum.lat, boylam: konum.lng, adres: "", kat: formData.kat || 1 } : null,
        olusturulmaTarihi: serverTimestamp(),
      };

      await addDoc(collection(db, "yardim_cagrilari"), tamVeri).then((docRef) => {
        setCagriDocId(docRef.id);
      });

      if (formMode === 'PRE_DISASTER') {
        speakText("Bilgileriniz başarıyla sisteme kaydedildi. Afet durumunda ekipler bu verilere ulaşabilecektir.");
        alert("Kaydınız başarıyla oluşturuldu! Bilgileriniz güvenle saklanmaktadır.");
      } else {
        speakText("Yardım çağrınız alındı. Ekipler en kısa sürede size ulaşacaktır. Ekip yaklaştığında sesli olarak bilgilendirileceksiniz.");
        alert(`Yardım çağrınız alındı!\nAd: ${tamVeri.ad}\nAciliyet Skoru: ${skor}/10`);
      }

      setFormData({
        ad: "",
        telefon: "",
        yakinTelefon: "",
        engelGrubu: EngelGrubu.DIGER,
        cihazBagimliligi: false,
        kat: 1,
        aciliyetSkoru: 0,
        acilNotlar: "",
        mobilityStatus: "WALKING",
        electricityRequired: false,
        transportationNeeds: "BUS",
        hasConsent: false,
        hasServiceAnimal: false,
        caregiverInfo: { ad: "", telefon: "" },
        medicalEquipmentDetails: "",
      });
      setKonum(null);
    } catch (error) {
      console.error("Çağrı gönderilirken hata oluştu:", error);
      speakText("Bir hata oluştu. Lütfen bağlantınızı kontrol edip tekrar deneyin.");
      alert("Hata oluştu! Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const handleSmsGonder = () => {
    if (!formData.ad || !formData.telefon) {
      speakText("Lütfen ad ve telefon bilgilerini eksiksiz doldurun.");
      alert("Lütfen ad ve telefon bilgilerini doldurun.");
      return;
    }

    const mesaj = `ACIL YARDIM CAGRISI
Ad: ${formData.ad}
Tel: ${formData.telefon}
Yakin Tel: ${formData.yakinTelefon || "-"}
Durum/Engel: ${formData.engelGrubu || "-"}
Kat: ${formData.kat}
Cihaz Bag.: ${formData.cihazBagimliligi ? "Evet" : "Hayir"}
Not: ${formData.acilNotlar || "-"}
Konum: ${konum ? `${konum.lat.toFixed(5)}, ${konum.lng.toFixed(5)}` : "Alinamadi"}
EADS Sistemi ile gonderildi.`;

    const encodedMessage = encodeURIComponent(mesaj);
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || "") && !(window as any).MSStream;
    const smsLink = isIOS ? `sms:112&body=${encodedMessage}` : `sms:112?body=${encodedMessage}`;
    
    speakText("Konum ve bilgileriniz SMS uygulamasına aktarılıyor. Lütfen açılan SMS ekranından gönder tuşuna basınız.");
    window.location.href = smsLink;
  };

  // --- SOS SESİ ---
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.3);
    } catch (e) { /* silent */ }
  };

  const toggleSos = () => {
    if (sosActive) {
      // SOS'u durdur
      clearInterval(sosIntervalRef.current);
      window.speechSynthesis?.cancel();
      setSosActive(false);
    } else {
      // SOS başlat
      setSosActive(true);
      const sosMesaji = () => {
        playBeep();
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance("BURADAYIM! YARDIM EDİN! BURADAYIM!");
          utter.lang = "tr-TR";
          utter.rate = 1.1;
          utter.volume = 1;
          window.speechSynthesis.speak(utter);
        }
      };
      sosMesaji();
      sosIntervalRef.current = setInterval(sosMesaji, 6000);
    }
  };

  // Firestore'dan sesli mesaj ve durum değişikliğini dinle
  useEffect(() => {
    if (!cagriDocId) return;

    const unsub = firestoreOnSnapshot(doc(db, "yardim_cagrilari", cagriDocId), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();

      // Ekip yaklaşıyor bildirimi
      if (data.durum === "Müdahale Ediliyor" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance("Dikkat! Kurtarma ekibi size doğru yola çıktı. Lütfen sakin olun ve bulunduğunuz yerde bekleyin.");
        utter.lang = "tr-TR";
        utter.volume = 1;
        window.speechSynthesis.speak(utter);
      }

      // Saha ekibinden sesli mesaj
      if (data.sesliMesaj && window.speechSynthesis) {
        setTimeout(() => {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(`Kurtarma ekibinden mesaj: ${data.sesliMesaj}`);
          utter.lang = "tr-TR";
          utter.volume = 1;
          window.speechSynthesis.speak(utter);
        }, 500);
      }
    });

    return () => unsub();
  }, [cagriDocId]);

  // Cleanup SOS on unmount
  useEffect(() => {
    return () => {
      if (sosIntervalRef.current) clearInterval(sosIntervalRef.current);
    };
  }, []);

  return (
    <div className="relative w-full max-w-2xl mx-auto perspective-1000" role="main" aria-labelledby="form-title">
      <div className="bg-white dark:bg-slate-800 p-8 sm:p-10 rounded-3xl shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10 transition-all">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0 flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <h1 id="form-title" className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {formMode === 'PRE_DISASTER' ? 'Afet Öncesi Güvenli Kayıt' : 'Afetzede Acil Kayıt Formu'}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
                {formMode === 'PRE_DISASTER' 
                  ? 'Afet anında size ulaşılabilmesi için bilgilerinizi önceden kaydedin.' 
                  : 'Acil destek ekiplerinin size ulaşması için formu doldurun.'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-xl mr-2">
              <button
                type="button"
                onClick={() => setFormMode('EMERGENCY')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${formMode === 'EMERGENCY' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
              >
                ACİL
              </button>
              <button
                type="button"
                onClick={() => setFormMode('PRE_DISASTER')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${formMode === 'PRE_DISASTER' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
              >
                ÖN KAYIT
              </button>
            </div>
            {ttsSupported && (
              <button
                type="button"
                onClick={toggleTts}
                aria-label={ttsEnabled ? "Sesli okumayı kapat" : "Sesli okumayı aç"}
                title="Görme engelliler için sesli okuma asistanı"
                className={`p-3 rounded-xl flex items-center justify-center transition-all ${ttsEnabled ? 'bg-blue-100 text-blue-600 border border-blue-200 shadow-md shadow-blue-500/20' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill={ttsEnabled ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-3.14 8.167-7.271.55-4.204-2.583-8.15-6.698-8.15zM22.023 15.328l-2.22-2.22a9 9 0 00-1.884-11.839l-2.22 2.22" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728" />
                </svg>
              </button>
            )}

            {speechSupported && (
              <button
                type="button"
                onClick={toggleListen}
                aria-label={isListening ? "Ses kaydını durdur" : "Sesli not bırak"}
                title="Not alanına sesli olarak yazdırın"
                className={`p-3 rounded-xl flex items-center justify-center transition-all ${isListening ? 'bg-red-100 text-red-600 animate-pulse border border-red-200 shadow-md shadow-red-500/20' : 'bg-slate-100 dark:bg-slate-700 text-blue-600 dark:text-blue-400 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill={isListening ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {isOffline && (
          <div className="mb-6 p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-500/30 rounded-xl flex items-start gap-3 animate-fade-in-up" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-orange-600 dark:text-orange-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3m8.293 8.293l1.414 1.414" />
            </svg>
            <div>
              <p className="text-sm text-orange-800 dark:text-orange-300 font-bold">İnternet Bağlantısı Yok</p>
              <p className="text-xs text-orange-700 dark:text-orange-400/80 mt-1">
                Çevrimdışı moddasınız. Formu doldurup SMS ile merkeze iletebilirsiniz. Ekstra bir çabaya gerek yok, sistem SMS oluşturacaktır.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleYardimCagrisi} className="space-y-6" aria-live="polite">
          {/* Progress Bar */}
          <div className="mb-8 overflow-hidden">
            <div className="flex justify-between items-center mb-3">
              {[1, 2, 3, 4].map((s) => (
                <div key={s} className="flex flex-col items-center flex-1 relative">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-black transition-all duration-500 z-10 ${step === s ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/40 scale-110' : step > s ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
                    {step > s ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                    ) : s}
                  </div>
                  <span className={`text-[10px] mt-2 font-bold uppercase tracking-wider ${step === s ? 'text-blue-600' : step > s ? 'text-emerald-500' : 'text-slate-400'}`}>
                    {s === 1 ? 'Kişisel' : s === 2 ? 'İhtiyaçlar' : s === 3 ? 'Destek' : 'Onay'}
                  </span>
                </div>
              ))}
            </div>
            <div className="h-2 w-full bg-slate-100 dark:bg-slate-700 rounded-full relative overflow-hidden">
              <div 
                className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-700 ease-out rounded-full"
                style={{ width: `${((step - 1) / 3) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* STEP 1: Temel Bilgiler */}
          {step === 1 && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="ad" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300 uppercase tracking-tight text-xs">
                    Ad Soyad <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="ad"
                    name="ad"
                    value={formData.ad}
                    onChange={handleInputChange}
                    onFocus={() => handleFocus("Lütfen adınızı ve soyadınızı giriniz.")}
                    required
                    placeholder="Örn: Ahmet Yılmaz"
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
                  />
                </div>
                <div>
                  <label htmlFor="telefon" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300 uppercase tracking-tight text-xs">
                    Telefon Numarası <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    id="telefon"
                    name="telefon"
                    value={formData.telefon}
                    onChange={handleInputChange}
                    onFocus={() => handleFocus("Lütfen on haneli cep telefonu numaranızı giriniz.")}
                    required
                    placeholder="05XX XXX XX XX"
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
                  />
                </div>
              </div>
              <div className="p-5 bg-blue-50/30 dark:bg-blue-500/5 border border-blue-100/50 dark:border-blue-500/10 rounded-2xl">
                <label htmlFor="yakinTelefon" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300 uppercase tracking-tight text-xs">
                  Yakın Telefonu (Acil Durum Bildirimi İçin)
                </label>
                <input
                  type="tel"
                  id="yakinTelefon"
                  name="yakinTelefon"
                  value={formData.yakinTelefon}
                  onChange={handleInputChange}
                  placeholder="Ailenizden birinin no.su"
                  className="w-full px-5 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Özel İhtiyaçlar */}
          {step === 2 && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="engelGrubu" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300 uppercase tracking-tight text-xs">
                    Engel / Özel Durum
                  </label>
                  <select
                    id="engelGrubu"
                    name="engelGrubu"
                    value={formData.engelGrubu}
                    onChange={handleInputChange}
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 outline-none"
                  >
                    {Object.values(EngelGrubu).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="mobilityStatus" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300 uppercase tracking-tight text-xs">
                    Hareket Kabiliyeti
                  </label>
                  <select
                    id="mobilityStatus"
                    name="mobilityStatus"
                    value={formData.mobilityStatus}
                    onChange={handleInputChange}
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 outline-none"
                  >
                    <option value="WALKING">Yürüyebiliyor</option>
                    <option value="WHEELCHAIR">Tekerlekli Sandalye Kullanıyor</option>
                    <option value="BEDBOUND">Yatağa Bağımlı (Sedyeye İhtiyaç Var)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center pt-2">
                <div>
                  <label htmlFor="transportationNeeds" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300 uppercase tracking-tight text-xs">
                    Tahliye Aracı İhtiyacı
                  </label>
                  <select
                    id="transportationNeeds"
                    name="transportationNeeds"
                    value={formData.transportationNeeds}
                    onChange={handleInputChange}
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 outline-none"
                  >
                    <option value="BUS">Toplu Taşıma / Otobüs Uygundur</option>
                    <option value="LIFT_VAN">Liftli / Rampalı Engelli Aracı</option>
                    <option value="AMBULANCE">Tıbbi Müdahale / Ambulans</option>
                  </select>
                </div>
                <label className="flex items-center p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-2xl cursor-pointer hover:shadow-md transition-shadow ring-offset-2 focus-within:ring-2 focus-within:ring-amber-500">
                  <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                    <input
                      type="checkbox"
                      name="electricityRequired"
                      checked={formData.electricityRequired}
                      onChange={handleInputChange}
                      className="w-5 h-5 text-amber-600 rounded-md"
                    />
                  </div>
                  <div className="ml-4">
                    <span className="block text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-widest">Kritik Enerji</span>
                    <span className="text-[10px] text-amber-700/70 dark:text-amber-400/60 leading-tight">Yaşam Destek Ünitesi / Cihaz İçin Elektrik Şart</span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* STEP 3: Destek Detayları */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in-up">
              <div>
                <label htmlFor="medicalEquipmentDetails" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300 uppercase tracking-tight text-xs">
                  Tıbbi Cihaz / İlaç / Ekipman Detayları
                </label>
                <input
                  type="text"
                  id="medicalEquipmentDetails"
                  name="medicalEquipmentDetails"
                  value={formData.medicalEquipmentDetails}
                  onChange={handleInputChange}
                  placeholder="Kullandığınız cihazın markası, ilacı, dialize girme sıklığı vb..."
                  className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <label className="flex items-center p-5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-2xl cursor-pointer hover:shadow-md transition-shadow group">
                  <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                    <input
                      type="checkbox"
                      name="hasServiceAnimal"
                      checked={formData.hasServiceAnimal}
                      onChange={handleInputChange}
                      className="w-5 h-5 text-emerald-600 rounded-md"
                    />
                  </div>
                  <div className="ml-4">
                    <span className="block text-xs font-black text-emerald-800 dark:text-emerald-400 uppercase tracking-widest">Hizmet Hayvanı</span>
                    <span className="text-[10px] text-emerald-700/70 dark:text-emerald-400/60 leading-tight">Rehber Köpek / Yardımcı Hayvanım Var</span>
                  </div>
                </label>
                <div>
                   <label htmlFor="kat" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300 uppercase tracking-tight text-xs">Bulunduğunuz Kat</label>
                   <input
                    type="number"
                    id="kat"
                    name="kat"
                    value={formData.kat}
                    onChange={handleInputChange}
                    min="0"
                    className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 outline-none"
                  />
                </div>
              </div>
              <div className="p-5 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-3xl">
                 <label className="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">Refakatçi / Bakıcı / Proxy Bilgisi (İletişim İçin)</label>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="Refakatçi Ad Soyad"
                      value={formData.caregiverInfo?.ad}
                      onChange={(e) => setFormData(prev => ({ ...prev, caregiverInfo: { ...prev.caregiverInfo!, ad: e.target.value } }))}
                      className="w-full px-5 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/10 outline-none"
                    />
                    <input
                      type="tel"
                      placeholder="Refakatçi Telefon"
                      value={formData.caregiverInfo?.telefon}
                      onChange={(e) => setFormData(prev => ({ ...prev, caregiverInfo: { ...prev.caregiverInfo!, telefon: e.target.value } }))}
                      className="w-full px-5 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/10 outline-none"
                    />
                 </div>
              </div>
            </div>
          )}

          {/* STEP 4: Konum & Onay */}
          {step === 4 && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="flex flex-col gap-4">
                <button
                  type="button"
                  onClick={handleKonumAl}
                  className={`w-full px-8 py-5 rounded-2xl font-black uppercase tracking-widest text-sm transition-all flex items-center justify-center gap-3 border-2 ${konum ? 'bg-emerald-50 text-emerald-600 border-emerald-500 shadow-lg shadow-emerald-500/20 animate-pulse-subtle' : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-600 hover:bg-slate-200'}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  {konum ? 'Konum Onaylandı ✓' : 'Konum Seç / Tespit Et'}
                </button>
                {konum && (
                  <div className="text-[10px] text-emerald-600/70 font-mono text-center">Enlem: {konum.lat.toFixed(6)} | Boylam: {konum.lng.toFixed(6)}</div>
                )}
              </div>
              
              <div className="p-6 bg-slate-900 dark:bg-slate-900 border border-slate-800 rounded-3xl shadow-xl">
                <div className="flex items-start gap-4 mb-5">
                   <div className="w-10 h-10 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                   </div>
                   <p className="text-[10px] text-slate-400 leading-relaxed">
                      Verileriniz uçtan uca şifreli olarak 112 Acil Servis ve AFAD protokollerine uygun şekilde saklanır. Kimliğiniz ve verileriniz sadece operasyonel gereklilik durumunda yetkili saha ekiplerine açılır.
                   </p>
                </div>
                <label className="flex items-center gap-4 cursor-pointer p-4 bg-slate-800/50 rounded-2xl hover:bg-slate-800 transition-colors border border-slate-700/50">
                  <input
                    type="checkbox"
                    required
                    checked={formData.hasConsent}
                    onChange={handleInputChange}
                    name="hasConsent"
                    className="w-6 h-6 text-blue-600 rounded-lg"
                  />
                  <span className="text-xs font-black text-white uppercase tracking-wider leading-tight">KVKK / Koşulları <br/><span className="text-blue-400">Onaylıyorum</span></span>
                </label>
              </div>

               <textarea
                name="acilNotlar"
                value={formData.acilNotlar}
                onChange={handleInputChange}
                rows={2}
                placeholder="Varsa eklemek istediğiniz diğer notlar..."
                className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 outline-none"
              ></textarea>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-4 pt-8 mt-4 border-t border-slate-100 dark:border-slate-700">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-8 py-5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-slate-200 transition-all flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700"
              >
                Geri
              </button>
            )}
            
            {step < 4 ? (
              <button
                type="button"
                onClick={() => {
                   if (step === 1 && (!formData.ad || !formData.telefon)) {
                      alert("Zorunlu alanları (Ad, Telefon) lütfen doldurun.");
                      return;
                   }
                   setStep(step + 1);
                   window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 px-10 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl shadow-blue-500/30 flex items-center justify-center gap-3 active:scale-95"
              >
                Sonraki Adım
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className={`flex-1 px-10 py-5 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3 active:scale-95 ${loading ? 'bg-emerald-400 cursor-not-allowed' : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-500/30'}`}
              >
                {loading ? 'İletiliyor...' : (formMode === 'PRE_DISASTER' ? 'Kaydı Tamamla' : 'Çağrıyı Gönder')}
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
              </button>
            )}
          </div>

          {konum && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl flex items-start gap-3 animate-fade-in-up" role="alert">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse mt-1.5 ring-4 ring-emerald-500/20" aria-hidden="true"></div>
              <div>
                <p className="text-sm text-emerald-800 dark:text-emerald-400 font-semibold">
                  Konumunuz Başarıyla Alındı
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-1 font-mono">
                  Koordinatlar: {konum.lat.toFixed(5)}, {konum.lng.toFixed(5)}
                </p>
              </div>
            </div>
          )}

          {/* Sesli SOS Çağrısı */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={toggleSos}
              onFocus={() => handleFocus(sosActive ? "SOS sesi şu anda aktif. Durdurmak için basınız." : "Sesli SOS çağrısı başlatır. Cihazınız yüksek sesle yardım çağrısı yapacaktır.")}
              className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-3 transition-all outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-800 ${
                sosActive
                  ? 'bg-red-600 hover:bg-red-700 text-white shadow-xl shadow-red-600/40 animate-[pulse_1s_infinite] scale-105 active:scale-100 focus:ring-red-500'
                  : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-2 border-dashed border-red-300 dark:border-red-500/30 hover:bg-red-100 dark:hover:bg-red-500/20 focus:ring-red-400 hover:border-red-400/50'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill={sosActive ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072" /></svg>
              {sosActive ? '🔴 SOS AKTİF – Susturmak İçin Tıklayın' : '🆘 Sesli SOS Çağrısı Başlat (Yüksek Ses)'}
            </button>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 text-center">
              {sosActive ? 'Cihazınız aralıklı olarak yüksek sesle yardım çağrısı yapıyor.' : 'Dokunma veya görme imkanınız yoksa, bu buton cihazınızı sesli sığınak sinyaline dönüştürür.'}
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}