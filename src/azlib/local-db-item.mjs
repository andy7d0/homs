import {produce} from "immer"
import {useState, useEffect, useCallback} from 'react'
import {sha256} from 'js-sha256'

import { get as getKV, set as setKV, update as updateKV} from 'idb-keyval';
import {userStore, ukeyEncode, ukeyDecode, broadcastOthers, subscribe
} from './common.mjs'

let seqVar = Promise.resolve()

// let in_get = false

export function seqGet(key) {
	// console.log(`ask get ${key}`)
	return seqVar = seqVar
			.then(async ()=> getKV(key, await userStore()))
}

export function seqSave(key, enc) {
	// console.log(`ask set ${key}`)
	return seqVar = seqVar
			.then(async ()=> setKV(key, enc, await userStore()));
}

export function syncSave() { return seqVar; }


const localStateKeys = {}
subscribe('localStateChanged', arr => {
	for(const [key,val] of arr) {
		if(localStateKeys[key])
			for(const f of localStateKeys[key]) f({key,val});
	}
})

/*
	где-то надо брать версию для редактирования
	1) это может быть в уже существующем
	2) если редактирование только начинается, 
		надо брать ЛОКАЛЬНУЮ версию
		причем в том же порядке, что и обычные seqGet/Set
*/

export function useLocalState(key, def, {suspend, local}={}) {
	const [item, setItem] = useState()
	const done = item?.key === key;
	useEffect(()=>{
		if(suspend || done) return;
		seqGet(key)
		.then(enc=>
				enc!==undefined && enc!==null ? ukeyDecode(enc)
				: typeof def !== 'function' ?  def
				:                              def(key) 
			)
		.then(val=>setItem({key,val}))
	}, [done, setItem, key, def, suspend])

	const storeData= useCallback(async (key, val)=>{
		if(local) return;
		const prev = await seqGet(key)
		const ver0 = sha256(prev??'')
		const enc = await ukeyEncode(val)
		await seqSave(key, enc)
		await updateKV('changed', 
					c => { 
						c ??= new Map(); 
						c.set(key, {
								ver: c.get(key)?.ver // if there is base version, use it 
									?? ver0 // or prev val is a base version of the changes
								, data: enc
							});
						return c;
					}
					, await userStore())
		broadcastOthers('localStateChanged', [ [key, val] ])
		instantTrottledSync();
	}, [local])

	const storeDataX = useCallback((key,val)=>{
		storeData(key, val)
		return {key,val}
	}, [storeData])

	const produceItem = useCallback(async producer=>{
			setItem(prev=>storeDataX(prev.key, produce(prev.val, producer)))
			await syncSave()
	}, [setItem, storeDataX])

	useEffect(()=>{
		localStateKeys[key] ??= new Set();
		localStateKeys[key].add(setItem)
		return () => localStateKeys[key].delete(setItem) //FIXME: leak keys but it's not important
	}, [key, setItem])

	useEffect(()=>!local ? monitorKey(key) : undefined, [key, local])

	return [done, item?.val, produceItem]
}


const monitoredKeys = {};
const monitorKey = key => { monitoredKeys[key] ??= 0; ++monitoredKeys[key]; console.log(key,'+')
					return () => { if(!--monitoredKeys[key]) delete monitoredKeys[key];  console.log(key,'-') }  
				}

navigator.serviceWorker.addEventListener('message', event =>{
  if(event.data !== 'getMonitoredKeys') return;
  const [port] = event.ports; // Get the port sent by the parent
  if (!port) return;

  // Process and send the response directly through the port
  port.postMessage(Object.keys(monitoredKeys));	
})


async function instantSync() {
	const registration = await navigator.serviceWorker.ready;
	registration.active.postMessage('checkKeys')
}

let ckTimer = null;
async function instantTrottledSync() {
	if(ckTimer) self.clearTimeout(ckTimer)
	ckTimer = self.setTimeout(instantSync, 500);
}


async function requestCheckKeys() {
	instantSync()
	window.setTimeout(requestCheckKeys, 10_000) //PROD: 1min
}

export const debugSync = false;
if(!debugSync) requestCheckKeys();