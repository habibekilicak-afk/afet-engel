"use client";

import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const MOCK_ZONES = [
  { id: 1, type: "Hastane", isim: "Ankara Şehir Hastanesi (Engelli Erişimi Tam)", lat: 39.919, lng: 32.761 },
  { id: 2, type: "Toplanma", isim: "Kuğulu Park Acil Toplanma Alanı", lat: 39.902, lng: 32.859 },
  { id: 3, type: "Toplanma", isim: "Altınpark Güvenli Bölge", lat: 39.967, lng: 32.868 },
  { id: 4, type: "Eczane", isim: "Nöbetçi Eczane (Tıbbi Cihaz Destekli)", lat: 39.925, lng: 32.836 },
];

const hospitalIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const shelterIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const pharmacyIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const getIcon = (type: string) => {
  if (type === "Hastane") return hospitalIcon;
  if (type === "Eczane") return pharmacyIcon;
  return shelterIcon;
};

// kullanıcının o anki konumuna odaklanmak için özel component
function MapController() {
  const map = useMap();
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          map.flyTo([pos.coords.latitude, pos.coords.longitude], 13);
        },
        () => {
          // varsayılan Ankara
          map.flyTo([39.925, 32.836], 11);
        }
      );
    }
  }, [map]);
  return null;
}

export default function SafeZonesMap() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Leaflet'in icon hatalarını düzelt
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
      iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
      shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
    });
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <MapContainer
      center={[39.925, 32.836]} // Varsayılan Ankara
      zoom={11}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      
      <MapController />

      {MOCK_ZONES.map((zone) => (
        <Marker 
          key={zone.id} 
          position={[zone.lat, zone.lng]}
          icon={getIcon(zone.type)}
        >
          <Popup>
            <div className="text-sm">
              <span className="font-bold text-slate-800">{zone.type}</span>
              <p className="mt-1 text-slate-600">{zone.isim}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
