import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASICS_RADAR, RADAR_GEOMETRY, TOP_SEA, hullCurves, hullPath, sailShapes } from './basics-radar';
import { SEA } from '@/features/simulator-v3/ui/SceneTop';

const root = path.resolve(__dirname, '../..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

describe('the shared top view', () => {
  it('keeps the V1 radar colours, only the water became the shared deep sea', () => {
    // The literals "Learn to steer" drew before the palette moved here.
    expect(BASICS_RADAR).toMatchObject({
      waveDot: 'rgba(80, 160, 220, 0.5)',
      noGoFill: 'rgba(255, 50, 50, 0.08)',
      noGoEdge: 'rgba(255, 80, 80, 0.25)',
      ring: 'rgba(0, 212, 255, 0.08)',
      windRgb: '0, 229, 255',
      hullDark: '#1a2d4d',
      hullLight: '#243a5c',
      deck: '#2a4570',
      spar: '#8899aa',
      bow: '#00d4ff',
    });
    expect([BASICS_RADAR.waterCentre, BASICS_RADAR.waterEdge]).toEqual([TOP_SEA.centre, TOP_SEA.edge]);
  });

  it('the Trainer top view stands on the same water', () => {
    expect([SEA.centre, SEA.edge]).toEqual([TOP_SEA.centre, TOP_SEA.edge]);
  });

  it('the V1 canvas reads the palette and geometry instead of its own literals', () => {
    const v1 = read('src/app/simulator/page.tsx');
    expect(v1).toContain("from '@/lib/basics-radar'");
    expect(v1).not.toMatch(/const COLORS\b/);
    // Colours and sizes only the radar used: none may come back as a literal.
    for (const literal of ['#1a2d4d', '#243a5c', '#2a4570', '#8899aa', 'rgba(80, 160, 220', 'rgba(255, 50, 50', 'w * 0.42', 'w * 0.06', 'boatLen * 0.85']) {
      expect(v1, literal).not.toContain(literal);
    }
  });

  it('the app\'s offline Basics screen draws the same radar, with no colours of its own', () => {
    const screen = read('mobile/app/simulator-basics/index.tsx');
    const radar = read('mobile/src/simulator-basics/BasicsRadar.tsx');
    expect(screen).toContain('<BasicsRadar');
    expect(screen).not.toContain('react-native-svg');
    expect(radar).toContain("from '../../../src/lib/basics-radar'");
    expect(radar).not.toMatch(/#[0-9a-f]{3,8}\b|rgba\(/i);
  });
});

describe('hull and rig geometry', () => {
  it('the hull is symmetric about the centreline and closed', () => {
    const { start, curves } = hullCurves(100, 20);
    expect(start).toEqual([0, -50]);
    expect(curves[1]![4]).toBe(0);
    expect(curves[1]![5]).toBe(50);
    expect(curves[3]!.slice(4)).toEqual([0, -50]);
    // Port and starboard sides mirror each other.
    expect(curves[3]![2]).toBeCloseTo(-curves[0]![0]);
    expect(curves[3]![0]).toBeCloseTo(-curves[0]![2]);
    expect(hullPath(100, 20)).toMatch(/^M0 -50C.*Z$/);
  });

  it('the shadow is the hull moved and a little wider, as V1 drew it', () => {
    const shadow = hullCurves(100, 20, 3, 3);
    expect(shadow.start).toEqual([3, -47]);
    expect(shadow.curves[0]![2]).toBeCloseTo(3 - 23);
  });

  it('sails go to leeward: starboard on port tack, port on starboard tack, farther out as the boat bears away', () => {
    const port = sailShapes(100, 20, 35, 1);
    const starboard = sailShapes(100, 20, 35, -1);
    expect(port.boom.to[0]).toBeGreaterThan(0);
    expect(starboard.boom.to[0]).toBeLessThan(0);
    expect(starboard.boom.to[0]).toBeCloseTo(-port.boom.to[0]);
    expect(sailShapes(100, 20, 80, 1).boom.to[0]).toBeGreaterThan(port.boom.to[0]);
    expect(sailShapes(100, 20, 12, 1).boom.to[0]).toBeLessThan(port.boom.to[0]);
    // Mast, tack and foot sit where the geometry says.
    expect(port.mast).toBeCloseTo(100 * RADAR_GEOMETRY.mast);
    expect(port.jib.curve[3]).toBeCloseTo(100 * RADAR_GEOMETRY.jibTack);
    expect(port.main.foot[1]).toBeCloseTo(100 * (RADAR_GEOMETRY.mast + RADAR_GEOMETRY.mainFoot));
    expect(port.main.battens).toHaveLength(3);
  });
});
