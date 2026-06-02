import { BrowserRouter as Router, Routes, Route, Outlet, useNavigate, useLocation } from "react-router-dom"
import {useState, useEffect, useMemo, useRef} from 'react'

import GamePage from './gamer/game.jsx'
import SpashPage from './gamer/splash.jsx'
import InitPage from './initiator/user-page.jsx'
import {getLoggedState, subscribe, setAuthToken} from 'azlib/common.mjs'
import {api_get} from 'azlib/api.mjs'
import {DEFAULT_ICON} from './cmn/icons.jsx'

// oxlint-disable-next-line import/no-unassigned-import
import './App.css'

// eslint-disable-next-line no-unassigned-import
import "@fontsource/cinzel/400.css";
// eslint-disable-next-line no-unassigned-import
import "@fontsource/cinzel/600.css";

// eslint-disable-next-line no-unassigned-import
import "@fontsource/cormorant-garamond/500.css";
// eslint-disable-next-line no-unassigned-import
import "@fontsource/cormorant-garamond/600.css";

// eslint-disable-next-line no-unassigned-import
import "@fontsource/libre-baskerville/400.css";
// eslint-disable-next-line no-unassigned-import
import "@fontsource/libre-baskerville/700.css";

import VictorianButton from './cmn/button.jsx';
import {Stars} from './cmn/Stars.jsx';

import londonBg from 'web/assets/london.jpg';
import homsGem from 'web/assets/homs-gem.svg?url';

const appStyle = { position: 'relative', overflowX: 'hidden' };

function InitLayout() {
	const [auth, setAuth] = useState(getLoggedState())
	const [games, setGames] = useState()
	const [myGames, setMyGames] = useState()
	const location = useLocation()
	const [transitioning, setTransitioning] = useState(false)
	const prevPathRef = useRef(location.pathname)

	useEffect(() => {
		if (prevPathRef.current !== location.pathname) {
			prevPathRef.current = location.pathname
			setTransitioning(true)
			const timer = setTimeout(() => setTransitioning(false), 600)
			return () => clearTimeout(timer)
		}
	}, [location.pathname])

	useEffect(() => subscribe('auth', setAuth), [setAuth])

	useEffect(() => {
		api_get('/ext/user/aviable-games~list', {})
			.then(g => setGames(Object.entries(g || {}).toSorted(([a], [b]) => a.localeCompare(b)).map(([key, val]) => ({key, ...val}))))
	}, [])

	useEffect(() => {
		if (!auth?.uinfo?.ukey) {
			setMyGames()
			return
		}
		api_get('/ext/user/aviable-games~my', {})
			.then(m => setMyGames(m || {}))
	}, [auth?.uinfo?.ukey])

	const context = useMemo(() => ({ auth, games, myGames }), [auth, games, myGames])
	const navigate = useNavigate()

	if (auth?.uinfo?.login) {
		const myGamesArr = myGames ? Object.entries(myGames).map(([key, token]) => ({key, token})) : null
		return (
				<div style={appStyle} className={transitioning ? 'page-transitioning' : ''}>
				<div style={{height:8}}/>
				<div><center><h2>{auth.uinfo.login} — ваши игры</h2></center></div>
				<br/>
				<div style={{padding: '0 2em'}}>
					{myGamesArr === null ? <div>--- wait ---</div>
						: myGamesArr.length === 0 ? <div>У вас пока нет игр</div>
						: myGamesArr.map(g => (
							<InitGameLink key={g.key} game={g} />
						))}
				</div>
				<br/><br/>
				<center>
					<VictorianButton onClick={() => navigate('/aviable')} variant="wood">Другие игры</VictorianButton>
				</center>
				<div style={{position:'fixed', right:'1em', bottom:'1em'}}>
					<VictorianButton onClick={() => { setAuthToken(null); navigate('/'); }} variant="wood">Выйти</VictorianButton>
				</div>
				<Outlet context={context} />
			</div>
		)
	}

	return (
		<div style={{...appStyle, paddingTop:8}}>
			<Outlet context={context} />
		</div>
	);
}

function InitIndex() {
	const navigate = useNavigate()
	return (
		<div style={{
			minHeight: '100vh',
			display: 'flex',
			flexDirection: 'column',
			alignItems: 'center',
			justifyContent: 'center',
			background: `linear-gradient(rgba(0,0,0,0.75), rgba(0,0,0,0.85)), center/cover no-repeat fixed url(${londonBg})`,
			color: '#e8dcc8',
			textShadow: '0 2px 8px rgba(0,0,0,0.8)'
		}}>
			<img src={homsGem} alt="" style={{width:80, height:80, marginBottom:16}}/>
			<h1 style={{fontFamily: 'Cinzel, serif', fontSize: 36, margin: '8px 0'}}>ХОМС</h1>
			<p style={{fontSize: 18, fontStyle: 'italic', margin: '0 0 32px 0', color: '#b8a88a'}}>детективчики</p>
			<div style={{display:'flex', flexDirection:'column', gap: 16, alignItems:'center', minWidth: 220}}>
				<VictorianButton onClick={() => navigate('/aviable')} variant="wood" style={{width: '100%'}}>
					Игры
				</VictorianButton>
				<VictorianButton onClick={() => navigate('/login')} variant="wood" style={{width: '100%'}}>
					Вход
				</VictorianButton>
				<VictorianButton onClick={() => navigate('/register')} variant="wood" style={{width: '100%'}}>
					Создать профиль
				</VictorianButton>
			</div>
		</div>
	)
}

function InitGameLink({ game }) {
	const navigate = useNavigate()
	return (
		<div onClick={() => navigate(`/g/${game.key}?token=${game.token}`)} style={{cursor:'pointer', textDecoration:'none', color:'inherit', display:'block', marginBottom:16}}>
			<div style={{display:'flex', alignItems:'center', gap:12}} data-url={game.key}>
				<img src={DEFAULT_ICON} alt="" style={{width:48, height:48, objectFit:'cover'}} />
				<div>
					<div style={{fontSize:18, fontWeight:"bold"}}>{game.title}</div>
						<Stars count={game.difficulty} />
					</div>
			</div>
		</div>
	)
}

function App() {
  return (
    <Router>
    <Routes>
      <Route path="/g/:b?">
        <Route index element={<SpashPage/>} />
        <Route path="go" element={<GamePage/>} />
      </Route>
      <Route element={<InitLayout/>}>
        <Route index element={<InitIndex/>} />
        <Route path="*" element={<InitPage/>} />
      </Route>
    </Routes>
   </Router>
  );
}

export default App;
