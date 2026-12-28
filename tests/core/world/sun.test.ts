import { describe, expect, it } from 'vitest';
import { sunKey, sunlightAt } from '../../../src/core/world/sun.ts';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from '../../../src/core/world/travelTime.ts';

const at = (hour: number, day = 0) => day * MINUTES_PER_DAY + hour * MINUTES_PER_HOUR;

describe('the sun over the world map (answers 356 A to 360 A)', () => {
  it('rises in the east, passes the south at midday and sets in the west', () => {
    const morning = sunlightAt(at(7));
    expect(morning.x).toBeGreaterThan(0.8);
    const noon = sunlightAt(at(13));
    expect(noon.y).toBeGreaterThan(0.4);
    expect(Math.abs(noon.x)).toBeLessThan(0.05);
    expect(noon.z).toBeGreaterThan(0.8);
    const evening = sunlightAt(at(19));
    expect(evening.x).toBeLessThan(-0.8);
  });

  it('casts shadows away from the sun, longer when it is low', () => {
    const morning = sunlightAt(at(7));
    const noon = sunlightAt(at(13));
    expect(morning.shadow.x).toBeLessThan(0);
    expect(Math.hypot(morning.shadow.x, morning.shadow.y)).toBeGreaterThan(
      Math.hypot(noon.shadow.x, noon.shadow.y),
    );
  });

  it('turns blue and lights the villages at night, warm at sunset, misty in the morning', () => {
    const night = sunlightAt(at(2, 3));
    expect(night.up).toBe(false);
    expect(night.night).toBeGreaterThan(0.9);
    expect(night.tint[2]).toBeGreaterThan(night.tint[0]);
    const sunset = sunlightAt(at(19, 3));
    expect(sunset.tint[0]).toBeGreaterThan(sunset.tint[2]);
    expect(sunlightAt(at(6.5)).mist).toBeGreaterThan(0.5);
    expect(sunlightAt(at(13)).mist).toBe(0);
  });

  it('only needs a new picture every five minutes of game time', () => {
    expect(sunKey(at(10))).toBe(sunKey(at(10) + 2));
    expect(sunKey(at(10))).not.toBe(sunKey(at(10) + 5));
    expect(sunKey(at(10, 1))).toBe(sunKey(at(10)));
  });
});
