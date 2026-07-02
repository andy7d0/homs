import { useEffect, useState, useCallback } from 'react'
import { useSearchParams, useNavigate } from "react-router-dom"
import { setAuthToken, isDevServer } from 'azlib/common.mjs'
import DoorSvg from './DoorSvg.jsx'

const providers = [
		{ id: 'google', label: 'Google' },
//	{ id: 'facebook', label: 'Facebook', disabled: true },
		{ id: 'yandex', label: 'Яндекс', disabled: true },
		{ id: 'vk', label: 'VK', disabled: true },
		{ id: 'telegram', label: 'Telegram' },
]

// Mock provider is only available in dev and goes to a dedicated
// /login/mock form, not through the OAuth redirect flow.
if (isDevServer()) {
	providers.push({ id: 'mock', label: 'Mock', isMock: true })
}

const providerIcons = {
	google: <GoogleIcon />,
	facebook: <FacebookIcon />,
	yandex: <YandexIcon />,
	vk: <VkIcon />,
	telegram: <TelegramIcon />,
}

/**
 * Detect if running inside Telegram Mini App.
 * The Telegram WebApp object is injected by the native Telegram client.
 */
function isTelegramMiniApp() {
	return !!(window.Telegram?.WebApp?.initDataUnsafe);
}

/**
 * Attempt to auto-login using Telegram Mini App initData.
 * Posts initData to the backend telegram-miniapp endpoint.
 */
async function telegramMiniAppLogin() {
	const tg = window.Telegram.WebApp;
	const initData = tg.initData; // raw query string

	if (!initData) {
		throw new Error('Нет initData от Telegram');
	}

	const resp = await fetch('/app/ext/user/oauth/telegram-miniapp~auth', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ initData }),
	});

	if (!resp.ok) {
		const err = await resp.json().catch(() => ({ message: resp.statusText }));
		throw new Error(err.message || 'Ошибка авторизации Telegram');
	}

	const auth = await resp.json();
	return auth;
}

export default function LoginPage() {
	const [tgLoggingIn, setTgLoggingIn] = useState(false);
	const [tgError, setTgError] = useState(null);
	const navigate = useNavigate();

	const handleTelegramMiniApp = useCallback(async () => {
		setTgLoggingIn(true);
		setTgError(null);
		try {
			const auth = await telegramMiniAppLogin();
			setAuthToken(auth);
			navigate('/', { replace: true });
		} catch (e) {
			setTgError(e.message);
			setTgLoggingIn(false);
		}
	}, [navigate]);

	// Auto-login if inside Telegram Mini App
	useEffect(() => {
		if (isTelegramMiniApp()) {
			handleTelegramMiniApp();
		}
	}, [handleTelegramMiniApp]);

	function handleProviderClick(p) {
		if (p.isMock) {
			// mock provider → in-app form, not an external OAuth redirect
			navigate('/login/mock');
			return;
		}
		window.location.href = `/app/ext/user/oauth/login?provider=${p.id}`;
	}

	return (
		<div style={{ width: 300 }}>
			{/* металлическая табличка */}
			<div style={{
				margin: '0 auto 24px auto',
				padding: '12px 28px',
				background: 'linear-gradient(135deg, #4a4a4a, #2a2a2a 50%, #1a1a1a)',
				border: '1px solid #666',
				borderRadius: 6,
				boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.4)',
				textAlign: 'center',
				fontFamily: 'Cinzel, serif',
				fontSize: 14,
				fontWeight: 600,
				letterSpacing: 4,
				color: '#c8b88a',
				textShadow: '0 1px 2px rgba(0,0,0,0.6)',
				textTransform: 'uppercase',
				position: 'relative',
				overflow: 'hidden',
			}}>
				<div style={{
					position:'absolute',inset:0,
					background:'repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(255,255,255,0.015) 2px, rgba(255,255,255,0.015) 4px)',
					pointerEvents:'none',
				}}/>
				{tgLoggingIn ? 'Вход через Telegram…' : 'Войти через'}
			</div>

			{tgError && (
				<div style={{
					marginBottom: 16, padding: '8px 12px',
					background: 'rgba(200,50,50,0.2)', border: '1px solid #c44',
					borderRadius: 4, color: '#e88', fontSize: 13, textAlign:'center',
				}}>
					{tgError}
				</div>
			)}

			<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
				{providers.map(p => (
					<DoorButton
						key={p.id}
						label={p.label}
						icon={providerIcons[p.id]}
						disabled={p.disabled || tgLoggingIn}
						onClick={() => handleProviderClick(p)}
					/>
				))}
			</div>

			{isTelegramMiniApp() && !tgLoggingIn && !tgError && (
				<div style={{ marginTop: 16, textAlign: 'center' }}>
					<div
						onClick={handleTelegramMiniApp}
						style={{
							display:'inline-flex', alignItems:'center', gap:8,
							padding:'8px 20px',
							background: 'linear-gradient(135deg, #2AABEE, #229ED9)',
							color:'#fff', border:'none', borderRadius:8,
							fontFamily:'Cinzel, serif', fontSize:13, fontWeight:600,
							cursor:'pointer', letterSpacing:2,
							boxShadow: '0 2px 8px rgba(42,171,238,0.4)',
						}}
					>
						<TelegramIcon /> Telegram App
					</div>
				</div>
			)}
		</div>
	)
}

/* ── КНОПКА-ДВЕРЬ ── */

function DoorButton({ label, icon, disabled, onClick }) {
	return (
		<div
			onClick={disabled ? undefined : onClick}
			style={{
				opacity: disabled ? 0.3 : 1,
				cursor: disabled ? 'not-allowed' : 'pointer',
				transition: 'transform 0.2s ease, box-shadow 0.2s ease',
				borderRadius: 8,
				aspectRatio: '1 / 1.75',
				overflow: 'hidden',
			}}
			onMouseEnter={e => { if (!disabled) { e.currentTarget.style.transform = 'scale(1.02)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.4)' } }}
			onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}
		>
			<DoorSvg label={label} icon={icon} style={{display:'block',width:'100%',height:'100%'}} />
		</div>
	)
}

	/* ── OAuth callback ── */

	export function OAuthCallback() {
		const [sp] = useSearchParams()
		const navigate = useNavigate()
		const [err, setErr] = useState()

		const params = new URLSearchParams(window.location.search)
		const authParam = sp.get('auth') || params.get('auth')
		const errorParam = sp.get('error') || params.get('error')

		useEffect(() => {
			if (errorParam) { setErr('Ошибка: ' + errorParam); return }
			if (!authParam) { setErr('Нет данных авторизации'); return }
			try {
				const auth = JSON.parse(atob(authParam))
				setAuthToken(auth)
				navigate('/', { replace: true })
			} catch (e) {
				setErr('Ошибка авторизации: ' + e.message)
			}
		}, [authParam, errorParam, navigate])

	return (
		<div>
			{err
				? <div style={{ color: 'red' }}>{err}</div>
				: <div>Вход…</div>
			}
		</div>
	)
}

/* ── Иконки провайдеров ── */

function GoogleIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 48 48">
			<path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
			<path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
			<path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
			<path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
		</svg>
	)
}

function FacebookIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 48 48">
			<circle cx="24" cy="24" r="20" fill="#1877F2"/>
			<path fill="#FFF" d="M26 37v-11h4l1-5h-5v-3c0-1.5.5-3 3-3h2v-5h-3c-4 0-7 2.5-7 7v4h-4v5h4v11h5z"/>
		</svg>
	)
}

function YandexIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 48 48">
			<circle cx="24" cy="24" r="20" fill="#FC3F1D"/>
			<path fill="#FFF" d="M25.8 10h-3.6c-5.1 0-8.2 3.2-8.2 8.1 0 4.8 2.5 7.3 6.4 9.1l-4.4 10.3h4.5l3.7-9.3 1.3-.5 3.8 9.8h4.5l-5-12.5c3.9-2.2 5.8-5.4 5.8-9.3C34 13.6 31 10 25.8 10zm-1.8 13.1c-2.1 0-4.5-1.2-4.5-5.6 0-3.7 1.8-5.3 4.3-5.3 2.8 0 4.5 1.8 4.5 5.5 0 3.4-1.8 5.4-4.3 5.4z"/>
		</svg>
	)
}

function VkIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 48 48">
			<path fill="#0077FF" d="M24 4C12.954 4 4 12.954 4 24s8.954 20 20 20 20-8.954 20-20S35.046 4 24 4z"/>
			<path fill="#FFF" d="M25.4 33.4c-8.6 0-13.5-5.9-13.7-15.7h4.3c.1 7.2 3.3 10.3 5.8 10.9V17.7h4.1v6.2c2.4-.3 5-3.1 5.8-6.2h4c-.7 3.4-3.2 6.2-5.9 7.3 2.7 1.3 7 4.8 8.2 11.4h-4.3c-1.2-4.4-4.3-7.4-8.2-7.8v7.8h-.1z"/>
		</svg>
	)
}

function TelegramIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 48 48">
			<path fill="#26A5E4" d="M24 4C12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20S35.045 4 24 4z"/>
			<path fill="#FFF" d="M33.235 14.644L14.05 22.613c-.996.406-.874 1.694.16 1.943l4.86 1.166 1.88 5.914c.235.74 1.115.92 1.611.332l2.43-2.884a.6.6 0 0 1 .668-.18l5.242 1.995c.74.28 1.44-.434 1.074-1.135l-5.836-13.07c-.27-.604-1.066-.705-1.5-.195z"/>
		</svg>
	)
}
