import { text } from '../content/text/texts.ts';
import { mayTakeOut, pieceAt } from '../core/character/slots.ts';
import { copiesToMerge, mergeCost } from '../core/gems/gems.ts';
import {
  type MergeProblem,
  type MergeSpot,
  madePiece,
  mergedOf,
  mergePlan,
  needsRoll,
  spotKey,
} from '../core/gems/merging.ts';
import { rollDie } from '../core/loot/loot.ts';
import type { Character, GameState, Piece } from '../core/state/gameState.ts';
import { jewellerNear, rentPrice } from '../core/state/jewellers.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { openViewCard } from './pieceCard.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

function pieceIn(character: Character, spot: MergeSpot): Piece | null {
  return pieceAt(character, { ...spot, character: character.id }) ?? null;
}

function problemText(
  state: GameState,
  character: Character,
  spots: readonly MergeSpot[],
  problem: MergeProblem,
): string {
  const first = spots[0] && pieceIn(character, spots[0]);
  const copies =
    first?.kind === 'gem'
      ? copiesToMerge(state.gems[first.gem])
      : first?.kind === 'weapon'
        ? copiesToMerge(state.weapons[first.weapon])
        : 0;
  switch (problem) {
    case 'pick_gems':
      return text('merge_pick');
    case 'not_same_gem':
      return text('merge_not_same');
    case 'no_evolution':
      return text('merge_no_evolution');
    case 'wrong_count':
      return text('merge_wrong_count', { value: copies });
    case 'no_device':
      return text('merge_no_device', { value: copies });
  }
}

function equippedSpots(character: Character): MergeSpot[] {
  return [
    ...character.passives.map((_, index): MergeSpot => ({ area: 'passives', index })),
    ...character.weapons.flatMap((weapon, index): MergeSpot[] => [
      { area: 'weapons', index },
      ...(weapon?.gems ?? []).map(
        (_, gemIndex): MergeSpot => ({ area: 'weaponGems', index, gemIndex }),
      ),
    ]),
  ];
}

export function openMergePanel(
  root: HTMLElement,
  store: Store,
  characterId: string,
  preselected: readonly MergeSpot[] = [],
): void {
  const state = store.getState();
  const character = state.characters[characterId];
  if (!character) {
    return;
  }
  let chosen: MergeSpot[] = [...preselected];
  const goldsmith = jewellerNear(state, characterId);
  const rentable = (spots: readonly MergeSpot[]) => {
    const spot = spots[0];
    const piece = spot ? pieceIn(character, spot) : undefined;
    return mergeCost(mergedOf(state, piece)?.piece.rarity ?? -1);
  };
  const planFor = (spots: readonly MergeSpot[]) => {
    const plan = mergePlan(state, character, spots);
    const copies = rentable(spots);
    if (plan !== 'no_device' || !goldsmith || copies === null) {
      return { plan, rent: null };
    }
    const rented = mergePlan({ ...state, devices: [...state.devices, copies] }, character, spots);
    return typeof rented === 'object'
      ? { plan: rented, rent: { name: goldsmith.name, copies, price: rentPrice(copies) ?? 0 } }
      : { plan, rent: null };
  };
  const panel = openPanel(
    root,
    text('merge_title'),
    () => {
      const plan = mergePlan(store.getState(), character, chosen);
      store.dispatch({
        type: 'merge',
        character: characterId,
        slots: chosen,
        ...(goldsmith ? { rent: goldsmith.id } : {}),
        face: rollDie(Math.random),
        at: Date.now(),
        reason:
          typeof plan === 'object'
            ? text('merge_reason', { name: plan.merging.piece.name })
            : text('merge'),
      });
    },
    undefined,
    text('merge'),
  );
  const result = element('p', 'merge__result');
  const refresh = () => {
    const { plan, rent } = planFor(chosen);
    if (typeof plan === 'object') {
      const [first] = plan.outcomes;
      if (!first) {
        return;
      }
      result.textContent = needsRoll(plan)
        ? text('merge_outcomes', {
            outcomes: plan.outcomes
              .map((outcome) =>
                text('evolution_outcome', {
                  name: outcome.into.piece.name,
                  from: outcome.from,
                  to: outcome.to,
                }),
              )
              .join(', '),
          })
        : text('merge_result', { name: first.into.piece.name });
      if (rent) {
        result.textContent += ` ${text(rent.price === 0 ? 'merge_rent_free' : 'merge_rent', { name: rent.name, value: rent.copies, price: rent.price })}`;
      }
      result.style.color = rarityColor(first.into.piece.rarity);
      const made = describePiece(state, madePiece(first.into));
      panel.say(made ? pieceIcon(made) : '', []);
      return;
    }
    result.textContent = '';
    panel.say('', [problemText(state, character, chosen, plan)]);
  };
  const isChosen = (spot: MergeSpot) => chosen.some((each) => spotKey(each) === spotKey(spot));
  const slotFor = (spot: MergeSpot) => {
    const piece = pieceIn(character, spot);
    const view = piece && describePiece(state, piece);
    const ref = { ...spot, character: characterId };
    const usable =
      (piece?.kind === 'gem' || piece?.kind === 'weapon') && mayTakeOut(state, ref, piece);
    const size = spot.area === 'weaponGems' ? ' slot--small' : '';
    const slot = button(
      `slot slot--bank${size}${piece ? '' : ' slot--empty'}${usable ? '' : ' slot--idle'}`,
      text('merge_select', { name: view?.name ?? '' }),
      () => {
        chosen = isChosen(spot)
          ? chosen.filter((each) => spotKey(each) !== spotKey(spot))
          : [...chosen, spot];
        slot.classList.toggle('slot--chosen', isChosen(spot));
        refresh();
      },
    );
    slot.disabled = !usable;
    slot.classList.toggle('slot--chosen', isChosen(spot));
    if (view) {
      slot.style.setProperty('--rarity', rarityColor(view.rarity));
      slot.innerHTML = pieceIcon(view);
    }
    return slot;
  };
  const bankSpots = character.bank.map((_, index): MergeSpot => ({ area: 'bank', index }));
  panel.body.append(
    element('h3', '', [text('area_bank')]),
    element('div', 'bank__grid', bankSpots.map(slotFor)),
    element('h3', '', [text('merge_equipped')]),
    element('div', 'bank__grid', equippedSpots(character).map(slotFor)),
    result,
  );
  refresh();
}

export function openDeviceCard(
  root: HTMLElement,
  store: Store,
  characterId: string,
  copies: number,
): void {
  const view = describePiece(store.getState(), { kind: 'device', copies });
  if (!view) {
    return;
  }
  openViewCard(root, view, (close) => [
    textButton('text-button text-button--primary', text('merge'), () => {
      close();
      openMergePanel(root, store, characterId);
    }),
  ]);
}
