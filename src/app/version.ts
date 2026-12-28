import packageJson from '../../package.json' with { type: 'json' };

const GAME_PHASE = packageJson.phase;

const GAME_VERSION = packageJson.version;

export const VERSION_LABEL = `${GAME_PHASE} ${GAME_VERSION}`;
