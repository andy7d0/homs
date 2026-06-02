import { get as getKV, set as setKV, del as delKV } from 'idb-keyval';
import { customStore, getPeerCode, broadcast } from 'azlib/common.mjs';

// хранилище активной игры мастера (peerCode-scoped, через customStore())
// значение: { gameId, gameType, savedAt }

const KEY = 'master-active-game';
const EVENT = 'master-active-game';

export async function getMasterActiveGame() {
	const peer = getPeerCode();
	if (!peer) return null;
	return await getKV(KEY, await customStore()) ?? null;
}

export async function setMasterActiveGame(gameId, gameType) {
	const peer = getPeerCode();
	if (!peer) return;
	const value = { gameId, gameType, savedAt: Date.now() };
	await setKV(KEY, value, await customStore());
	broadcast(EVENT, value);
}

export async function clearMasterActiveGame() {
	const peer = getPeerCode();
	if (!peer) return;
	await delKV(KEY, await customStore());
	broadcast(EVENT, null);
}
