import {useOutletContext, Link} from "react-router-dom"
import {DEFAULT_ICON} from 'web/cmn/icons.jsx'
import {Check} from 'lucide-react'

export default function AviablePage() {
	const {games, myGames} = useOutletContext()

	if (!games) return <div>--- wait ---</div>

		return <main>
		<div style={{
			border:'1px solid rgba(120,90,60,0.3)',
			borderRadius:6,
			overflow:'hidden',
			background:'linear-gradient(180deg, rgba(40,25,10,0.95), rgba(20,10,5,0.95))'
		}}>
		<h1 style={{
			background:'linear-gradient(180deg, #3a2a1a, #2a1a0a)',
			color:'#f0e6d3',
			padding:'12px 16px',
			fontSize:22,
			margin:0,
			borderBottom:'1px solid rgba(120,90,60,0.3)'
		}}>Доступные игры</h1>
			<div style={{padding:'8px 16px'}}>
			{games.map(g=><Link
				key={g.key}
				to={`/aviable/${g.key}`}
				style={{textDecoration:'none', color:'inherit', display:'block', marginBottom:20}}
			>
				<div style={{display:'flex', alignItems:'center', gap:12, color:'#e8dcc8'}} data-url={g.icon}>
					<img src={g.icon || DEFAULT_ICON} alt="" style={{width:48, height:48, objectFit:'cover'}} />
					<div style={{flex:1}}>
						<div style={{fontSize:18, fontWeight:"bold"}}>{g.title}</div>
						<div style={{fontSize:14, fontStyle:'italic', color:'#b8a88a'}}>{g.info}</div>
					</div>
					{myGames?.[g.key] && <Check color="#4ade80" size={24} />}
				</div>
			</Link>)}
		</div>
		</div>
	</main>
}
