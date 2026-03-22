import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { kullaniciAd, kullaniciTel, yakinTel, durum, acilNotlar } = await request.json();

    if (!kullaniciAd || !durum) {
      return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });
    }

    // Sahte SMS entegrasyonu (Konsola loglar)
    console.log("=========================================");
    console.log(`[SMS SİSTEMİ - MOCK] Yeni Bildirim Tetiklendi`);
    console.log(`Zaman: ${new Date().toLocaleString()}`);
    console.log(`Durum: ${durum}`);
    console.log("-----------------------------------------");
    
    if (durum === "Ulaşıldı") {
      // Afetzedeye giden mesaj
      console.log(`-> SMS GÖNDERİLİYOR: ${kullaniciTel}`);
      console.log(`-> MESAJ: Sayın ${kullaniciAd}, EADS ekiplerimiz bulunduğunuz konuma ulaştığını bildirmiştir. Lütfen yönergeleri izleyiniz.`);
      
      // Yakınına giden mesaj
      if (yakinTel) {
        console.log(`-> SMS GÖNDERİLİYOR (YAKINI): ${yakinTel}`);
        console.log(`-> MESAJ: Yakınınız ${kullaniciAd} için EADS arama kurtarma / sağlık ekipleri olay yerine ulaştığını raporlamıştır.`);
      }
    } else if (durum === "Müdahale Ediliyor") {
        console.log(`-> SMS GÖNDERİLİYOR: ${kullaniciTel}`);
        console.log(`-> MESAJ: Sayın ${kullaniciAd}, saha çalışanlarımız vakayı üzerine aldı ve size doğru yola çıkıyor. Lütfen konumunuzu terk etmeyin.`);
    }

    console.log("=========================================");

    return NextResponse.json({ success: true, message: "Mock SMS başarıyla gönderildi." });
  } catch (error) {
    console.error("SMS Gönderim Hatası:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
