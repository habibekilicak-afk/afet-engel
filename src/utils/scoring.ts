import { AfetzedeVerisi, EngelGrubu } from "../types/index";

export function calculateUrgencyScore(veri: AfetzedeVerisi): number {
  let skor = 0;

  // Cihaz bağımlılığına +4 puan
  if (veri.cihazBagimliligi) {
    skor += 4;
  }

  // Ortopedik engele +3 puan
  if (veri.engelGrubu === EngelGrubu.ORTOPEDIK) {
    skor += 3;
  }

  // 5. kattan yukarısına +2 puan
  if (veri.kat > 5) {
    skor += 2;
  }

  // Skor 10 üzerinden hesaplanır, maksimum 10
  return Math.min(skor, 10);
}