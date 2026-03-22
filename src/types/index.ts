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
  durum?: "Beklemede" | "Ulaşıldı" | "Müdahale Ediliyor";
  sesliMesaj?: string;
  konum?: {
    enlem: number;
    boylam: number;
    adres?: string;
    kat?: number;
  };
}
