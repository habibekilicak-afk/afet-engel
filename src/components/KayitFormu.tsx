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
    }
  }, []);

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
        durum: "Beklemede",
        konum: konum ? { enlem: konum.lat, boylam: konum.lng, adres: "", kat: formData.kat || 1 } : null,
        olusturulmaTarihi: serverTimestamp(),
      };

      await addDoc(collection(db, "yardim_cagrilari"), tamVeri).then((docRef) => {
        setCagriDocId(docRef.id);
      });

      speakText("Yardım çağrınız alındı. Ekipler en kısa sürede size ulaşacaktır. Ekip yaklaştığında sesli olarak bilgilendirileceksiniz.");
      alert(`Yardım çağrınız alındı!\nAd: ${tamVeri.ad}\nAciliyet Skoru: ${skor}/10`);

      setFormData({
        ad: "",
        telefon: "",
        yakinTelefon: "",
        engelGrubu: EngelGrubu.DIGER,
        cihazBagimliligi: false,
        kat: 1,
        aciliyetSkoru: 0,
        acilNotlar: "",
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
                Afetzede Kayıt Formu
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Acil destek ekiplerinin size ulaşması için formu doldurun.</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="ad" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                Ad Soyad <span className="text-red-500" aria-hidden="true">*</span>
              </label>
              <input
                type="text"
                id="ad"
                name="ad"
                value={formData.ad}
                onChange={handleInputChange}
                onFocus={() => handleFocus("Lütfen adınızı ve soyadınızı giriniz.")}
                required
                aria-required="true"
                placeholder="Örn: Ahmet Yılmaz"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900 dark:text-white placeholder-slate-400 transition-all ring-offset-2 dark:ring-offset-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-600"
              />
            </div>

            <div>
              <label htmlFor="telefon" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                Telefon Numarası <span className="text-red-500" aria-hidden="true">*</span>
              </label>
              <input
                type="tel"
                id="telefon"
                name="telefon"
                value={formData.telefon}
                onChange={handleInputChange}
                onFocus={() => handleFocus("Lütfen size ulaşabileceğimiz on haneli cep telefonu numaranızı giriniz.")}
                required
                aria-required="true"
                placeholder="05XX XXX XX XX"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-slate-900 dark:text-white placeholder-slate-400 transition-all ring-offset-2 dark:ring-offset-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="yakinTelefon" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                Yakın Telef. (SMS Bildirimi)
              </label>
              <input
                type="tel"
                id="yakinTelefon"
                name="yakinTelefon"
                value={formData.yakinTelefon}
                onChange={handleInputChange}
                onFocus={() => handleFocus("Bulunduğunuz durumu haber vermemiz için ailenizden birinin iletişim numarasını isteğe bağlı girebilirsiniz.")}
                placeholder="Ailenizden birinin no.su"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900 dark:text-white placeholder-slate-400 transition-all ring-offset-2 dark:ring-offset-slate-800"
              />
            </div>

            <div>
              <label htmlFor="engelGrubu" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                Engel / Özel Durum
              </label>
              <div className="relative">
                <select
                  id="engelGrubu"
                  name="engelGrubu"
                  value={formData.engelGrubu}
                  onChange={handleInputChange}
                  onFocus={() => handleFocus("Engel türünüzü veya özel durumunuzu listeden seçiniz. Boşluk tuşu ile listeyi açabilirsiniz.")}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900 dark:text-white appearance-none cursor-pointer ring-offset-2 dark:ring-offset-slate-800"
                >
                  {Object.values(EngelGrubu).map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-slate-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="kat" className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                Bulunduğunuz Kat
              </label>
              <input
                type="number"
                id="kat"
                name="kat"
                value={formData.kat}
                onChange={handleInputChange}
                onFocus={() => handleFocus("Şu anda bulunduğunuz binanın kaçıncı katında olduğunuzu sayı olarak yazınız.")}
                min="1"
                placeholder="Örn: 3"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900 dark:text-white placeholder-slate-400 transition-all ring-offset-2 dark:ring-offset-slate-800"
              />
            </div>
            
            <div className="flex flex-col justify-end">
              <label className="flex items-center p-3 mt-1 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl cursor-pointer hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors group focus-within:ring-2 focus-within:ring-red-500 focus-within:ring-offset-2 dark:focus-within:ring-offset-slate-800">
                <div className="flex items-center justify-center mr-3">
                  <input
                    type="checkbox"
                    id="cihazBagimliligi"
                    name="cihazBagimliligi"
                    checked={formData.cihazBagimliligi}
                    onChange={handleInputChange}
                    onFocus={() => handleFocus("Oksijen tüpü, diyaliz makinesi benzeri hayati bir cihaza bağımlıysanız bu kutuyu boşluk tuşuyla işaretleyin.")}
                    aria-label="Hayati bir cihaza bağımlıyım (Oksijen tüpü, diyaliz makinesi vb.)"
                    className="w-5 h-5 text-red-600 bg-white border-red-300 rounded outline-none transition-shadow"
                  />
                </div>
                <div>
                  <span className="block text-sm font-bold text-red-700 dark:text-red-400">
                    Hayati Cihaza Bağımlıyım
                  </span>
                  <span className="block text-[11px] text-red-600/70 dark:text-red-400/70 mt-0.5 leading-tight">
                    (Oksijen, Diyaliz vb.)
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="acilNotlar" className="flex items-center justify-between text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
              <span>Acil Durum Notu (Varsa)</span>
              {isListening && <span className="text-xs font-bold text-red-500 flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>Dinleniyor...</span>}
            </label>
            <textarea
              id="acilNotlar"
              name="acilNotlar"
              value={formData.acilNotlar}
              onChange={handleInputChange}
              onFocus={() => handleFocus("Kurtarma ekiplerine iletmek istediğiniz detaylı durumunuzu buraya yazabilirsiniz. Veya mikrofon tuşunu kullanarak sesli söyleyebilirsiniz.")}
              rows={3}
              placeholder="Ekiplere iletmek istediğiniz detaylı durum notu... İsterseniz üstteki mikrofon ikonuna basarak sesli de yazdırabilirsiniz."
              className={`w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900 dark:text-white placeholder-slate-400 transition-all ring-offset-2 dark:ring-offset-slate-800 ${isListening ? 'border-red-300 dark:border-red-500 shadow-md shadow-red-500/10' : 'border-slate-200 dark:border-slate-700'}`}
            ></textarea>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={handleKonumAl}
              onFocus={() => handleFocus("Konumumu Al Butonu. Basıldığında telefonunuzun anlık konumunu tarayıcıdan alır.")}
              aria-label="Geçerli coğrafi konumumu al"
              className="px-6 py-4 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-600 transition-all border border-slate-200 dark:border-slate-600 focus:ring-2 focus:ring-slate-400 outline-none flex items-center justify-center gap-2 ring-offset-2 dark:ring-offset-slate-800"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Konumumu Al
            </button>

            {isOffline ? (
              <button
                type="button"
                onClick={handleSmsGonder}
                onFocus={() => handleFocus("İnternet bağlantınız yok. SMS ile Çevrimdışı Gönder Butonu. Tüm bilgileri doldurduysanız, çağrınızı SMS ile 112'ye iletmek için basınız.")}
                className="flex-1 px-8 py-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-800 hover:-translate-y-0.5 hover:shadow-xl"
              >
                SMS İle Çevrimdışı Gönder
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                onFocus={() => handleFocus("Gönder Butonu. Tüm bilgileri doldurduysanız, çağrınızı merkeze iletmek için basınız.")}
                className={`flex-1 px-8 py-4 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-800 ${loading ? 'bg-blue-400 cursor-not-allowed opacity-80' : 'bg-blue-600 hover:bg-blue-700 hover:-translate-y-0.5 hover:shadow-xl'}`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Sisteme İletiliyor...
                  </>
                ) : (
                  <>
                    Yardım Çağrısı Gönder
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                  </>
                )}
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