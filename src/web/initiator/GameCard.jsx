import {useParams, useNavigate, useOutletContext} from "react-router-dom"
import ReactMarkdown from 'react-markdown'
import {DEFAULT_ICON} from 'web/cmn/icons.jsx'
import VictorianButton from 'web/cmn/button.jsx'
import {api_post} from 'azlib/api.mjs'
import {set as setKV} from 'idb-keyval'
import {customStore} from 'azlib/common.mjs'

export default function GameCard() {
	const {id} = useParams()
	const navigate = useNavigate()
	const {games} = useOutletContext()

	const game = games?.find(g => g.key === id)

	const handlePlay = async () => {
		const result = await api_post('/ext/user/game~start', {game_type: id})
		const store = await customStore()
		await setKV(result.game_id
			, { access_token: result.access_token, state: result.state }, store)
		navigate(`/g/${result.game_id}`)
	}

	if (!game) return <div>--- wait ---</div>

	return (
	<main style={{maxWidth:500, minWidth:350, width:'100vw', minHeight:'100vh', padding:'1ex', position:'relative', boxSizing:'border-box'}}>
		<VictorianButton onClick={() => navigate('/aviable')} variant="green" style={{marginBottom:16}}>
			← К списку игр
		</VictorianButton>

			<div style={{
				display:'flex', gap:16, marginBottom:0,
				padding:12,
				background:'rgba(30,30,30,0.95)',
				color:'#f0f0f0',
				borderRadius:'8px 8px 0 0'
			}}>
				<img
					src={game.icon || DEFAULT_ICON}
					alt=""
					style={{width:80, height:80, objectFit:'cover'}}
				/>
				<div>
					<div style={{fontSize:22, fontWeight:"bold"}}>{game.title}</div>
					<div style={{fontSize:16, fontStyle:'italic', color:'#aaa'}}>{game.info}</div>
				</div>
			</div>

			<div style={{
				marginBottom:24,
				padding:16,
				border:'1px solid rgba(120,90,60,0.3)',
				background:'linear-gradient(135deg, rgba(255,248,235,0.95) 0%, rgba(245,230,195,0.95) 30%, rgba(250,240,215,0.95) 60%, rgba(240,225,190,0.95) 100%)',
				position:'relative',
				overflow:'hidden',
				color:'#2a1a0a',
				borderRadius:'0 0 8px 8px'
			}}>
				<svg style={{position:'absolute', inset:0, width:'100%', height:'100%', pointerEvents:'none', opacity:0.15}}>
					<filter id="paperCrumple">
						<feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="4" result="noise"/>
						<feComponentTransfer in="noise">
							<feFuncA type="linear" slope="0.08"/>
						</feComponentTransfer>
					</filter>
					<rect width="100%" height="100%" filter="url(#paperCrumple)"/>
				</svg>
				<ReactMarkdown>{game.description || ''}</ReactMarkdown>
			</div>

			<div style={{display:'flex', justifyContent:'center', marginTop:24}}>
				<VictorianButton onClick={handlePlay}>
					Играть
				</VictorianButton>
			</div>
		</main>
	)
}
