import { describe, expect, it } from 'vitest';

import type { Hotspot } from '@/lib/types';
import { toMapHotspot } from './map-hotspot';

const HOTSPOTS: Array<{ hotspot: Hotspot; feedRate: string; capex: string }> = [
  {
    hotspot: {
      id: 'mock-nogiet-001',
      latitude: 4.8156,
      longitude: 7.0498,
      intensity_ppb: 2450,
      detected_at: '2026-01-05T09:30:00Z',
      source: 'mock_nogiet',
    },
    feedRate: '57.19',
    capex: '5500000',
  },
  {
    hotspot: {
      id: 'mock-nogiet-002',
      latitude: 4.74,
      longitude: 7.0833,
      intensity_ppb: 3120,
      detected_at: '2026-01-12T14:15:00Z',
      source: 'mock_nogiet',
    },
    feedRate: '73.83',
    capex: '6500000',
  },
  {
    hotspot: {
      id: 'mock-nogiet-003',
      latitude: 4.7833,
      longitude: 7.1167,
      intensity_ppb: 1920,
      detected_at: '2026-01-20T06:45:00Z',
      source: 'mock_nogiet',
    },
    feedRate: '47.28',
    capex: '8500000',
  },
  {
    hotspot: {
      id: 'mock-nogiet-004',
      latitude: 4.7167,
      longitude: 7.15,
      intensity_ppb: 4600,
      detected_at: '2026-02-02T18:00:00Z',
      source: 'mock_nogiet',
    },
    feedRate: '60.00',
    capex: '6000000',
  },
  {
    hotspot: {
      id: 'mock-nogiet-005',
      latitude: 4.8167,
      longitude: 7.0333,
      intensity_ppb: 2280,
      detected_at: '2026-02-10T11:20:00Z',
      source: 'mock_nogiet',
    },
    feedRate: '40.00',
    capex: '5000000',
  },
  {
    hotspot: {
      id: 'mock-nogiet-006',
      latitude: 4.8833,
      longitude: 6.9,
      intensity_ppb: 5210,
      detected_at: '2026-02-18T07:05:00Z',
      source: 'mock_nogiet',
    },
    feedRate: '25.00',
    capex: '3500000',
  },
];

describe('toMapHotspot', () => {
  it.each(HOTSPOTS)(
    'attaches the validated financial profile for $hotspot.id',
    ({ hotspot, feedRate, capex }) => {
      expect(toMapHotspot(hotspot).financials).toEqual({
        feed_rate: feedRate,
        capex,
      });
    },
  );
});
