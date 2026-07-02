import { BrowserRouter as Router, Routes, Route, Outlet, useNavigate, useLocation, useOutletContext } from "react-router-dom"
import { useState, useEffect, useMemo, useRef } from 'react'

import GamePage from './gamer/game.jsx'
import SpashPage from './gamer/splash.jsx'
import InitPage from './user/user-page.jsx'
import {getLoggedState, subscribe, setAuthToken} from 'azlib/common.mjs'
import {api_get} from 'azlib/api.mjs'
import {DEFAULT_ICON} from './cmn/icons.jsx'
import {getMasterActiveGame} from './user/masterGameStore.mjs'
import ActiveGameBanner from './user/ActiveGameBanner.jsx'
import MockLoginPage from './user/MockLoginPage.jsx'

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

/**
 * Detect if running inside Telegram Mini App.
 */
function isTelegramMiniApp() {
	return !!(window.Telegram?.WebApp?.initDataUnsafe);
}

/**
 * Attempt to auto-login using Telegram Mini App initData.
 */
async function telegramMiniAppLogin() {
	const tg = window.Telegram.WebApp;
	const initData = tg.initData;
	if (!initData) throw new Error('Нет initData от Telegram');

	const resp = await fetch('/app/ext/user/oauth/telegram-miniapp~auth', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ initData }),
	});

	if (!resp.ok) {
		const err = await resp.json().catch(() => ({ message: resp.statusText }));
		throw new Error(err.message || 'Ошибка авторизации Telegram');
	}

	return await resp.json();
}

function PageTransition({ children, locationKey }) {
	const [displayChildren, setDisplayChildren] = useState(children)
	const [phase, setPhase] = useState('in')
	const [transitioning, setTransitioning] = useState(false)
	const prevKeyRef = useRef(locationKey)

	// test

	useEffect(() => {
		if (locationKey !== prevKeyRef.current) {
			prevKeyRef.current = locationKey
			setPhase('out')
			setTransitioning(true)
		}
	}, [locationKey])

	useEffect(() => {
		if (phase === 'out') {
			const timer = setTimeout(() => {
				setDisplayChildren(children)
				setPhase('in')
			}, 250)
			return () => { clearTimeout(timer) }
		} else {
			setDisplayChildren(children)
		}
	}, [phase, children])

	useEffect(() => {
		if (phase === 'in' && transitioning) {
			const timer = setTimeout(() => {
				setTransitioning(false)
			}, 250)
			return () => { clearTimeout(timer) }
		}
	}, [phase, transitioning])


	return (
		<div style={{
			opacity: phase === 'out' ? 0 : 1,
			transform: phase === 'out' ? 'translateY(8px)' : 'translateY(0)',
			transition: 'opacity 0.25s ease, transform 0.25s ease',
			position: transitioning ? 'absolute' : undefined,
			left: transitioning ? 0 : undefined,
			right: transitioning ? 0 : undefined,
      top: transitioning ? 0 : undefined,
      height: "100vh",
      overflow: transitioning ? 'hidden' : undefined,

		}}>
			{displayChildren}
		</div>
	)
}

function InitLayout() {
	const [auth, setAuth] = useState(getLoggedState())
	const [games, setGames] = useState()
	const [myGames, setMyGames] = useState()
	const [activeGame, setActiveGame] = useState()
	const location = useLocation()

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

	// подтягиваем активную игру мастера из IndexedDB
	useEffect(() => {
		let cancelled = false;
		let gen = 0;
		const reload = () => {
			const myGen = ++gen;
			        getMasterActiveGame()
			                    // eslint-disable-next-line promise/always-return
			                    .then(ag => { if (!cancelled && myGen === gen) { setActiveGame(ag); return null; } })
				.catch(err => console.debug('getMasterActiveGame', err));
		};
		reload();
		const onEvent = (data) => {
			if (!cancelled) { gen++; setActiveGame(data); }
		};
		const unsub = subscribe('master-active-game', onEvent);
		// пересчитать при возврате на вкладку
		const onVis = () => { if (document.visibilityState === 'visible') reload(); };
		document.addEventListener('visibilitychange', onVis);
		return () => { cancelled = true; unsub(); document.removeEventListener('visibilitychange', onVis); };
	}, []);

	const context = useMemo(() => ({ auth, games, myGames, activeGame }), [auth, games, myGames, activeGame])

		    if (auth?.uinfo?.login) {
	            return (
	                <div style={appStyle}>
	                {activeGame?.gameId && (
	                    <div style={{padding:'0 2em 1em 2em'}}>
	                        <ActiveGameBanner activeGame={activeGame} games={games} backTo="/aviable" />
	                    </div>
	                )}
	                <PageTransition locationKey={location.pathname}><Outlet context={context} /></PageTransition>
	            </div>
	            )
	        }

	return (
		<div style={appStyle}>
			<PageTransition locationKey={location.pathname}><Outlet context={context} /></PageTransition>
		</div>
	);
}

function InitIndex() {
        const navigate = useNavigate()
        const { auth, myGames } = useOutletContext()
        const [tgLoggingIn, setTgLoggingIn] = useState(false);
        const [tgError, setTgError] = useState(null);

        // Auto-login via Telegram Mini App when not logged in
        useEffect(() => {
            if (!auth?.uinfo?.login && isTelegramMiniApp() && !tgLoggingIn && !tgError) {
                setTgLoggingIn(true);
                telegramMiniAppLogin()
                    // eslint-disable-next-line promise/always-return
                    .then(auth => {
                        setAuthToken(auth);
                        navigate('/', { replace: true });
                    })
                    .catch(err => {
                        console.error('Telegram Mini App login failed:', err);
                        setTgError(err.message);
                        setTgLoggingIn(false);
                    });
            }
        }, [auth, navigate, tgLoggingIn, tgError]);

        if (auth?.uinfo?.login) {
            const myGamesArr = myGames ? Object.entries(myGames).map(([key, token]) => ({key, token})) : null
            const gamesCount = myGamesArr?.length ?? 0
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
                    <div style={{position:'fixed', top:'1em', right:'1em', zIndex:100}}>
                                            {auth.uinfo?.picture && (
                                                <img src={auth.uinfo.picture} alt="" style={{width:36, height:36, borderRadius:'50%', border:'2px solid #e8dcc8', objectFit:'cover'}} />
                                            )}
                                        </div>
                    <img src={homsGem} alt="" style={{width:80, height:80, marginBottom:16}}/>
                    <h1 style={{fontFamily: 'Cinzel, serif', fontSize: 36, margin: '8px 0'}}>ХОМС</h1>
                    <p style={{fontSize: 18, fontStyle: 'italic', margin: '0 0 32px 0', color: '#b8a88a'}}>детективчики</p>

                    <div style={{padding: '0 2em', width: '100%', maxWidth: 400, marginBottom: 24}}>
                        {myGamesArr === null ? <div style={{textAlign: 'center'}}>--- wait ---</div>
                            : myGamesArr.map(g => (
                                <InitGameLink key={g.key} game={g} />
                            ))}
                    </div>

                    <div style={{display:'flex', flexDirection:'column', gap: 16, alignItems:'center', minWidth: 220}}>
                        <VictorianButton onClick={gamesCount > 0 ? () => navigate('/mygames') : undefined} disabled={gamesCount === 0} variant="wood" style={{width: '100%'}}>
                            {gamesCount > 0 ? `Ваши игры (${gamesCount})` : 'Ваши игры'}
                        </VictorianButton>
                        <VictorianButton onClick={() => navigate('/aviable')} variant="wood" style={{width: '100%'}}>
                            Игры
                        </VictorianButton>
                        <VictorianButton onClick={() => navigate('/upload')} variant="gold" style={{width: '100%'}}>
                            + Загрузить игру
                        </VictorianButton>
                        <VictorianButton onClick={() => { setAuthToken(null); navigate('/'); }} variant="wood" style={{width: '100%'}}>
                            Выйти
                        </VictorianButton>
                    </div>
                </div>
            )
        }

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
                    <VictorianButton onClick={() => navigate('/upload')} variant="gold" style={{width: '100%'}}>
                        + Загрузить игру
                    </VictorianButton>
                    <VictorianButton onClick={() => navigate('/login')} variant="wood" style={{width: '100%'}}>
                        Вход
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

export default function App() {
  return (
    <Router>
    <Routes>
      <Route path="/g/:b?">
        <Route index element={<SpashPage/>} />
        <Route path="go" element={<GamePage/>} />
      </Route>
      <Route element={<InitLayout/>}>
        <Route index element={<InitIndex/>} />
        <Route path="login/mock" element={<MockLoginPage/>} />
        <Route path="*" element={<InitPage/>} />
      </Route>
    </Routes>
   </Router>
  );
}
