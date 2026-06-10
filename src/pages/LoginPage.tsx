import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Lock, Mail, Download, UserPlus, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth, getErrorMessage } from '@/contexts/auth'

/* @section: login-page */
export default function LoginPage() {
  const navigate      = useNavigate()
  const location      = useLocation()
  const { authError } = useAuth()
  const videoRef      = useRef<HTMLVideoElement>(null)

  // ── Login state ────────────────────────────────────────────────────────────
  const [email,       setEmail]       = useState('')
  const [password,    setPassword]    = useState('')
  const [showPass,    setShowPass]    = useState(false)
  const [loading,     setLoading]     = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [videoFailed, setVideoFailed] = useState(false)

  // ── Forgot-password state ───────────────────────────────────────────────────
  const [showReset,    setShowReset]    = useState(false)
  const [resetEmail,   setResetEmail]   = useState('')
  const [resetLoading, setResetLoading] = useState(false)
  const [resetSent,    setResetSent]    = useState(false)
  const [resetError,   setResetError]   = useState<string | null>(null)

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard'

  // ── Guarantee video autoplay on mount ─────────────────────────────────────
  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    vid.muted = true
    vid.loop  = true
    vid.play().catch(() => {
      // Browser may block; video is already set to autoPlay via attribute
    })
  }, [])

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      setSubmitError('Enter your email and password.')
      return
    }
    setLoading(true)
    setSubmitError(null)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      })
      if (error) throw error
      navigate(redirectTo, { replace: true })
    } catch (error) {
      setSubmitError(getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = resetEmail.trim().toLowerCase()
    if (!trimmed) { setResetError('Enter your email address.'); return }
    setResetLoading(true)
    setResetError(null)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: window.location.origin + '/#/reset-password',
      })
      if (error) throw error
      setResetSent(true)
    } catch (err) {
      setResetError(getErrorMessage(err))
    } finally {
      setResetLoading(false)
    }
  }

  const handleDownloadApk = () => {
    // Link to the APK when available; for now opens a placeholder
    const apkUrl = '/downloads/britium-express.apk'
    const a = document.createElement('a')
    a.href = apkUrl
    a.download = 'Britium-Express.apk'
    a.click()
  }

  const displayError = submitError || authError

  // ── Shared styles ──────────────────────────────────────────────────────────
  const inputStyle: React.CSSProperties = {
    width: '100%',
    paddingTop: '0.6rem',
    paddingBottom: '0.6rem',
    paddingRight: 14,
    borderRadius: 10,
    background: 'rgba(255,255,255,0.055)',
    border: '1px solid rgba(255,255,255,0.11)',
    color: '#fff',
    fontSize: '0.875rem',
    outline: 'none',
    boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.6875rem',
    fontWeight: 500,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    marginBottom: '0.375rem',
  }

  return (
    /* @section: login-root */
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden">

      {/* ── Video background ─────────────────────────────────────────────────── */}
      {!videoFailed && (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          onError={() => setVideoFailed(true)}
          onCanPlay={() => {
            videoRef.current?.play().catch(() => {})
          }}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ zIndex: 0 }}
        >
          <source src="/BACKGROUND.mp4" type="video/mp4" />
        </video>
      )}

      {/* ── Fallback gradient ─────────────────────────────────────────────────── */}
      {videoFailed && (
        <div
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at 20% 40%, #0d2a4a 0%, #060e1a 55%, #0a1628 100%)',
            zIndex: 0,
          }}
        />
      )}

      {/* ── Dark overlay ──────────────────────────────────────────────────────── */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(160deg, rgba(6,14,26,0.80) 0%, rgba(10,22,40,0.72) 50%, rgba(13,30,53,0.82) 100%)',
          zIndex: 1,
        }}
      />

      {/* ── Vignette ─────────────────────────────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)',
          zIndex: 2,
        }}
      />

      {/* ── Login card ───────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative w-full mx-4 sm:mx-auto"
        style={{ maxWidth: 420, zIndex: 10 }}
      >
        <div
          className="rounded-2xl"
          style={{
            background: 'rgba(10,20,38,0.88)',
            border: '1px solid rgba(245,200,66,0.18)',
            boxShadow: '0 24px 56px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.04) inset',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            padding: '2rem 2rem 1.75rem',
          }}
        >

          {/* ── Branding ────────────────────────────────────────────────────── */}
          <div className="flex flex-col items-center mb-7">
            {/* Large circular logo with prominent gold ring */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.4, ease: 'backOut' }}
              className="mb-4"
              style={{
                width: 108,
                height: 108,
                borderRadius: '50%',
                overflow: 'hidden',
                flexShrink: 0,
                boxShadow: '0 12px 36px rgba(0,0,0,0.65)',
              }}
            >
              <img
                src="/logo.png"
                alt="Britium Express"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </motion.div>

            <h1
              style={{
                fontSize: '1.0625rem',
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '0.06em',
                margin: 0,
              }}
            >
              BRITIUM EXPRESS
            </h1>
            <p
              style={{
                fontSize: '0.6875rem',
                fontWeight: 400,
                color: 'rgba(255,255,255,0.38)',
                letterSpacing: '0.12em',
                marginTop: 3,
                fontFamily: 'JetBrains Mono, monospace',
                textTransform: 'uppercase',
              }}
            >
              Enterprise Portal
            </p>
          </div>

          {/* ── Forgot-password panel (animated) ────────────────────────────── */}
          <AnimatePresence mode="wait">
            {showReset ? (
              <motion.div
                key="reset"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                {/* Back button */}
                <button
                  type="button"
                  onClick={() => { setShowReset(false); setResetSent(false); setResetError(null); setResetEmail('') }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    background: 'none',
                    border: 'none',
                    color: 'rgba(255,255,255,0.4)',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    padding: 0,
                    marginBottom: '1rem',
                  }}
                >
                  <ArrowLeft size={13} /> Back to Sign In
                </button>

                {resetSent ? (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 10,
                      padding: '1.5rem 1rem',
                      textAlign: 'center',
                    }}
                  >
                    <CheckCircle2 size={40} style={{ color: '#4ade80' }} />
                    <p style={{ color: '#fff', fontWeight: 600, fontSize: '0.9375rem', margin: 0 }}>
                      Reset link sent!
                    </p>
                    <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.8125rem', margin: 0 }}>
                      Check your email inbox for the password reset link.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                    <div>
                      <p
                        style={{
                          fontSize: '0.8rem',
                          color: 'rgba(255,255,255,0.55)',
                          marginBottom: '0.75rem',
                        }}
                      >
                        Enter your registered email and we'll send you a password reset link.
                      </p>
                      <label style={labelStyle}>Email Address</label>
                      <div style={{ position: 'relative' }}>
                        <Mail
                          size={14}
                          style={{
                            position: 'absolute', left: 12, top: '50%',
                            transform: 'translateY(-50%)',
                            color: 'rgba(255,255,255,0.28)',
                          }}
                        />
                        <input
                          type="email"
                          value={resetEmail}
                          onChange={e => setResetEmail(e.target.value)}
                          style={{ ...inputStyle, paddingLeft: 34 }}
                          placeholder="ops@britiumventures.com"
                          autoComplete="email"
                          disabled={resetLoading}
                        />
                      </div>
                    </div>

                    {resetError && (
                      <div
                        style={{
                          borderRadius: 10, padding: '0.5rem 0.875rem',
                          fontSize: '0.8125rem',
                          background: 'rgba(239,68,68,0.1)',
                          border: '1px solid rgba(239,68,68,0.28)',
                          color: '#fca5a5',
                        }}
                      >
                        {resetError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={resetLoading}
                      style={{
                        width: '100%',
                        paddingTop: '0.7rem',
                        paddingBottom: '0.7rem',
                        borderRadius: 10,
                        background: resetLoading
                          ? 'rgba(245,200,66,0.5)'
                          : 'linear-gradient(135deg,#F5C842,#D4AF37)',
                        border: 'none',
                        color: '#0A1628',
                        fontSize: '0.875rem',
                        fontWeight: 700,
                        letterSpacing: '0.03em',
                        cursor: resetLoading ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                      }}
                    >
                      {resetLoading ? (
                        <>
                          <span
                            style={{
                              width: 14, height: 14,
                              border: '2px solid rgba(10,22,40,0.25)',
                              borderTopColor: '#0A1628',
                              borderRadius: '50%',
                              display: 'inline-block',
                              animation: '_spin 0.75s linear infinite',
                            }}
                          />
                          Sending…
                        </>
                      ) : (
                        <>
                          <KeyRound size={14} /> Send Reset Link
                        </>
                      )}
                    </button>
                  </form>
                )}
              </motion.div>

            ) : (

              /* ── Main login form ──────────────────────────────────────────── */
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>

                  {/* Error banner */}
                  {displayError && (
                    <div
                      role="alert"
                      style={{
                        borderRadius: 10, padding: '0.5rem 0.875rem',
                        fontSize: '0.8125rem',
                        background: 'rgba(239,68,68,0.1)',
                        border: '1px solid rgba(239,68,68,0.28)',
                        color: '#fca5a5',
                      }}
                    >
                      {displayError}
                    </div>
                  )}

                  {/* Email */}
                  <div>
                    <label style={labelStyle}>Email Address</label>
                    <div style={{ position: 'relative' }}>
                      <Mail
                        size={14}
                        style={{
                          position: 'absolute', left: 12, top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'rgba(255,255,255,0.28)',
                        }}
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        style={{ ...inputStyle, paddingLeft: 34 }}
                        placeholder="ops@britiumventures.com"
                        autoComplete="email"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* Password + Forgot link */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                      <label style={{ ...labelStyle, marginBottom: 0 }}>Password</label>
                      <button
                        type="button"
                        onClick={() => { setShowReset(true); setSubmitError(null) }}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.6875rem',
                          color: 'rgba(245,200,66,0.70)',
                          letterSpacing: '0.04em',
                          padding: 0,
                          transition: 'color 0.2s',
                        }}
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <Lock
                        size={14}
                        style={{
                          position: 'absolute', left: 12, top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'rgba(255,255,255,0.28)',
                        }}
                      />
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        style={{
                          ...inputStyle,
                          paddingLeft: 34,
                          paddingRight: 40,
                          fontFamily: 'JetBrains Mono, monospace',
                        }}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        style={{
                          position: 'absolute', right: 12, top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none', border: 'none',
                          cursor: 'pointer',
                          color: 'rgba(255,255,255,0.3)',
                          padding: 0,
                          display: 'flex', alignItems: 'center',
                        }}
                      >
                        {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Sign In button */}
                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      width: '100%',
                      paddingTop: '0.7rem',
                      paddingBottom: '0.7rem',
                      borderRadius: 10,
                      background: loading
                        ? 'rgba(245,200,66,0.5)'
                        : 'linear-gradient(135deg,#F5C842,#D4AF37)',
                      border: 'none',
                      color: '#0A1628',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      letterSpacing: '0.03em',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      boxShadow: loading ? 'none' : '0 6px 20px rgba(245,200,66,0.28)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      marginTop: '0.25rem',
                      transition: 'opacity 0.2s',
                    }}
                  >
                    {loading ? (
                      <>
                        <span
                          style={{
                            width: 14, height: 14,
                            border: '2px solid rgba(10,22,40,0.25)',
                            borderTopColor: '#0A1628',
                            borderRadius: '50%',
                            display: 'inline-block',
                            animation: '_spin 0.75s linear infinite',
                          }}
                        />
                        Signing in…
                      </>
                    ) : (
                      'Sign In to Portal'
                    )}
                  </button>

                  {/* Divider */}
                  <div
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      marginTop: '0.125rem',
                    }}
                  >
                    <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
                    <span style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.05em' }}>OR</span>
                    <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
                  </div>

                  {/* Sign Up button */}
                  <button
                    type="button"
                    onClick={() => navigate('/register')}
                    style={{
                      width: '100%',
                      paddingTop: '0.65rem',
                      paddingBottom: '0.65rem',
                      borderRadius: 10,
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.18)',
                      color: 'rgba(255,255,255,0.75)',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      letterSpacing: '0.02em',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                      transition: 'border-color 0.2s, color 0.2s',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.35)'
                      ;(e.currentTarget as HTMLButtonElement).style.color = '#fff'
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.18)'
                      ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.75)'
                    }}
                  >
                    <UserPlus size={14} />
                    Create Account
                  </button>

                  {/* Download APK button */}
                  <button
                    type="button"
                    onClick={handleDownloadApk}
                    style={{
                      width: '100%',
                      paddingTop: '0.6rem',
                      paddingBottom: '0.6rem',
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.09)',
                      color: 'rgba(255,255,255,0.45)',
                      fontSize: '0.8125rem',
                      fontWeight: 500,
                      letterSpacing: '0.02em',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                      transition: 'background 0.2s, color 0.2s',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLButtonElement).style.background = 'rgba(245,200,66,0.07)'
                      ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(245,200,66,0.75)'
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'
                      ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.45)'
                    }}
                  >
                    <Download size={13} />
                    Download Mobile App (APK)
                  </button>

                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Footer ──────────────────────────────────────────────────────── */}
          <div
            style={{
              marginTop: '1.25rem',
              paddingTop: '1rem',
              borderTop: '1px solid rgba(255,255,255,0.07)',
              textAlign: 'center',
            }}
          >
            <p style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.25)', margin: 0 }}>
              Authorised personnel only · Britium Ventures
            </p>
            <p
              style={{
                fontSize: '0.625rem',
                color: 'rgba(255,255,255,0.15)',
                margin: '4px 0 0',
                fontFamily: 'JetBrains Mono, monospace',
              }}
            >
              v2026 · Enterprise Portal
            </p>
          </div>

        </div>
      </motion.div>
    </div>
  )
}
