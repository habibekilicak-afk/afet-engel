export enum EngelGrubu {
  GORME = "GORME",
  ISITME = "ISITME",
  ORTOPEDIK = "ORTOPEDIK",
  ZIHINSEL = "ZIHINSEL",
  KRONIK_HASTA = "KRONIK_HASTA",
  DIGER = "DIGER",
}

export interface AfetzedeVerisi {
  id?: string;
  ad: string;
  telefon: string;
  yakinTelefon?: string;
  engelGrubu: EngelGrubu;
  cihazBagimliligi: boolean;
  kat: number;
  aciliyetSkoru: number;
  acilNotlar?: string;
  durum?: "Beklemede" | "Ulaşıldı" | "Müdahale Ediliyor" | "Ön Kayıtlı";
  sesliMesaj?: string;
  isPreDisaster?: boolean;
  olusturulmaTarihi?: any;
  // VPR Standards
  mobilityStatus?: 'WALKING' | 'WHEELCHAIR' | 'BEDBOUND';
  electricityRequired?: boolean;
  transportationNeeds?: 'BUS' | 'AMBULANCE' | 'LIFT_VAN';
  languagePreference?: string;
  hasConsent?: boolean;
  // Advanced VPR (Global Standards)
  hasServiceAnimal?: boolean;
  caregiverInfo?: {
    ad: string;
    telefon: string;
  };
  medicalEquipmentDetails?: string;
  lastVerified?: any;
  konum?: {
    enlem: number;
    boylam: number;
    adres?: string;
    kat?: number;
  };
}
