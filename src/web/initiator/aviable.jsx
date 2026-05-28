import {useState, useEffect} from 'react'
import {useOutletContext} from "react-router-dom"
import {api_get} from 'azlib/api.mjs'

const DEFAULT_ICON = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iIzMzMyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTUiIHk9IjMyIiBmb250LXNpemU9IjE2IiBmaWxsPSJ3aGl0ZSI+PyU0NzwvL3RleHQ+PC9zdmc+';

function toArray(obj) {
	if (!obj) return [];
	if (Array.isArray(obj)) return obj;
	return Object.entries(obj).map(([key, val]) => ({key, ...val}));
}

export default function AviablePage() {
	const {ukey} = useOutletContext()
	const [games, setGames] = useState()
	const [err, setErr] = useState()

	useEffect(()=>{
		api_get('/ext/initiator/aviable-games~list', {})
		.then(g => setGames(toArray(g)))
		.catch(e=>setErr(String(e)))
	}, [ukey])

	if (err) return <div style={{color:"red"}}>{err}</div>
	if (!games) return <div>--- wait ---</div>

		return <main>
		<h1>Доступные игры</h1>
		<div style={{marginTop:32}}>
			{games.map(g=><div key={g.key} style={{marginBottom:20, display:'flex', alignItems:'center', gap:12}}
					data-url={g.icon}
				>
				<img src={g.icon || DEFAULT_ICON} alt="" style={{width:48, height:48, objectFit:'cover'}} />

					<div>
						<div style={{fontSize:18, fontWeight:"bold"}}>{g.title}</div>
						<div style={{fontSize:14, fontStyle:'italic', color:'gray'}}>{g.info}</div>
					</div>
				</div>)}
		</div>
	</main>
}
