import {useOutletContext, Link, useSearchParams} from "react-router-dom"
import {DEFAULT_ICON} from 'web/cmn/icons.jsx'
import {Check, Paperclip} from 'lucide-react'
import {Stars} from 'web/cmn/Stars.jsx'
import ActiveGameBanner from './ActiveGameBanner.jsx'

function hash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h) + s.charCodeAt(i)
    h |= 0
  }
  return Math.abs(h)
}

export default function AviablePage({ onlyMine: propOnlyMine }) {
	const {games, myGames, activeGame} = useOutletContext()
	const [searchParams] = useSearchParams()
	const onlyMine = propOnlyMine ?? (searchParams.get('mine') === '1')

	if (!games) return <div>--- wait ---</div>

	const filteredGames = onlyMine && myGames
		? games.filter(g => myGames[g.key])
		: games

	return <main style={{maxWidth:320, minWidth:320, width:'100vw', minHeight:'100vh', padding:'1em 0.5em 2em 0.5em', position:'relative', boxSizing:'border-box', margin:'0 auto', 
		background:`
			repeating-linear-gradient(90deg, transparent 0px, transparent 1px, rgba(0,0,0,0.03) 1px, rgba(0,0,0,0.03) 2px),
			repeating-linear-gradient(90deg, transparent 0px, transparent 5px, rgba(0,0,0,0.02) 5px, rgba(0,0,0,0.02) 7px, transparent 7px, transparent 12px, rgba(60,30,10,0.04) 12px, rgba(60,30,10,0.04) 13px),
			repeating-linear-gradient(0deg, transparent 0px, transparent 32px, rgba(0,0,0,0.04) 32px, rgba(0,0,0,0.04) 33px, transparent 33px, transparent 48px, rgba(40,20,5,0.05) 48px, rgba(40,20,5,0.05) 49px),
			radial-gradient(ellipse 60px 20px at 15% 25%, rgba(40,20,5,0.12) 0%, transparent 100%),
			radial-gradient(ellipse 80px 30px at 70% 55%, rgba(30,15,5,0.10) 0%, transparent 100%),
			radial-gradient(ellipse 50px 15px at 85% 80%, rgba(40,20,5,0.08) 0%, transparent 100%),
			linear-gradient(180deg, #6b4530 0%, #7a5038 8%, #5c3d2e 20%, #6b4530 35%, #4d3224 50%, #7a5038 65%, #5c3d2e 80%, #6b4530 92%, #4d3224 100%)
		`,
		boxShadow:'0 0 0 6px #3a2818, 0 0 0 10px #2a1a0a, inset 0 0 80px rgba(0,0,0,0.4)',
		borderRadius:2,
	}}>
			{activeGame?.gameId && (
				<div style={{padding: '0 0.5em 0.5em 0.5em'}}>
					<ActiveGameBanner activeGame={activeGame} games={games} />
				</div>
			)}
			<div style={{
				textAlign:'center',
				padding:'0.5em 0 1em 0',
			}}>
				<h1 style={{
										display:'inline-block',
										background:'linear-gradient(180deg, #e8e0d8 0%, #c8c0b8 25%, #b0a8a0 50%, #c8c0b8 75%, #e0d8d0 100%)',
										color:'#3a3028',
										fontSize:16,
										fontWeight:700,
										letterSpacing:'1.5px',
										textTransform:'uppercase',
										margin:0,
										padding:'6px 24px',
										border:'1px solid #8a8078',
										borderRadius:3,
										boxShadow:`
											0 1px 3px rgba(0,0,0,0.4),
											inset 0 1px 0 rgba(255,255,255,0.5),
											inset 0 -1px 0 rgba(0,0,0,0.15)
										`,
										position:'relative',
									}}>
										<span style={{
											position:'absolute',
											top:5,
											left:6,
											width:5,
											height:5,
											borderRadius:'50%',
											background:'radial-gradient(circle at 40% 35%, #d0d0d0, #707070)',
											boxShadow:'inset 0 1px 1px rgba(0,0,0,0.3)',
										}} />
										<span style={{
											position:'absolute',
											top:5,
											right:6,
											width:5,
											height:5,
											borderRadius:'50%',
											background:'radial-gradient(circle at 40% 35%, #d0d0d0, #707070)',
											boxShadow:'inset 0 1px 1px rgba(0,0,0,0.3)',
										}} />
										<span style={{
											position:'absolute',
											bottom:5,
											left:6,
											width:5,
											height:5,
											borderRadius:'50%',
											background:'radial-gradient(circle at 40% 35%, #d0d0d0, #707070)',
											boxShadow:'inset 0 1px 1px rgba(0,0,0,0.3)',
										}} />
										<span style={{
											position:'absolute',
											bottom:5,
											right:6,
											width:5,
											height:5,
											borderRadius:'50%',
											background:'radial-gradient(circle at 40% 35%, #d0d0d0, #707070)',
											boxShadow:'inset 0 1px 1px rgba(0,0,0,0.3)',
										}} />
										{onlyMine ? 'Ваши игры' : 'Доступные игры'}
									</h1>
			</div>
		<div style={{position:'relative', height:filteredGames.length * 260 + 120, marginTop:24}}>
					{filteredGames.map((g, i) => {
			const h = hash(g.key)
			const col = 0
			const row = i
			const leftShift = (h % 61) - 30
			const topShift = ((h >> 8) % 41) - 20
			const rot = ((h >> 16) % 11) - 5
			const z = ((h >> 4) % 10) + 1
			const skew = ((h >> 20) % 5) - 2
			const baseLeft = 36
			const baseTop = row * 240

			return (
				<div
					key={g.key}
					style={{
						position:'absolute',
						left: baseLeft + leftShift,
						top: baseTop + topShift,
						zIndex: z,
						paddingTop:16,
						transform:`rotate(${rot}deg) skew(${skew}deg)`,
						transition:'transform 0.15s, box-shadow 0.15s, z-index 0s',
					}}
					onMouseEnter={e => {
						e.currentTarget.style.zIndex = 100
						e.currentTarget.style.transform = `rotate(0deg) skew(0deg)`
						e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.5)'
					}}
					onMouseLeave={e => {
						e.currentTarget.style.zIndex = z
						e.currentTarget.style.transform = `rotate(${rot}deg) skew(${skew}deg)`
						e.currentTarget.style.boxShadow = ''
					}}
				>
					{/* Folder tab */}
					<div style={{
						position:'absolute',
						top:0,
						left:20,
						height:22,
						padding:'0 12px',
						background:'linear-gradient(180deg, #e8dcc8, #d5c9b3)',
						border:'1px solid #c4b69e',
						borderBottom:'none',
						borderRadius:'4px 4px 0 0',
						zIndex:2,
						display:'flex',
						alignItems:'center',
						gap:4,
						fontSize:10,
						fontWeight:600,
						color:'#5a4a3a',
						textTransform:'uppercase',
						letterSpacing:'0.5px',
					}}>
						<Stars count={g.difficulty} size={10} />
					</div>
					<Link
						to={`/aviable/${g.key}`}
						style={{
							textDecoration:'none',
							color:'inherit',
							display:'flex',
							flexDirection:'column',
							position:'relative',
							border:'1px solid #c4b69e',
							borderRadius:'0 6px 6px 6px',
							background:'linear-gradient(180deg, #f5efe6 0%, #ede4d4 40%, #e5dcc9 100%)',
							boxShadow:'0 2px 8px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.6)',
							minHeight:300,
							width:220,
						}}
					>
						{/* Document header — icon as document stamp */}
						<div style={{
							height:120,
							overflow:'hidden',
							display:'flex',
							alignItems:'center',
							justifyContent:'center',
							borderBottom:'1px solid #c4b69e',
							background:'linear-gradient(135deg, #e8dcc8, #d5c9b3)',
							padding:12,
						}}>
							<div style={{
								width:88,
								height:88,
								borderRadius:4,
								overflow:'hidden',
								border:'2px solid rgba(90,74,58,0.25)',
								boxShadow:'0 1px 4px rgba(0,0,0,0.2)',
								transform:'rotate(-2deg)',
							}}>
								<img src={g.icon || DEFAULT_ICON} alt="" style={{width:'100%', height:'100%', objectFit:'cover', display:'block'}} />
							</div>
							{/* Red stamp imitation */}
							<div style={{
								position:'absolute',
								top:60,
								right:16,
								fontSize:9,
								fontWeight:700,
								color:'rgba(180,40,40,0.5)',
								textTransform:'uppercase',
								letterSpacing:'1px',
								border:'2px solid rgba(180,40,40,0.35)',
								borderRadius:3,
								padding:'2px 6px',
								transform:'rotate(8deg)',
							}}>
								ДЕЛО
							</div>
						</div>
						{/* Document body */}
						<div style={{padding:'12px 14px', flex:1}}>
							<div style={{fontSize:15, fontWeight:700, color:'#3a2a1a', marginBottom:6, lineHeight:1.3}}>{g.title}</div>
							<div style={{
								fontSize:11,
								color:'#7a6a5a',
								lineHeight:1.5,
								paddingLeft:8,
								borderLeft:'2px solid #c4b69e',
							}}>{g.info}</div>
							<div style={{
								marginTop:'auto',
								height:1,
								background:'linear-gradient(90deg, transparent, #c4b69e, transparent)',
								margin:'12px 0 0 0',
							}} />
						</div>
						{/* Footer */}
						<div style={{
							display:'flex',
							justifyContent:'space-between',
							alignItems:'center',
							padding:'8px 14px',
							borderTop:'1px solid rgba(196,182,158,0.4)',
						}}>
							<div style={{color:'#a09080', transform:'rotate(-15deg)'}}>
								<Paperclip size={14} />
							</div>
							{myGames?.[g.key] ?
								<div style={{display:'flex', alignItems:'center', gap:4, fontSize:11, color:'#4a7a4a', fontWeight:600}}>
									<Check size={14} />
									в деле
								</div>
							:
								<div style={{fontSize:10, color:'#a09080', fontStyle:'italic'}}>дело не заведено</div>
							}
						</div>
					</Link>
				</div>
			)
		})}
		</div>
	</main>
}
