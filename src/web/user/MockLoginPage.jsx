import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { setAuthToken } from 'azlib/common.mjs'
import VictorianButton from '../cmn/button.jsx'

import londonBg from 'web/assets/london.jpg'

/**
 * Mock login page (dev only).
 *
 * Renders a text input for the mock loginId. Posts to
 * POST /app/ext/user/oauth/mock-login~auth. The server accepts
 * IDs that start with a capital letter and contain only
 * letters/digits/underscore/hyphen (max 32 chars).
 *
 * On success, setAuthToken() and navigate home (same as the
 * real providers' OAuthCallback flow).
 */
export default function MockLoginPage() {
    const navigate = useNavigate()
    const [sp] = useSearchParams()
    const initialError = sp.get('error')

    const [loginId, setLoginId] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [err, setErr] = useState(initialError || null)

    async function submit(e) {
        e?.preventDefault?.()
        if (!loginId.trim() || submitting) return
        setSubmitting(true)
        setErr(null)
        try {
            const resp = await fetch('/app/ext/user/oauth/mock-login~auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ loginId: loginId.trim() }),
            })
            if (!resp.ok) {
                const data = await resp.json().catch(() => ({ message: resp.statusText }))
                throw new Error(data.message || `HTTP ${resp.status}`)
            }
            const auth = await resp.json()
            setAuthToken(auth)
            navigate('/', { replace: true })
        } catch (e) {
            setErr(e.message)
            setSubmitting(false)
        }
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
            fontFamily: 'Cinzel, serif',
            textShadow: '0 2px 8px rgba(0,0,0,0.8)',
            padding: '2em 1em',
        }}>
            <div style={{
                width: '100%', maxWidth: 360,
                background: 'rgba(20,16,12,0.7)',
                border: '1px solid #5a4a3a',
                borderRadius: 8,
                padding: '24px 28px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            }}>
                <h1 style={{
                    fontSize: 18, fontWeight: 600, letterSpacing: 3,
                    textAlign: 'center', margin: '0 0 8px 0', color: '#c8b88a',
                    textTransform: 'uppercase',
                }}>
                    Mock Login
                </h1>
                <p style={{
                    fontSize: 12, fontStyle: 'italic', textAlign: 'center',
                    margin: '0 0 20px 0', color: '#9a8a6a',
                    fontFamily: 'Cormorant Garamond, serif',
                    textShadow: 'none',
                }}>
                    Dev only — введите любой login ID, начинающийся с заглавной буквы
                </p>

                <form onSubmit={submit}>
                    <input
                        type="text"
                        autoFocus
                        placeholder="Например: Sherlock"
                        value={loginId}
                        onChange={e => setLoginId(e.target.value)}
                        maxLength={32}
                        disabled={submitting}
                        style={{
                            width: '100%',
                            padding: '10px 12px',
                            fontSize: 16,
                            fontFamily: 'Cormorant Garamond, serif',
                            background: 'rgba(0,0,0,0.4)',
                            border: '1px solid #5a4a3a',
                            borderRadius: 4,
                            color: '#e8dcc8',
                            outline: 'none',
                            boxSizing: 'border-box',
                            textShadow: 'none',
                        }}
                    />
                    {err && (
                        <div style={{
                            marginTop: 12, padding: '8px 12px',
                            background: 'rgba(200,50,50,0.2)', border: '1px solid #c44',
                            borderRadius: 4, color: '#e88', fontSize: 12, textAlign: 'center',
                            fontFamily: 'Cormorant Garamond, serif', textShadow: 'none',
                        }}>
                            {err}
                        </div>
                    )}
                    <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <VictorianButton type="submit" disabled={!loginId.trim() || submitting} variant="gold">
                            {submitting ? 'Вход…' : 'Войти'}
                        </VictorianButton>
                        <VictorianButton onClick={() => navigate('/')} variant="wood" type="button">
                            Отмена
                        </VictorianButton>
                    </div>
                </form>

                <div style={{
                    marginTop: 24, paddingTop: 16,
                    borderTop: '1px solid #3a2a1a',
                    fontSize: 11, color: '#7a6a4a', textAlign: 'center',
                    fontFamily: 'Cormorant Garamond, serif',
                    fontStyle: 'italic', textShadow: 'none', lineHeight: 1.5,
                }}>
                    Правила: латиница, начинается с заглавной,<br />
                    допустимы буквы/цифры/_/-, до 32 символов.<br />
                    Например: <code style={{ color: '#c8b88a' }}>Sherlock</code>, <code style={{ color: '#c8b88a' }}>Dr_Watson</code>
                </div>
            </div>
        </div>
    )
}
