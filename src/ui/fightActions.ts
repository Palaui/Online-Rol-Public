import { text } from '../content/text/texts.ts';
import { rollCheck } from '../core/dice/dice.ts';
import { armedChoice, travelsWithSkill, wantedChoice } from '../core/fight/armed.ts';
import { type Hit, precisionOf, resolveSkill, type SkillOutcome } from '../core/fight/attack.ts';
import {
  type AttackChoice,
  roundsToWait,
  type Weaponry,
  weaponryOf,
} from '../core/fight/attackChoices.ts';
import { planTurn } from '../core/fight/bot.ts';
import {
  beingOfFighter,
  currentFighter,
  type Fight,
  type Fighter,
  fighterAt,
  fighterHealth,
  fightResult,
  isHidden,
  WAITING_FOR_INITIATIVE,
} from '../core/fight/fight.ts';
import { partySees } from '../core/fight/partySight.ts';
import { exploringBeside } from '../core/fight/reach.ts';
import { usesLeft } from '../core/fight/uses.ts';
import { wardrobeAt, wardrobeBeside } from '../core/home/bedrooms.ts';
import { homeLevel } from '../core/home/homeLevels.ts';
import { isWorkRoom, stationHere } from '../core/home/works.ts';
import type { Tile } from '../core/map/battleMap.ts';
import type { Brush } from '../core/map/brush.ts';
import { peopleAbout } from '../core/map/hours.ts';
import { secretAt } from '../core/map/secrets.ts';
import { initiativeFaces, turnSpots } from '../core/online/machine.ts';
import { GIVER_REACH, giverWithin } from '../core/quests/quests.ts';
import { keeperWithin } from '../core/state/arena.ts';
import { canUseDevice } from '../core/state/fightDevices.ts';
import { exitUsable, usable } from '../core/state/fightPlaces.ts';
import type { GameState } from '../core/state/gameState.ts';
import { droppable } from '../core/state/hanging.ts';
import { actsFor, directs } from '../core/state/playMode.ts';
import { actingFighter, peaceful, roams } from '../core/state/roam.ts';
import { vendorWithin } from '../core/state/shops.ts';
import type { Store } from '../core/state/store.ts';
import { disarmable, shootable } from '../core/state/traps.ts';
import { innkeeperWithin } from '../core/world/tavernWait.ts';
import { VEIN_HOME, veinAnchors } from '../core/world/vein.ts';
import { openArena } from './arenaPanel.ts';
import { openBedroom } from './bedroomPanel.ts';
import { openDialogue } from './dialogue.ts';
import { textButton } from './dom.ts';
import { openGarden } from './gardenPanel.ts';
import { openGuildBoard } from './guildBoard.ts';
import { rationOption, rumourOption, sleepOption, waitOptions } from './innkeeperOptions.ts';
import { openJewellery } from './jewelleryPanel.ts';
import { partLabel, rollText } from './rollText.ts';
import { whenRolled } from './serverRoll.ts';
import { openServices, personServes } from './servicePanel.ts';
import { openShop } from './shopPanel.ts';
import { openTileInfo } from './tileInfo.ts';
import { openAnchorPicker } from './veinCards.ts';
import { openWorkTable } from './workTable.ts';

const BOT_PAUSE_MILLISECONDS = 700;
const BOT_MOVE_PAUSE_MILLISECONDS = 600;
const playingBots = new WeakSet<Store>();

export function endTurn(store: Store): void {
  store.dispatch({ type: 'endTurn', spots: turnSpots(store.getState(), Math.random) });
}

export function rollInitiative(store: Store, fight: Fight): void {
  const faces = initiativeFaces(store.getState(), fight, Math.random);
  store.dispatch({
    type: 'rollInitiative',
    faces,
    at: Date.now(),
    reason: text('initiative_reason'),
  });
}

function hitLine(hit: Hit, name: string, weaponry: Weaponry, left: number): string {
  switch (weaponry.skill.effect) {
    case 'heal':
      return text('fight_heal_line', { name, amount: hit.healing });
    case 'revive':
      return text('fight_revive_line', { name, amount: hit.healing });
    case 'swap':
      return text('fight_swap_line', { name });
    case 'mark':
    case 'taunt':
      return hit.hit
        ? text(`fight_${weaponry.skill.effect}_line`, { name })
        : text('fight_attack_miss', { name });
    case 'push':
    case 'pull':
      return hit.hit
        ? text(`fight_${weaponry.skill.effect}_line`, { name })
        : text('fight_attack_miss', { name });
    default: {
      const against =
        hit.armourClass === undefined ? null : `${partLabel('armourClass')} ${hit.armourClass}`;
      if (!against) {
        return hit.hit
          ? text('fight_attack_hit', { name, damage: hit.damage })
          : text('fight_attack_miss', { name });
      }
      const blow = {
        name,
        against,
        power: hit.power ?? hit.damage,
        resisted: hit.resisted ?? 0,
        damage: hit.damage,
        left,
      };
      if (!hit.hit) {
        return text('fight_attack_miss_detail', { name, against });
      }
      return hit.damage > left
        ? text('fight_attack_hit_overkill', blow)
        : text('fight_attack_hit_detail', blow);
    }
  }
}

export function outcomeLines(
  outcome: SkillOutcome,
  weaponry: Weaponry,
  face: number,
  precision = 0,
  leftOf: (fighter: string) => number = () => Number.POSITIVE_INFINITY,
): string[] {
  const { effect, distance } = weaponry.skill;
  if (effect === 'dash') {
    return [text('fight_dash_line', { value: distance })];
  }
  if (effect === 'jump' || effect === 'teleport') {
    return [text(`fight_${effect}_line`)];
  }
  if (effect === 'flare') {
    return [text('fight_flare_line'), ...outcome.targets.map((each) => each.name)];
  }
  if (effect === 'charge' && outcome.hits.length === 0) {
    return [text(outcome.stunsUser ? 'fight_charge_wall_line' : 'fight_charge_line')];
  }
  const lines = outcome.hits.map((hit) =>
    hitLine(
      hit,
      outcome.targets.find((each) => each.id === hit.fighter)?.name ?? '',
      weaponry,
      leftOf(hit.fighter),
    ),
  );
  const roll = rollText({
    spec: { count: 1, sides: 20, modifier: precision },
    faces: [face],
    parts: precision === 0 ? [] : [{ key: 'armourClassReduction', value: precision }],
  });
  return outcome.rolled ? [roll, ...lines] : lines;
}

function performAttack(store: Store, brush: Brush, choice: AttackChoice, target: Tile): boolean {
  const state = store.getState();
  const fight = state.fight;
  const map = fight && state.maps[fight.map];
  const current = fight && actingFighter(state, fight, brush.get().roamLeader);
  const being = current && beingOfFighter(state, current);
  const weaponry = being && weaponryOf(state, being, choice);
  const ownTurn = Boolean(fight && current && actsFor(state, fight, current));
  if (!fight || !map || !current || !weaponry || current.acted || !ownTurn) {
    return false;
  }
  if (roundsToWait(fight, current, weaponry) > 0 || usesLeft(state, current, weaponry) === 0) {
    return false;
  }
  const face = rollCheck(Math.random);
  if (shootable(state, fight, map, current, target, weaponry.range)) {
    store.dispatch({
      type: 'attack',
      fighter: current.id,
      choice,
      target,
      face,
      at: Date.now(),
      reason: text('trap_shot_reason'),
    });
    brush.set({ lastAttack: text('trap_shot', { name: current.name }) });
    return true;
  }
  if (droppable(state, fight, map, current, target, weaponry.range)) {
    store.dispatch({
      type: 'attack',
      fighter: current.id,
      choice,
      target,
      face,
      at: Date.now(),
      reason: text('fight_drop_reason'),
    });
    brush.set({ lastAttack: text('fight_dropped', { name: current.name }) });
    return true;
  }
  const outcome = resolveSkill(state, fight, map, current, target, weaponry, face);
  if (!outcome) {
    return false;
  }
  const attackName = weaponry.name || text('fight_bare_hands');
  const at = Date.now();
  store.dispatch({
    type: 'attack',
    fighter: current.id,
    choice,
    target,
    face,
    at,
    reason: text('fight_attack_reason', {
      attack: attackName,
      targets: outcome.targets.map((each) => each.name).join(', '),
    }),
  });
  whenRolled(store, at, (roll) => {
    const rolled = roll.faces[0] ?? face;
    const shown = resolveSkill(state, fight, map, current, target, weaponry, rolled) ?? outcome;
    brush.set({
      lastAttack: [
        current.name,
        attackName,
        ...outcomeLines(shown, weaponry, rolled, precisionOf(state, current, weaponry), (id) => {
          const struck = fight.fighters.find((each) => each.id === id);
          return struck ? fighterHealth(state, struck).current : Number.POSITIVE_INFINITY;
        }),
      ].join(' · '),
      strike: {
        count: brush.get().strike.count + 1,
        from: current.tile,
        targets: shown.rolled ? shown.targets.map((each) => each.tile) : [],
        ranged: weaponry.range > 1 && weaponry.skill.area !== 'around',
        misses: shown.hits.filter((hit) => !hit.hit).map((hit) => hit.fighter),
      },
    });
  });
  return true;
}

export function playBotTurn(store: Store, brush: Brush): void {
  const state = store.getState();
  const fight = state.fight;
  const map = fight && state.maps[fight.map];
  const current = fight && currentFighter(fight);
  if (
    !fight ||
    !map ||
    !current ||
    fight.turn === WAITING_FOR_INITIATIVE ||
    fightResult(state, fight)
  ) {
    return;
  }
  if (playingBots.has(store)) {
    return;
  }
  const plan = planTurn(state, fight, map);
  const attack = () => {
    if (plan.attack === null) {
      return false;
    }
    const being = beingOfFighter(store.getState(), current);
    const weaponry = being && weaponryOf(store.getState(), being, plan.attack.choice);
    if (weaponry) {
      store.dispatch({
        type: 'announceAttack',
        fighter: current.id,
        skillName: weaponry.name || text('fight_bare_hands'),
        target: plan.attack.target,
      });
    }
    return performAttack(store, brush, plan.attack.choice, plan.attack.target);
  };
  const attackedFirst = plan.actsFirst && attack();
  const watched = () => {
    const now = store.getState();
    const moved = now.fight?.fighters.find((each) => each.id === current.id);
    return (
      now.profile === 'master' ||
      partySees(state, fight, current) ||
      (now.fight !== null && moved !== undefined && partySees(now, now.fight, moved))
    );
  };
  const finish = () => {
    if (plan.device) {
      store.dispatch({ type: 'useDevice', fighter: current.id, device: plan.device });
    }
    if (plan.disarm) {
      store.dispatch({ type: 'disarmTrap', fighter: current.id, tile: plan.disarm });
    }
    const attacked = attackedFirst || (!plan.actsFirst && attack());
    if (!attacked && watched()) {
      brush.set({
        lastAttack: text(plan.move ? 'fight_bot_moves' : 'fight_bot_waits', { name: current.name }),
      });
    }
    if (plan.facing) {
      store.dispatch({ type: 'turnFighter', fighter: current.id, facing: plan.facing });
    }
    endTurn(store);
  };
  if (!plan.move) {
    finish();
    return;
  }
  store.dispatch({ type: 'moveFighter', fighter: current.id, to: plan.move, free: false });
  if (!watched()) {
    finish();
    return;
  }
  playingBots.add(store);
  window.setTimeout(() => {
    playingBots.delete(store);
    const now = store.getState().fight;
    if (
      now?.turn === fight.turn &&
      now.round === fight.round &&
      currentFighter(now)?.id === current.id
    ) {
      finish();
    }
  }, BOT_MOVE_PAUSE_MILLISECONDS);
}

export function machinePlaysFoe(
  state: GameState,
  fighter: Fighter,
  online: boolean,
  autoFoes: boolean,
): boolean {
  return (
    fighter.side === 'foes' &&
    state.profile !== 'master' &&
    state.playMode === 'videogame' &&
    (online || autoFoes)
  );
}

export function watchAutoFoes(store: Store, brush: Brush): void {
  let pending: number | undefined;
  const check = () => {
    const state = store.getState();
    const fight = state.fight;
    const current = fight && currentFighter(fight);
    const due =
      brush.get().autoFoes &&
      !playingBots.has(store) &&
      directs(state) &&
      (state.playMode !== 'videogame' || store.seat === undefined) &&
      fight !== null &&
      fight.turn !== WAITING_FOR_INITIATIVE &&
      fightResult(state, fight) === null &&
      current?.side === 'foes';
    if (!due || pending !== undefined) {
      return;
    }
    pending = window.setTimeout(() => {
      pending = undefined;
      const now = store.getState();
      const stillFoe = now.fight && currentFighter(now.fight)?.side === 'foes';
      if (brush.get().autoFoes && stillFoe && now.fight?.turn !== WAITING_FOR_INITIATIVE) {
        playBotTurn(store, brush);
      }
    }, BOT_PAUSE_MILLISECONDS);
  };
  store.subscribe(check);
  brush.subscribe(check);
}

export function useThingAt(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  tile: Tile,
  current: Fighter,
): boolean {
  const state = store.getState();
  const fight = state.fight;
  if (!fight) {
    return false;
  }
  const device = state.maps[fight.map]?.devices?.find(
    (each) => each.tile.x === tile.x && each.tile.y === tile.y,
  );
  if (device && canUseDevice(state, fight, current.id, device.id)) {
    store.dispatch({ type: 'useDevice', fighter: current.id, device: device.id });
    return true;
  }
  const here = peopleAbout(state, state.maps[fight.map]?.people ?? []);
  const giver = here.find((person) => person.tile.x === tile.x && person.tile.y === tile.y);
  if (
    giver &&
    fight.exploring &&
    current.source.kind === 'character' &&
    exploringBeside(state, current.source.id, giver.tile, GIVER_REACH)
  ) {
    store.dispatch({ type: 'talkTo', map: fight.map, person: giver.id });
  }
  if (
    giver &&
    current.source.kind === 'character' &&
    (giverWithin(state, current.source.id, giver.id) ||
      innkeeperWithin(state, current.source.id, giver.id) ||
      ((giver.topics?.length ?? 0) > 0 &&
        exploringBeside(state, current.source.id, giver.tile, GIVER_REACH)))
  ) {
    if (giver.trade === 'board') {
      openGuildBoard(root, store, fight.map, giver.id);
      return true;
    }
    const character = current.source.id;
    const services = personServes(state, character, giver.id)
      ? [
          textButton('text-button', text('quest_offer_services'), () =>
            openServices(root, store, character, giver.id),
          ),
        ]
      : [];
    openDialogue(root, store, fight.map, giver.id, () => [
      ...services,
      ...sleepOption(store, character, giver.id),
      ...waitOptions(store, character, giver.id),
      ...rationOption(store, character, giver.id),
      ...rumourOption(store, character, giver.id),
    ]);
    return true;
  }
  const keeper = here.find(
    (person) =>
      (person.challenges?.length ?? 0) > 0 && person.tile.x === tile.x && person.tile.y === tile.y,
  );
  if (keeper && fight.exploring && current.source.kind === 'character') {
    if (keeperWithin(state, current.source.id, keeper.id)) {
      openArena(root, store, current.source.id, keeper.id);
    } else {
      openTileInfo(root, store, tile);
    }
    return true;
  }
  const helper = here.find(
    (person) =>
      (person.healPrice > 0 || person.unfixes || person.exchanges === true) &&
      person.tile.x === tile.x &&
      person.tile.y === tile.y,
  );
  if (helper && fight.exploring && current.source.kind === 'character') {
    if (personServes(state, current.source.id, helper.id)) {
      openServices(root, store, current.source.id, helper.id);
    } else {
      openTileInfo(root, store, tile);
    }
    return true;
  }
  const seller = state.maps[fight.map]?.vendors.find(
    (vendor) => vendor.tile.x === tile.x && vendor.tile.y === tile.y,
  );
  if (seller && current.source.kind === 'character') {
    if (vendorWithin(state, current.source.id, seller.id)) {
      openShop(root, store, current.source.id, seller.id);
    } else {
      openTileInfo(root, store, tile);
    }
    return true;
  }
  const quiet = here.find((person) => person.tile.x === tile.x && person.tile.y === tile.y);
  if (quiet) {
    openTileInfo(root, store, tile);
    return true;
  }
  const tapped = state.maps[fight.map];
  const wardrobe = tapped ? wardrobeAt(tapped, tile) : null;
  if (
    wardrobe !== null &&
    current.source.kind === 'character' &&
    wardrobeBeside(state, current.source.id) === wardrobe
  ) {
    openBedroom(root, store, wardrobe);
    return true;
  }
  const station = state.maps[fight.map]?.stations?.find(
    (each) => each.tile.x === tile.x && each.tile.y === tile.y,
  );
  if (
    station &&
    current.source.kind === 'character' &&
    homeLevel(state, station.room) > 0 &&
    stationHere(state, current.source.id, station.room)
  ) {
    const who = current.source.id;
    if (station.room === 'garden') {
      openGarden(root, store, who);
    } else if (station.room === 'jewellery') {
      openJewellery(root, store, who);
    } else if (isWorkRoom(station.room)) {
      openWorkTable(root, store, who, station.room);
    }
    return true;
  }
  const exit = exitUsable(state, fight, current, tile);
  if (exit) {
    if (exit.vein && fight.map === VEIN_HOME && veinAnchors(state).length > 1) {
      openAnchorPicker(root, store, current.id, tile);
      return true;
    }
    store.dispatch({ type: 'takeExit', fighter: current.id, tile });
    return true;
  }
  const map = state.maps[fight.map];
  if (map && disarmable(state, fight, map, current, tile)) {
    store.dispatch({ type: 'disarmTrap', fighter: current.id, tile });
    return true;
  }
  if (map && usable(state, fight, map, current, tile)) {
    store.dispatch({ type: 'useSecret', fighter: current.id, tile });
    if (secretAt(map, tile)?.kind === 'book') {
      openTileInfo(root, store, tile);
      return true;
    }
    brush.set({ lastAttack: text('fight_used', { name: current.name }) });
    return true;
  }
  return false;
}

export function tellsOutOfReach(
  roaming: boolean,
  wanted: AttackChoice | null,
  armed: boolean,
  foe: boolean,
): boolean {
  return foe && armed && (!roaming || wanted !== null);
}

let farTapped: string | null = null;

export function fightTileHandler(
  root: HTMLElement,
  store: Store,
  brush: Brush,
): (tile: Tile) => void {
  return (tile) => {
    const state = store.getState();
    const fight = state.fight;
    if (!fight) {
      return;
    }
    const tools = brush.get();
    if (tools.fightMode === 'reveal' && state.profile === 'master') {
      const lurking = fighterAt(state, fight, tile);
      if (lurking && isHidden(lurking)) {
        store.dispatch({ type: 'revealFoe', fighter: lurking.id });
        return;
      }
      const map = state.maps[fight.map];
      const secret = map && secretAt(map, tile);
      const exit = map?.exits.find(
        (each) => each.hidden !== undefined && each.tile.x === tile.x && each.tile.y === tile.y,
      );
      const hidden = secret?.id ?? exit?.id;
      if (map && hidden) {
        store.dispatch({ type: 'revealSecret', map: map.id, secret: hidden });
      }
      return;
    }
    if (tools.fightMode === 'place' && state.profile === 'master') {
      if (tools.placing === null) {
        brush.set({ placing: fighterAt(state, fight, tile)?.id ?? null });
        return;
      }
      store.dispatch({ type: 'moveFighter', fighter: tools.placing, to: tile, free: true });
      brush.set({ placing: null });
      return;
    }
    const roaming = roams(state, fight);
    const current = actingFighter(state, fight, tools.roamLeader);
    const acting =
      current !== undefined &&
      actsFor(state, fight, current) &&
      !machinePlaysFoe(state, current, store.seat !== undefined, tools.autoFoes);
    if (!current || !acting) {
      openTileInfo(root, store, tile);
      return;
    }
    if (useThingAt(root, store, brush, tile, current)) {
      return;
    }
    const map = state.maps[fight.map];
    const being = beingOfFighter(state, current);
    const armed =
      !(roaming && peaceful(state, fight)) &&
      being &&
      armedChoice(state, fight, current, being, wantedChoice(tools, current));
    if (being && armed && performAttack(store, brush, armed, tile)) {
      const weaponry = weaponryOf(state, being, armed);
      if (weaponry && travelsWithSkill(weaponry)) {
        brush.set({ armedFor: null });
      }
      return;
    }
    const occupied = fighterAt(state, fight, tile);
    const foe = occupied !== undefined && occupied.side !== current.side && !isHidden(occupied);
    if (
      occupied &&
      tellsOutOfReach(roaming, wantedChoice(tools, current), Boolean(armed), foe) &&
      farTapped !== occupied.id
    ) {
      farTapped = occupied.id;
      brush.set({ lastAttack: text('fight_out_of_reach') });
      return;
    }
    farTapped = null;
    if (occupied && occupied.id !== current.id) {
      openTileInfo(root, store, tile);
      return;
    }
    if (map && secretAt(map, tile)?.kind === 'mark') {
      store.dispatch({ type: 'readMark', fighter: current.id, tile });
    }
    openTileInfo(root, store, tile);
  };
}
