import {useState, useEffect} from 'react'
import {useOutletContext} from "react-router-dom"
import {api_get} from 'azlib/api.mjs'

const EXAMPLE_GAMES = [
	{title: 'Убийство в особняке', info: 'Классический детектив в викторианском особняке', icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iIzNjNTZkMyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+56uv6L+UIC0rPC90ZXh0Pjwvc3ZnPg=='},
	{title: 'Пропавший наследник', info: 'Найдите пропавшего члена семьи', icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iIzRkOTc4OCIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+6L+U6K+35L2NICs8L3RleHQ+PC9zdmc+'},
	{title: 'Тайна красной комнаты', info: 'Раскройте тайну комнаты с красными стенами', icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iI2ZmNmY2NyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+6ZKl5a+MICs8L3RleHQ+PC9zdmc+'},
	{title: 'Ограбление банка', info: 'Кто ограбил банк? Найдите вора', icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iI2ZmN2EzNyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+6LSm6LSnICswPC90ZXh0Pjwvc3ZnPg=='},
	{title: 'Отравление в ресторане', info: 'Кто отравил гостей?', icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iI2YxODRmYiIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+5rip6LSjICswPC90ZXh0Pjwvc3ZnPg=='},
	{title: 'Проклятие мумии', info: 'Древнее проклятие раскрыто', icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCI+PHJlY3QgZmlsbD0iIzU1NmZkYSIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4Ii8+PHRleHQgeD0iMTIiIHk9IjMyIiBmb250LXNpemU9IjE0IiBmaWxsPSJ3aGl0ZSI+6bG+5a+MICswPC90ZXh0Pjwvc3ZnPg=='},
];

export default function AviablePage() {
	const {ukey} = useOutletContext()
	const [games, setGames] = useState()
	const [err, setErr] = useState()

	useEffect(()=>{
		api_get('/ext/initiator/aviable-games~list', {})
		.then(g => setGames(g?.length ? g : EXAMPLE_GAMES))
		.catch(e=>setErr(String(e)))
	}, [ukey])

	if (err) return <div style={{color:"red"}}>{err}</div>
	if (!games) return <div>--- wait ---</div>

	return <main>
		<h1>Доступные игры</h1>
		{games.map(g=><div key={g.title} style={{marginBottom:20}}
				data-url={g.icon}
			>
				{g.icon && <img src={g.icon} alt="" style={{width:48, height:48, objectFit:'cover'}} />}
				<div style={{fontWeight:"bold"}}>{g.title}</div>
				<div>{g.info}</div>
			</div>)}
	</main>
}
