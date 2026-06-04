import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from "react-router-dom"
import { setAuthToken } from 'azlib/common.mjs'

const providers = [
	{ id: 'google', label: 'Google' },
	{ id: 'facebook', label: 'Facebook', disabled: true },
	{ id: 'yandex', label: 'Яндекс', disabled: true },
	{ id: 'vk', label: 'VK', disabled: true },
]

export default function LoginPage() {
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
				Войти через
			</div>

			<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
				{providers.map(p => (
					<DoorButton
						key={p.id}
						label={p.label}
						icon={p.label === 'Google' ? <GoogleIcon /> : p.label === 'Facebook' ? <FacebookIcon /> : p.label === 'Яндекс' ? <YandexIcon /> : <VkIcon />}
						disabled={p.disabled}
						onClick={() => { window.location.href = `/app/ext/user/oauth/login?provider=${p.id}` }}
					/>
				))}
			</div>
		</div>
	)
}

/* ── КНОПКА-ДВЕРЬ ── */

const wood = { panel: '#7a5230', accent: '#c8a87c' }

function DoorButton({ label, icon, disabled, onClick }) {
	return (
		<div
			onClick={disabled ? undefined : onClick}
			style={{
				opacity: disabled ? 0.3 : 1,
				cursor: disabled ? 'not-allowed' : 'pointer',
				transition: 'transform 0.2s ease, box-shadow 0.2s ease',
			}}
			onMouseEnter={e => { if (!disabled) { e.currentTarget.style.transform = 'scale(1.02)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.4)' } }}
			onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}
		>
			{/* дверь */}
			<div style={{
				position: 'relative',
				aspectRatio: '1 / 1.75',
				borderRadius: '6px 6px 4px 4px',
				background: `linear-gradient(180deg, ${wood.panel}, #3a1f0a)`,
				border: '2px solid #1a0e05',
				boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.06), 0 4px 12px rgba(0,0,0,0.3)',
				overflow: 'hidden',
			}}>
				{/* толстая правая кромка */}
				<div style={{
					position: 'absolute',
					top: -2, right: -2, bottom: -2,
					width: 16,
					background: 'linear-gradient(90deg, #5a3410, #3a2008)',
					boxShadow: 'inset 1px 0 0 rgba(255,255,255,0.06)',
					borderLeft: '1px solid #1a0e05',
					borderRadius: '0 6px 4px 0',
				}}/>
				{/* верхняя филёнка */}
				<div style={{
					position: 'absolute',
					top: 10, left: 10, right: 10,
					height: 52,
					borderRadius: 3,
					background: `linear-gradient(135deg, ${wood.panel}, #2a1505)`,
					boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5), inset 0 -1px 0 rgba(255,255,255,0.05), 0 1px 0 rgba(255,255,255,0.04)',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}>
					{/* герб на щите */}
					<div style={{
						width: 30,
						height: 34,
						background: 'linear-gradient(135deg, #2a1a08, #1a0e05)',
						clipPath: 'polygon(25% 0%, 75% 0%, 100% 10%, 100% 70%, 80% 95%, 50% 100%, 20% 95%, 0% 70%, 0% 10%)',
						display: 'flex',
						alignItems: 'flex-start',
						justifyContent: 'center',
						paddingTop: 5,
						border: '1px solid rgba(200,168,124,0.3)',
						boxShadow: 'inset 0 0 6px rgba(0,0,0,0.4)',
					}}>
						{icon}
					</div>
				</div>

				{/* средний переплёт */}
				<div style={{
					position: 'absolute',
					top: 68, left: 4, right: 4,
					height: 6,
					borderRadius: 1,
					background: 'linear-gradient(180deg, #1a0e05, #0d0702)',
					boxShadow: '0 1px 0 rgba(255,255,255,0.04)',
				}}/>

				{/* нижняя филёнка */}
				<div style={{
					position: 'absolute',
					top: 78, left: 10, right: 10,
					bottom: 10,
					borderRadius: 3,
					background: `linear-gradient(135deg, ${wood.panel}, #2a1505)`,
					boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5), inset 0 -1px 0 rgba(255,255,255,0.05), 0 1px 0 rgba(255,255,255,0.04)',
					display: 'flex',
					alignItems: 'flex-start',
					justifyContent: 'center',
					paddingTop: 6,
				}}>
					{/* табличка с названием — старая тёмная бронза с патиной */}
					<div style={{
						padding: '5px 14px',
						borderRadius: 4,
						background: 'linear-gradient(180deg, #4a3a1e, #2a2a14 40%, #1a1808)',
						border: '1px solid #1a1a0a',
						boxShadow: 'inset 0 1px 0 rgba(120,100,40,0.12), 0 2px 4px rgba(0,0,0,0.5)',
						position: 'relative',
					}}>
						<span style={{
							fontFamily: 'Cinzel, serif',
							fontSize: 11,
							fontWeight: 600,
							letterSpacing: 1.5,
							color: '#8a7a5a',
							textShadow: '0 1px 0 rgba(0,0,0,0.5)',
							textTransform: 'uppercase',
						}}>{label}</span>
						{/* гвоздики */}
						<div style={{position:'absolute',top:-2,left:-2,width:4,height:4,borderRadius:'50%',background:'#3a2a14',boxShadow:'0 0 2px rgba(0,0,0,0.5)'}}/>
						<div style={{position:'absolute',top:-2,right:-2,width:4,height:4,borderRadius:'50%',background:'#3a2a14',boxShadow:'0 0 2px rgba(0,0,0,0.5)'}}/>
						<div style={{position:'absolute',bottom:-2,left:-2,width:4,height:4,borderRadius:'50%',background:'#3a2a14',boxShadow:'0 0 2px rgba(0,0,0,0.5)'}}/>
						<div style={{position:'absolute',bottom:-2,right:-2,width:4,height:4,borderRadius:'50%',background:'#3a2a14',boxShadow:'0 0 2px rgba(0,0,0,0.5)'}}/>
					</div>
				</div>

				{/* замок с нажимной ручкой (единая планка) */}
				<div style={{
					position: 'absolute',
					right: 2,
					top: '60%',
					marginTop: -14,
				}}>
					{/* вертикальная планка */}
					<div style={{
						width: 7,
						height: 28,
						borderRadius: '2px 0 0 2px',
						background: 'linear-gradient(180deg, #5a3d1e, #2a1a0a 50%, #150a04)',
						boxShadow: '0 1px 3px rgba(0,0,0,0.5), inset 0 1px 0 rgba(100,70,30,0.2), inset 0 -1px 0 rgba(0,0,0,0.4)',
						position: 'relative',
					}}>
						{/* рычаг */}
						<div style={{
							position: 'absolute',
							top: 3,
							right: 7,
							width: 14,
							height: 4,
							borderRadius: '2px 0 0 2px',
							background: 'linear-gradient(180deg, #6b4a20, #3a2010)',
							boxShadow: '0 1px 2px rgba(0,0,0,0.5), inset 0 1px 0 rgba(100,70,30,0.2)',
							transform: 'rotate(5deg)',
							transformOrigin: 'right center',
						}}/>
						{/* замочная скважина */}
						<div style={{
							position: 'absolute',
							top: 11,
							left: '50%',
							marginLeft: -3.5,
						}}>
							<svg width="7" height="9" viewBox="0 0 7 9">
								<circle cx="3.5" cy="2.5" r="2" fill="#1a0e05"/>
								<rect x="2" y="4" width="3" height="4" rx="0.5" fill="#1a0e05"/>
							</svg>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

/* ── OAuth callback ── */

export function OAuthCallback() {
	const [sp] = useSearchParams()
	const navigate = useNavigate()
	const [err, setErr] = useState()
	const authParam = sp.get('auth')

	useEffect(() => {
		if (!authParam) { setErr('Нет данных авторизации'); return }
		try {
			const auth = JSON.parse(atob(authParam))
			setAuthToken(auth)
			navigate('/', { replace: true })
		} catch (e) {
			setErr('Ошибка авторизации: ' + e.message)
		}
	}, [authParam, navigate])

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
