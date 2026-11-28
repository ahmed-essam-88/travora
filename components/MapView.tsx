"use client";
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, CircleMarker, Tooltip, Polyline } from "react-leaflet";

export type Pin = { lat: number; lon: number; label: string; n?: number };
export default function MapView({ pins, line, center, zoom = 12 }: { pins: Pin[]; line?: boolean; center: [number, number]; zoom?: number }) {
  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} aria-label="Map">
      {/* OpenStreetMap tiles: free, attribution required. Heavy/commercial use must follow the OSM tile usage policy or use a self-hosted tile server. */}
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {line && pins.length > 1 && <Polyline positions={pins.map((p) => [p.lat, p.lon] as [number, number])} pathOptions={{ color: "#0d8a82", dashArray: "6" }} />}
      {pins.map((p, i) => (<CircleMarker key={i} center={[p.lat, p.lon]} radius={9} pathOptions={{ color: "#0a3b3b", fillColor: "#d9a441", fillOpacity: 0.95 }}><Tooltip permanent={pins.length <= 6} direction="top">{p.n ? `${p.n}. ` : ""}{p.label}</Tooltip></CircleMarker>))}
    </MapContainer>);
}
