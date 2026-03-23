"use client";

import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.heat";
import { AfetzedeVerisi } from "../types";

// Leaflet icon fix for Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png").default?.src || "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: require("leaflet/dist/images/marker-icon.png").default?.src || "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: require("leaflet/dist/images/marker-shadow.png").default?.src || "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface MapComponentProps {
  cagrilar: AfetzedeVerisi[];
}

function HeatLayer({ cagrilar }: { cagrilar: AfetzedeVerisi[] }) {
  const map = useMap();

  useEffect(() => {
    const validLocations = cagrilar.filter(c => c.konum && c.konum.enlem && c.konum.boylam);
    
    const heatData = validLocations.map(c => [
      c.konum!.enlem,
      c.konum!.boylam,
      c.aciliyetSkoru / 10 // intensity 0-1
    ]);

    const heat = (L as any).heatLayer(heatData, {
      radius: 30,
      blur: 20,
      maxZoom: 17,
      max: 1.0,
      gradient: {
        0.2: '#3b82f6',
        0.4: '#06b6d4',
        0.6: '#f59e0b',
        0.8: '#f97316',
        1.0: '#ef4444'
      }
    }).addTo(map);

    return () => {
      map.removeLayer(heat);
    };
  }, [map, cagrilar]);

  return null;
}

export default function MapComponent({ cagrilar }: MapComponentProps) {
  // Türkiye Merkezi
  const defaultCenter: [number, number] = [39.0, 35.0];

  // Konumu olan çağrıları filtrele
  const validLocations = cagrilar.filter(c => c.konum && c.konum.enlem && c.konum.boylam);

  // İlk çağrının konumuna veya Türkiye merkezine odaklan
  const center = validLocations.length > 0 
    ? [validLocations[0].konum!.enlem, validLocations[0].konum!.boylam] as [number, number]
    : defaultCenter;

  const zoom = validLocations.length > 0 ? 12 : 5;

  return (
    <MapContainer 
      center={center} 
      zoom={zoom} 
      style={{ height: "100%", width: "100%", zIndex: 0 }}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      <HeatLayer cagrilar={cagrilar} />

      {validLocations.map((cagri) => (
        <Marker 
          key={cagri.id} 
          position={[cagri.konum!.enlem, cagri.konum!.boylam]}
        >
          <Popup>
            <div className="font-sans">
              <div className="flex items-center justify-between border-b pb-1 mb-1">
                <h3 className="font-bold text-blue-900">{cagri.ad}</h3>
                {(cagri.isPreDisaster || cagri.durum === 'Ön Kayıtlı') && (
                  <span className="text-[9px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded font-black">VPR</span>
                )}
              </div>
              <p className="text-sm"><strong>Durum:</strong> {cagri.durum || "Beklemede"}</p>
              {!cagri.isPreDisaster && <p className="text-sm"><strong>Aciliyet Skoru:</strong> {cagri.aciliyetSkoru}/10</p>}
              <p className="text-sm"><strong>Engel:</strong> {cagri.engelGrubu === "DIGER" ? "Belirtilmedi" : cagri.engelGrubu}</p>
              <p className="text-sm text-slate-500 mt-1">Kat: {cagri.kat}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
