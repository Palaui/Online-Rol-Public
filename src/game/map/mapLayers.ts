import type Phaser from 'phaser';
import { text } from '../../content/text/texts.ts';
import { isShielded } from '../../core/fight/boss.ts';
import { type Fight, fighterSize, isDown } from '../../core/fight/fight.ts';
import { partySees, partySight } from '../../core/fight/partySight.ts';
import { placedFight } from '../../core/fight/placedFight.ts';
import type { BattleMap } from '../../core/map/battleMap.ts';
import type { BrushState } from '../../core/map/brush.ts';
import { isFoggy } from '../../core/map/fog.ts';
import { peopleAbout } from '../../core/map/hours.ts';
import { foundBy, PARTY } from '../../core/map/secrets.ts';
import { questMark } from '../../core/quests/quests.ts';
import type { GameState } from '../../core/state/gameState.ts';
import { actingFighter } from '../../core/state/roam.ts';
import { exitLocked } from '../../core/world/exitLocks.ts';
import type { ArtLoader } from './ArtLoader.ts';
import { BakedTerrain } from './BakedTerrain.ts';
import { paintBedroomPlates } from './bedroomPlates.ts';
import { paintDevices, paintShields, paintWarnings } from './devicePainter.ts';
import { exitLabel, exitLabelRow } from './exitLabels.ts';
import { paintExits } from './exitPainter.ts';
import { FighterTokens } from './FighterTokens.ts';
import { FlickerLights } from './FlickerLights.ts';
import { FloorsBelow } from './FloorsBelow.ts';
import type { ScreenArea } from './fogPainter.ts';
import { paintFog } from './fogPainter.ts';
import { Joystick, type MapSteering } from './Joystick.ts';
import { MapMotes } from './MapMotes.ts';
import { NameLabels, shortName } from './nameLabels.ts';
import { paintNight } from './nightShade.ts';
import { personBadges } from './personBadges.ts';
import { paintPeople } from './personPainter.ts';
import { paintRestRoom, restRoomMark } from './restRoomPainter.ts';
import { SecretArt } from './SecretArt.ts';
import { ScorchArt } from './scorchPainter.ts';
import { paintHiddenMark } from './secretPainter.ts';
import type { TileLayout } from './terrainPainter.ts';
import { paintVendors } from './vendorPainter.ts';
import { WaterEffects } from './WaterEffects.ts';
import { WeatherLayer } from './WeatherLayer.ts';

const SMALLEST_NAMED_TILE = 22;

const BELOW_DEPTH = -1;
const TERRAIN_DEPTH = 0;
const WATER_DEPTH = 1;
const NIGHT_DEPTH = 1.4;
const FLICKER_DEPTH = 1.45;
const MOTE_DEPTH = 1.47;
const MARKS_DEPTH = 1.5;
const SCORCH_DEPTH = 1.6;
const GLOW_DEPTH = 1.85;
const SECRET_DEPTH = 1.9;
const STANDING_DEPTH = 2;
const NAME_DEPTH = 3;
const FOG_DEPTH = 4;
const STICK_DEPTH = 20;
const WEATHER_DEPTH = 15;

export interface Layers {
  readonly terrain: BakedTerrain;
  readonly below: FloorsBelow;
  readonly water: Phaser.GameObjects.Graphics;
  readonly waterEffects: WaterEffects;
  readonly flicker: FlickerLights;
  readonly motes: MapMotes;
  readonly secretArt: SecretArt;
  readonly glows: Phaser.GameObjects.Graphics;
  readonly marks: Phaser.GameObjects.Graphics;
  readonly graphics: Phaser.GameObjects.Graphics;
  readonly fog: Phaser.GameObjects.Graphics;
  readonly night: Phaser.GameObjects.Graphics;
  readonly names: NameLabels;
  readonly tokens: FighterTokens;
  readonly placedTokens: FighterTokens;
  readonly stick: Joystick;
  readonly scorch: ScorchArt;
  readonly weather: WeatherLayer;
}

export interface Sight {
  readonly state: GameState;
  readonly map: BattleMap;
  readonly fight: Fight | undefined;
  readonly brush: BrushState;
  readonly layout: TileLayout;
  readonly isMaster: boolean;
  readonly viewer: string | null;
}

export function createLayers(
  scene: Phaser.Scene,
  art: ArtLoader,
  scratch: Phaser.GameObjects.Graphics,
  steer: MapSteering,
): Layers {
  const terrain = new BakedTerrain(scene, TERRAIN_DEPTH, scratch, art);
  const below = new FloorsBelow(scene, BELOW_DEPTH, scratch, art);
  const water = scene.add.graphics().setDepth(WATER_DEPTH);
  return {
    terrain,
    below,
    water,
    waterEffects: new WaterEffects(scene, WATER_DEPTH),
    flicker: new FlickerLights(scene, FLICKER_DEPTH),
    motes: new MapMotes(scene, MOTE_DEPTH),
    secretArt: new SecretArt(scene, SECRET_DEPTH),
    glows: scene.add.graphics().setDepth(GLOW_DEPTH),
    marks: scene.add.graphics().setDepth(MARKS_DEPTH),
    graphics: scene.add.graphics().setDepth(STANDING_DEPTH),
    fog: scene.add.graphics().setDepth(FOG_DEPTH),
    night: scene.add.graphics().setDepth(NIGHT_DEPTH),
    stick: new Joystick(scene, STICK_DEPTH, steer),
    names: new NameLabels(scene, NAME_DEPTH),
    tokens: new FighterTokens(scene),
    placedTokens: new FighterTokens(scene),
    scorch: new ScorchArt(scene, SCORCH_DEPTH, art),
    weather: new WeatherLayer(scene, WEATHER_DEPTH),
  };
}

export function clearLayers(layers: Layers): void {
  layers.tokens.clear();
  layers.placedTokens.clear();
  layers.fog.clear();
  layers.night.clear();
  layers.terrain.clear();
  layers.below.hide();
  layers.secretArt.begin();
  layers.secretArt.end();
  layers.waterEffects.show(null, '');
  layers.flicker.show(null, '', 0);
  layers.motes.show(null, '', 0);
  layers.water.clear();
  layers.names.dropUnused();
  layers.scorch.draw(undefined, { size: 1, left: 0, top: 0 });
  layers.weather.set(null);
}

export function drawStanding(layers: Layers, sight: Sight): void {
  const { state, map, fight, brush, layout, isMaster, viewer } = sight;
  const { graphics } = layers;
  const { size, left, top } = layout;
  paintVendors(
    graphics,
    map.vendors,
    layout,
    !fight && brush.tool === 'vendors' ? brush.vendor : null,
  );
  if (map.rest) {
    paintRestRoom(graphics, map.rest, layout);
  }
  paintDevices(graphics, map.devices ?? [], layout, fight?.used ?? []);
  if (fight && !fight.exploring) {
    paintWarnings(
      graphics,
      (fight.warnings ?? []).flatMap((warning) => warning.tiles),
      layout,
    );
    paintShields(
      graphics,
      fight.fighters
        .filter((fighter) => !isDown(state, fighter) && isShielded(state, fight, fighter))
        .map((fighter) => ({ tile: fighter.tile, size: fighterSize(fighter) })),
      layout,
    );
  }
  const people = fight ? peopleAbout(state, map.people) : map.people;
  paintPeople(
    graphics,
    people,
    layout,
    !fight && brush.tool === 'people' ? brush.person : null,
    (person) => personBadges(person, questMark(state, map.id, person.id)),
  );
  for (const standing of size >= SMALLEST_NAMED_TILE ? [...people, ...map.vendors] : []) {
    layers.names.show(
      standing.id,
      shortName(standing.name),
      left + (standing.tile.x + 0.5) * size,
      top + (standing.tile.y + 0.86) * size,
      size,
    );
  }
  if (map.rest && size >= SMALLEST_NAMED_TILE) {
    const { label } = restRoomMark(map.rest, layout);
    layers.names.show('rest_room', text('rest_room_label'), label.x, label.y, size);
  }
  for (const exit of size >= SMALLEST_NAMED_TILE ? map.exits : []) {
    const label =
      exit.hidden === undefined || foundBy(map, exit.id, viewer)
        ? exitLabel(state.maps, exit)
        : null;
    if (label) {
      layers.names.show(
        exit.id,
        label,
        left + (exit.tile.x + 0.5) * size,
        top + exitLabelRow(exit) * size,
        size,
      );
    }
  }
  paintBedroomPlates(graphics, layers.names, state, map, layout, size >= SMALLEST_NAMED_TILE);
  layers.names.dropUnused();
  paintExits(
    graphics,
    map.exits.filter((exit) => exit.hidden === undefined || foundBy(map, exit.id, viewer)),
    layout,
    !fight && brush.tool === 'exits' ? brush.exit : null,
    new Set(map.exits.filter((exit) => exitLocked(state, exit)).map((exit) => exit.id)),
  );
  if (!isMaster) {
    return;
  }
  for (const exit of map.exits) {
    if (exit.hidden !== undefined && !foundBy(map, exit.id, PARTY)) {
      paintHiddenMark(
        graphics,
        left + (exit.tile.x + 0.5) * size,
        top + (exit.tile.y + 0.5) * size,
        size,
        false,
      );
    }
  }
}

export function drawCover(layers: Layers, sight: Sight, area: ScreenArea, staged?: Fight): void {
  const { state, map, fight, brush, layout, isMaster } = sight;
  paintNight(layers.night, map, layout, state.journey.time);
  const fogged = fight !== undefined && !isMaster && isFoggy(map);
  paintFog(layers.fog, map, layout, fogged && fight ? partySight(state, fight) : null, area);
  if (fight) {
    layers.tokens.sync(
      state,
      fight,
      layout,
      actingFighter(state, fight, brush.roamLeader)?.id ?? null,
      brush.placing,
      fogged ? (fighter) => !partySees(state, fight, fighter) : undefined,
    );
    layers.tokens.showStrike(brush.strike, text('fight_miss_popup'), layout);
    layers.placedTokens.clear();
  } else {
    layers.tokens.clear();
    layers.placedTokens.sync(state, staged ?? placedFight(state, map), layout, null, null);
  }
}
