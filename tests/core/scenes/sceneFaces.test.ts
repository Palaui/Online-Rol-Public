import { describe, expect, it } from 'vitest';
import { defaultFace } from '../../../src/core/character/portrait.ts';
import { personOn } from '../../../src/core/map/people.ts';
import { personPortrait, vendorPortrait } from '../../../src/core/map/personFace.ts';
import { isSceneFace, speakerGroup, speakerPortrait } from '../../../src/core/scenes/sceneFaces.ts';
import { sceneFits } from '../../../src/core/scenes/scenes.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const state = startedCampaign();
const well = state.scenes.scene_wayside_well;
const fold = state.scenes.scene_shepherd_fold;

describe('scene speakers have faces (answer 449 A)', () => {
  it('shows the face of the vendor a speaker is linked to', () => {
    const quima = well?.vendors[0];
    if (!well || !quima) {
      throw new Error('no well');
    }
    expect(speakerPortrait(state, well, 'Quima')).toEqual(vendorPortrait(quima));
  });

  it('makes a steady face from the name when nothing is linked', () => {
    if (!fold) {
      throw new Error('no fold');
    }
    expect(speakerPortrait(state, fold, 'Bernat')).toEqual(
      defaultFace('scene_shepherd_fold:Bernat'),
    );
  });

  it('can borrow the face of a person of the world', () => {
    if (!fold) {
      throw new Error('no fold');
    }
    const person = { map: 'map_riudarenes_market', person: 'person_shepherd' };
    const linked = { ...fold, faces: { Bernat: { person } } };
    const shepherd = personOn(state, person.map, person.person);
    if (!shepherd) {
      throw new Error('no shepherd');
    }
    expect(speakerPortrait(state, linked, 'Bernat')).toEqual(personPortrait(shepherd));
    expect(sceneFits(state, linked)).toBe(true);
  });

  it('refuses faces for speakers or people that are not there', () => {
    if (!fold) {
      throw new Error('no fold');
    }
    const nobody = { person: { map: 'map_riudarenes_market', person: 'person_ghost' } };
    expect(sceneFits(state, { ...fold, faces: { Bernat: nobody } })).toBe(false);
    expect(sceneFits(state, { ...fold, faces: { Ningú: { vendor: 'x' } } })).toBe(false);
  });
});

describe('a speaker’s name plate shows their group (answer 923 A)', () => {
  const person = { map: 'map_riudarenes_market', person: 'person_order_agent' };

  it('reads the group from the speaker’s face, and the village otherwise', () => {
    if (!fold) {
      throw new Error('no fold');
    }
    const linked = { ...fold, faces: { Bernat: { person, group: 'order' as const } } };
    expect(speakerGroup(linked, 'Bernat')).toBe('order');
    expect(speakerGroup(fold, 'Bernat')).toBeNull();
    expect(sceneFits(state, linked)).toBe(true);
  });

  it('refuses a group that is not one of the three', () => {
    expect(isSceneFace({ person, group: 'balance' })).toBe(true);
    expect(isSceneFace({ person, group: 'guild' })).toBe(false);
  });
});
