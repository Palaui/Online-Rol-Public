import { isWaiting } from '../character/creation.ts';
import { personOn } from '../map/people.ts';
import { runningStep } from '../scenes/scenes.ts';
import type { Action } from '../state/actions.ts';
import { characterName } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { type Line, line } from './logLine.ts';

function sceneName(state: GameState): string {
  const run = state.sceneRun;
  const place = run ? state.scenes[run.scene]?.place : undefined;
  return place ? (state.places[place]?.name ?? '') : '';
}

export function tableLines(before: GameState, after: GameState, action: Action): Line[] | null {
  switch (action.type) {
    case 'roll': {
      const total =
        action.roll.faces.reduce((sum, face) => sum + face, 0) + (action.roll.spec.modifier ?? 0);
      return after === before
        ? []
        : [line('rolled', { who: action.roll.who, reason: action.roll.reason, total })];
    }
    case 'talkTo': {
      const person = personOn(after, action.map, action.person);
      return person && person.trade !== 'board' && after !== before
        ? [line('talked', { person: person.name })]
        : [];
    }
    case 'startScene': {
      return after.sceneRun && !before.sceneRun
        ? [line('scene_started', { name: sceneName(after) })]
        : [];
    }
    case 'sceneVote': {
      const option = runningStep(before)?.options?.find((each) => each.id === action.option);
      const who = action.character ? characterName(after, action.character) : '';
      return option && after !== before ? [line('scene_voted', { who, option: option.text })] : [];
    }
    case 'sceneRoll': {
      const who = action.character ? characterName(after, action.character) : '';
      return after !== before ? [line('scene_rolled', { who, value: action.roll })] : [];
    }
    case 'leaveScene':
      return before.sceneRun ? [line('scene_left', { name: sceneName(before) })] : [];
    case 'askRoll': {
      const asked = after.rollRequests.find((each) => each.id === action.id);
      return asked && after !== before
        ? [
            line('roll_asked', {
              who: asked.characters.map((id) => characterName(after, id)).join(', '),
              what: asked.stat ?? '',
            }),
          ]
        : [];
    }
    case 'answerRoll': {
      const request = after.rollRequests.find((each) => each.id === action.request);
      const result = request?.results[action.character];
      if (!request || !result || after === before) {
        return [];
      }
      const outcome =
        request.difficulty === null ? '' : result.total >= request.difficulty ? 'pass' : 'fail';
      return [
        line(
          'roll_answered',
          {
            who: characterName(after, action.character),
            what: request.stat ?? '',
            face: result.face,
            bonus:
              result.total === result.face
                ? ''
                : result.total > result.face
                  ? ` + ${result.total - result.face}`
                  : ` − ${result.face - result.total}`,
            total: result.total,
            difficulty: request.difficulty ?? '',
            outcome,
          },
          request.secret ? { secret: true } : {},
        ),
      ];
    }
    case 'sayNow': {
      const person = personOn(after, action.map, action.person);
      return person && after !== before && action.line.trim()
        ? [line('said', { who: person.name, words: action.line.trim() })]
        : [];
    }
    case 'sendNote':
      return after !== before
        ? [line('note_sent', { who: action.to.map((id) => characterName(after, id)).join(', ') })]
        : [];
    case 'openDecision': {
      const decision = after.decisions[action.decision];
      return decision?.status === 'open' && before.decisions[action.decision]?.status !== 'open'
        ? [line('decision_open', { question: decision.question })]
        : [];
    }
    case 'closeDecision': {
      const decision = after.decisions[action.decision];
      const option = decision?.options.find((each) => each.id === decision.chosen);
      return decision?.status === 'closed' && option && before !== after
        ? [line('decision_closed', { question: decision.question, option: option.text })]
        : [];
    }
    case 'finishCreation':
      return isWaiting(after.characters[action.character])
        ? [line('character_ready', { who: characterName(after, action.character) })]
        : [];
    case 'admitCharacter':
    case 'admitEveryone':
      return Object.values(before.characters)
        .filter((character) => isWaiting(character) && !isWaiting(after.characters[character.id]))
        .map((character) => line('character_admitted', { who: character.name }));

    default:
      return null;
  }
}
