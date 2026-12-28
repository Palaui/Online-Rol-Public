import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  type CharacterLook,
  faceOptions,
  lookOf,
  stylesFor,
} from '../../../src/core/character/look.ts';
import {
  FREE_PARTS,
  PERSON_PARTS,
  type PersonFace,
  type PersonPart,
  startingFace,
} from '../../../src/core/character/portrait.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

function nil(state: GameState) {
  const character = state.characters[SAMPLE_CHARACTER];
  if (!character) {
    throw new Error('missing Nil');
  }
  return character;
}

function wearing(state: GameState, change: Partial<PersonFace>): CharacterLook {
  return { ...lookOf(nil(state)), portrait: { ...startingFace('Nil'), ...change } };
}

const restyle = (state: GameState, look: CharacterLook) =>
  reduce(state, { type: 'setLook', character: SAMPLE_CHARACTER, name: 'Nil', look });

const asMaster = (state: GameState): GameState => ({ ...state, profile: 'master' });
const asPlayer = (state: GameState): GameState => ({ ...state, profile: 'player' });

describe('a few looks to start with (Screens 2.6)', () => {
  it('starts every character with four icons, four colours and a few parts of each kind', () => {
    const state = sampleCampaign();
    expect(stylesFor(state, nil(state), 'icon')).toEqual(['circle', 'shield', 'sword', 'bow']);
    expect(stylesFor(state, nil(state), 'colour')).toEqual(['gold', 'red', 'green', 'blue']);
    expect(faceOptions(state, nil(state), 'hair')).toEqual(['bald', 'short', 'long', 'ponytail']);
    expect(faceOptions(state, nil(state), 'skin')).not.toContain('green');
    expect(faceOptions(state, nil(state), 'headwear')).toEqual(['none', 'hood']);
  });

  it('gives a new character a face made only of free parts', () => {
    for (const name of ['Nil', 'Greta', 'Lluc', 'Pau', 'Laia', 'Biel', 'Quim', 'Aina']) {
      const face = startingFace(name);
      for (const part of Object.keys(PERSON_PARTS) as PersonPart[]) {
        expect(FREE_PARTS[part]).toContain(face[part]);
      }
    }
  });

  it('refuses a locked part until the character owns it', () => {
    const state = sampleCampaign();
    const crested = wearing(state, { hair: 'mohawk' });
    expect(restyle(state, crested)).toBe(state);
    const given = asPlayer(
      reduce(asMaster(state), {
        type: 'grantLook',
        character: SAMPLE_CHARACTER,
        look: 'look_face_mohawk',
        owned: true,
      }),
    );
    expect(faceOptions(given, nil(given), 'hair')).toContain('mohawk');
    expect(lookOf(nil(restyle(given, crested))).portrait).toEqual(crested.portrait);
  });

  it('keeps what a character already wears, and takes a look back off when it is taken', () => {
    const state = sampleCampaign();
    const crowned = wearing(state, { headwear: 'crown' });
    const worn: GameState = {
      ...state,
      characters: { ...state.characters, [SAMPLE_CHARACTER]: { ...nil(state), look: crowned } },
    };
    const recoloured = restyle(worn, { ...crowned, colour: 'red' });
    expect(lookOf(nil(recoloured)).portrait).toEqual(crowned.portrait);
    const crested = asMaster({
      ...worn,
      characters: {
        ...worn.characters,
        [SAMPLE_CHARACTER]: {
          ...nil(worn),
          owned: ['look_face_mohawk'],
          look: wearing(worn, { hair: 'mohawk' }),
        },
      },
    });
    const taken = reduce(crested, {
      type: 'grantLook',
      character: SAMPLE_CHARACTER,
      look: 'look_face_mohawk',
      owned: false,
    });
    const hair = lookOf(nil(taken)).portrait;
    expect(hair?.kind === 'person' && hair.hair).toBe(startingFace('Nil').hair);
  });
});
