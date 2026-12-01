'use client';

import 'leaflet/dist/leaflet.css';

import type { CSSProperties, ReactElement } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet';

import { formatUsdCompact } from '@/lib/format';
import type { MapHotspot } from './map-hotspot';

export interface HotspotMapProps {
  hotspots: MapHotspot[];
  onSelect?: (hotspot: MapHotspot) => void;
}

const MAP_CENTER: [number, number] = [4.8, 7.0];
const MAP_ZOOM = 10;
const MAP_STYLE: CSSProperties = { height: '400px', width: '100%' };

export default function HotspotMap({
  hotspots,
  onSelect,
}: HotspotMapProps): ReactElement {
  return (
    <div className="relative">
      {hotspots.length === 0 && (
        <p className="absolute left-1/2 top-2 z-[1000] -translate-x-1/2 rounded bg-white/90 px-3 py-1 text-sm text-gray-600 shadow">
          No detected flare sites in current view.
        </p>
      )}
      <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} style={MAP_STYLE}>
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
          attribution="Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics"
        />
        {hotspots.map((hotspot) => (
          <CircleMarker
            key={hotspot.id}
            center={[hotspot.latitude, hotspot.longitude]}
            radius={10}
            pathOptions={{
              color: hotspot.color,
              fillColor: hotspot.color,
              fillOpacity: 0.65,
              weight: 2,
            }}
            eventHandlers={{
              click: () => onSelect?.(hotspot),
            }}
          >
            <Tooltip>
              {hotspot.siteName} • {hotspot.statusLabel} •{' '}
              {formatUsdCompact(hotspot.estimatedAnnualRevenueUsd)}
            </Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
