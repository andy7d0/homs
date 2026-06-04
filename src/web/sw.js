
import { precacheAndRoute } from 'workbox-precaching/precacheAndRoute';
import { clientsClaim } from 'workbox-core';
import {createHandlerBoundToURL} from 'workbox-precaching';
import {registerRoute, setDefaultHandler} from 'workbox-routing';

import { get as getKV, set as setKV, del as delKV
	, getMany as getManyKV, setMany as setManyKV
} from 'idb-keyval';

import {sha256}  from  'js-sha256';


console.log('SW+')

// 1. Принудительно берем под контроль страницы
clientsClaim();

console.log('SW-active')

async function asyncInit() {
	// await initPeerAndID();
}

self.addEventListener('activate', (event)=>{
	console.log('SW-peer-init')
	event.waitUntil(asyncInit())
})

// 2. Прекэширование файлов (на основе __WB_MANIFEST)
const wb = self.__WB_MANIFEST;
// console.log(wb);
precacheAndRoute(wb);

const idxHandler = createHandlerBoundToURL('/index.html');
registerRoute(({url})=>url.pathname === '/', idxHandler);
registerRoute(({url}) => url.origin === self.location.origin && !url.pathname.startsWith('/app/')
    , ({ url }) => Response.redirect(`/?${url.pathname}${url.search}`, 302));

// 3. Обработка обновлений (Skip Waiting)
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Пример: Использование waitUntil для кэширования при установке
// self.addEventListener('install', (event) => {
//   const cacheUrls = ['/', '/index.html'];
//   event.waitUntil(
//     caches.open('v1').then((cache) => cache.addAll(cacheUrls))
//   );
// });


function requestFromWindow(target, message) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = (e) => {
      channel.port1.close();
      resolve(e.data);
    };
    target.postMessage(message, [channel.port2]);
  });
}

let lastCheck = 0;
let inCheck = false;

self.addEventListener('message', (event) => {
  if (event.data === 'checkKeys') {
  		if(lastCheck < Date.now() - 1_000) {
			if(inCheck && lastCheck > Date.now() - 120_000) return;
			inCheck = true;
  			checkKeys();
  			inCheck = false;
  		}
  }
});


async function checkKeys() {
	/*
	try{for(;;){
		lastCheck = Date.now();
		const cl = await self.clients.matchAll();
		const wl = await Promise.all(cl.map(async c=>await requestFromWindow(c, 'getMonitoredKeys')))
		let keys = [...new Set(wl.flat())]
		if(!keys.length) break;
		const us = await userStore();
		let items = await getManyKV(keys, us);
		items = keys.map((k,i)=>[k,items[i]]);
		items = new Map(items);
		// items -> encoded!! use checksum as version

		const wrt = await getKV('changed', us) ?? new Map();

		const request =
			keys.map(k=>[k,
				  wrt.get(k)?.ver ?? sha256(items.get(k)??'')
				, wrt.get(k)?.data // new data
			])

		let response = await syncUdata(request)
		if(response) {
			// if sent version match server's one, no items returned
			// so response contains unmatched data only
			// marge them with local
			// if merged match server's version, just update local
			// else produce plain LOCAL changes based on server's version

			response = response.map(([k,srv])=>[k,srv,items.get(k)])

			// merge server and our data
			// resurst server when possible and store server's versions
			let merged = await Promise.all(response.map(async([k,srv,local])=> [k, sha256(srv) // it's a server version
					,
					!srv? srv : !local? srv :
					await mergedUdataItem(k, local, srv) ] ))

			// store merged data in local cache
			const localUpdate = merged.map(([k,_srv_ver, mrg])=>[k,mrg])
			await setManyKV(localUpdate, us)
			broadcast('localStateChanged', await Promise.all(localUpdate.map(async ([k,v])=>[k, await ukeyDecode(v)])))
			if(localUpdate.length) { console.log('SYNC! reason:')
				response.map(([k,srv])=>console.log(`${k}: s:${sha256(srv)} c:${sha256(items.get(k))}` ));
			}

			// if the merged data is distinct from server's one,
			// save it as virtially edited with verver version as it's base version
			const localPendingChanges =
				merged.filter(([_k,srv_ver,mrg])=>srv_ver!==sha256(mrg))

			if(localPendingChanges.length) {
				await setKV('changed',
					new Map( localPendingChanges.map(([k,ver,data])=>[k,{ver,data}]) )
				, us);
				if(localPendingChanges.length) console.log('SYNC + EDIT')
				continue;
			} else {
				await delKV('changed', us);
			}
		}
		break;
	}} catch(e) {
		console.error('bg sync', e);
	}
	*/
}

/*
	при синхре
	1) отправляем свою БАЗОВУЮ версию и новые данные (или пусто)
		если новых данных нет, базовая версия равна текущей версии данных
	2) если базовая равна текущей, сервер обновляет себя (если есть данные)
		и НЕ возвращает ключ
	3) если это было обновление, наши данные УЖЕ новые и мы просто стираем очередь

	4)



*/

//checkKeys();

/*

	режимы соединения
	1) имеем ключ и локальное значение
	    посылаем ключ и хеш значения
	    если не изменилось - пусто
	    если изменилось - получаем ключ и новое значение
	    вполняем мерж пришедшего и своего
	    получаем новое значение, и новый ключ, которые тут же надо отправить


*/
