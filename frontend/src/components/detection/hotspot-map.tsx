'use client';

import 'leaflet/dist/leaflet.css';

import type { CSSProperties, ReactElement } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet';

import { formatUsdCompact } from '@/lib/format';
import {
  STATUS_COLORS,
  type MapHotspot,
  type MapHotspotStatus,
} from './map-hotspot';

export interface HotspotMapProps {
  hotspots: MapHotspot[];
  onSelect?: (hotspot: MapHotspot) => void;
}

const MAP_CENTER: [number, number] = [4.8, 7.0];
const MAP_ZOOM = 10;
const MAP_STYLE: CSSProperties = { height: '400px', width: '100%' };

const LEGEND_ITEMS: Array<{ status: MapHotspotStatus; label: string }> = [
  { status: 'high-viability', label: 'High-viability site' },
  { status: 'active', label: 'Active flare' },
  { status: 'active-critical', label: 'Priority flare' },
  { status: 'under-review', label: 'Under review / unknown' },
];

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
      <div
        role="group"
        aria-label="Map legend"
        className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-600 dark:text-gray-300"
      >
        <span className="font-medium text-gray-700 dark:text-gray-200">Legend:</span>
        {LEGEND_ITEMS.map(({ status, label }) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: STATUS_COLORS[status] }}
            />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
