import {useState, useEffect} from 'react'
import {useParams, useNavigate, useOutletContext, Link} from "react-router-dom"
import {api_get} from 'azlib/api.mjs'
import ReactMarkdown from 'react-markdown'
import {DEFAULT_ICON} from 'web/cmn/icons.jsx'

export default function GameCard() {
	const {id} = useParams()
	const navigate = useNavigate()
	const {ukey} = useOutletContext()
	const [game, setGame] = useState()
	const [err, setErr] = useState()

	useEffect(()=>{
		api_get('/ext/initiator/aviable-games~list', {})
		.then(games => {
			const found = Object.entries(games || {}).find(([key]) => key === id)
			if (found) {
				setGame({key: found[0], ...found[1]})
			} else {
				setErr('Игра не найдена')
			}
		})
		.catch(e=>setErr(String(e)))
	}, [id, ukey])

	const handlePlay = () => {
		alert('Играть: ' + (game?.title || id))
	}

	if (err) return <div style={{color:"red"}}>{err}</div>
	if (!game) return <div>--- wait ---</div>

	return (
		<main>
			<button onClick={() => navigate('/init/aviable')} style={{marginBottom:16}}>
				← Назад
			</button>
			
			<div style={{display:'flex', gap:16, marginBottom:24}}>
				<img 
					src={game.icon || DEFAULT_ICON} 
					alt="" 
					style={{width:80, height:80, objectFit:'cover'}} 
				/>
				<div>
					<div style={{fontSize:22, fontWeight:"bold"}}>{game.title}</div>
					<div style={{fontSize:16, fontStyle:'italic', color:'gray'}}>{game.info}</div>
				</div>
			</div>

			<div style={{marginBottom:24}}>
				<ReactMarkdown>{game.description || ''}</ReactMarkdown>
			</div>

			<button 
				onClick={handlePlay}
				style={{
					padding: '12px 24px',
					fontSize: 18,
					fontWeight: 'bold',
					cursor: 'pointer'
				}}
			>
				Играть
			</button>
		</main>
	)
}