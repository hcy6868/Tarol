'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'

interface AuthFormProps {
  mode: 'login' | 'signup'
}

interface PendingLoginVerification {
  email: string
  userId?: string
}

const TRUSTED_DEVICE_KEY_PREFIX = 'mysterious_trusted_device_'

function getTrustedDeviceKey(userId: string) {
  return `${TRUSTED_DEVICE_KEY_PREFIX}${userId}`
}

function isTrustedDevice(userId: string) {
  if (typeof window === 'undefined') return false
  return localStorage.getItem(getTrustedDeviceKey(userId)) === '1'
}

function trustDevice(userId: string) {
  if (typeof window === 'undefined') return
  localStorage.setItem(getTrustedDeviceKey(userId), '1')
}

function getSendEmailErrorMessage(error: { message?: string; status?: number } | null | undefined) {
  const message = error?.message ?? ''

  if (error?.status === 429 || /rate limit|too many|over_email_send_rate_limit/i.test(message)) {
    return '验证邮件发送太频繁了，请稍后再试。'
  }

  return '发送失败，请稍后重试'
}

export function AuthForm({ mode }: AuthFormProps) {
  const supabase = createClient()
  const { signInAsGuest } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [signupCodeEmail, setSignupCodeEmail] = useState('')
  const [signupCodePassword, setSignupCodePassword] = useState('')
  const [pendingLoginVerification, setPendingLoginVerification] = useState<PendingLoginVerification | null>(null)
  const [loginVerificationCode, setLoginVerificationCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isResending, setIsResending] = useState(false)
  const [isSendingCode, setIsSendingCode] = useState(false)
  const [alreadyRegistered, setAlreadyRegistered] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (resendCooldown <= 0) {
      if (cooldownRef.current) clearInterval(cooldownRef.current)
      return
    }
    cooldownRef.current = setInterval(() => {
      setResendCooldown((c) => c - 1)
    }, 1000)
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current)
    }
  }, [resendCooldown])

  const isLogin = mode === 'login'
  const isLoginVerifying = isLogin && Boolean(pendingLoginVerification)

  const validateSignupFields = () => {
    if (!email || !password) {
      setError('请填写邮箱和密码')
      return false
    }
    if (password.length < 6) {
      setError('密码至少需要 6 位')
      return false
    }
    if (password !== confirmPassword) {
      setError('两次密码不一致')
      return false
    }
    return true
  }

  const sendLoginVerificationCode = async (targetEmail: string) => {
    return supabase.auth.signInWithOtp({
      email: targetEmail,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin + '/auth/callback',
      },
    })
  }

  const handleEmailLogin = async () => {
    if (!email || !password) {
      setError('请填写邮箱和密码')
      return
    }
    setLoading(true)
    setError('')

    const { data, error: err } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (err) {
      setError(err.message === 'Invalid login credentials'
        ? '邮箱或密码错误'
        : err.message)
      setLoading(false)
    } else if (data.user && isTrustedDevice(data.user.id)) {
      window.location.href = '/'
    } else if (data.user) {
      await supabase.auth.signOut()
      const { error: otpError } = await sendLoginVerificationCode(email)

      if (otpError) {
        setError(getSendEmailErrorMessage(otpError))
      } else {
        setPendingLoginVerification({ email, userId: data.user.id })
        setLoginVerificationCode('')
        setMessage('检测到新设备，验证码已发送到你的邮箱。没收到的话，请等待倒计时结束后再发。')
        setResendCooldown(60)
      }
      setLoading(false)
    } else {
      setError('登录失败，请稍后重试')
      setLoading(false)
    }
  }

  const handleEmailCodeLogin = async () => {
    if (!email) {
      setError('请填写邮箱地址')
      return
    }
    setLoading(true)
    setError('')

    const { error: err } = await sendLoginVerificationCode(email)

    if (err) {
      setError(getSendEmailErrorMessage(err))
      setLoading(false)
    } else {
      setPendingLoginVerification({ email })
      setLoginVerificationCode('')
      setMessage('验证码已发送到你的邮箱，请查收')
      setResendCooldown(60)
      setLoading(false)
    }
  }

  const handleResendConfirmation = async () => {
    if (!email) {
      setError('请填写邮箱地址')
      return
    }
    setIsResending(true)
    setError('')

    const { error: err } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: window.location.origin + '/auth/callback',
      },
    })

    if (err) {
      setError(getSendEmailErrorMessage(err))
    } else {
      setMessage('验证码已重新发送，请查收')
      setResendCooldown(60)
    }
    setIsResending(false)
  }

  const handleSendSignupCode = async () => {
    if (!validateSignupFields()) return

    setIsSendingCode(true)
    setError('')
    setMessage('')
    setAlreadyRegistered(false)

    const shouldResend = codeSent && signupCodeEmail === email
    const result = shouldResend
      ? await supabase.auth.resend({
          type: 'signup',
          email,
          options: {
            emailRedirectTo: window.location.origin + '/auth/callback',
          },
        })
      : await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + '/auth/callback',
          },
        })

    if (result.error) {
      setError(result.error.message.includes('already')
        ? '该邮箱已注册，请直接登录'
        : getSendEmailErrorMessage(result.error))
      setAlreadyRegistered(result.error.message.includes('already'))
    } else if (!shouldResend && 'data' in result && result.data.user?.identities?.length === 0) {
      setError('该邮箱已注册，请直接登录；如果还没验证，可以重新发送验证码')
      setAlreadyRegistered(true)
    } else {
      setCodeSent(true)
      setSignupCodeEmail(email)
      setSignupCodePassword(password)
      setMessage('验证码已发送到你的邮箱。没收到的话，请等待倒计时结束后再发。')
      setResendCooldown(60)
    }

    setIsSendingCode(false)
  }

  const handleSignUp = async () => {
    if (!validateSignupFields()) return
    if (!verificationCode.trim()) {
      setError('请输入邮箱验证码')
      return
    }
    if (!codeSent || signupCodeEmail !== email || signupCodePassword !== password) {
      setError('请先发送当前邮箱和密码对应的验证码')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')
    setAlreadyRegistered(false)

    const { data, error: err } = await supabase.auth.verifyOtp({
      email,
      token: verificationCode.trim(),
      type: 'email',
    })

    if (err) {
      setError('验证码错误或已过期，请检查后重试')
      setLoading(false)
    } else if (data.user) {
      trustDevice(data.user.id)
      window.location.href = '/'
    } else {
      setError('注册失败，请稍后重试')
      setLoading(false)
    }
  }

  const handleResendLoginCode = async () => {
    if (!pendingLoginVerification) return

    setIsResending(true)
    setError('')

    const { error: err } = await sendLoginVerificationCode(pendingLoginVerification.email)

    if (err) {
      setError(getSendEmailErrorMessage(err))
    } else {
      setMessage('验证码已重新发送，请查收')
      setResendCooldown(60)
    }
    setIsResending(false)
  }

  const handleVerifyLoginCode = async () => {
    if (!pendingLoginVerification) return
    if (!loginVerificationCode.trim()) {
      setError('请输入邮箱验证码')
      return
    }

    setLoading(true)
    setError('')

    const { data, error: err } = await supabase.auth.verifyOtp({
      email: pendingLoginVerification.email,
      token: loginVerificationCode.trim(),
      type: 'email',
    })

    if (err) {
      setError('验证码错误或已过期，请检查后重试')
      setLoading(false)
    } else if (data.user && (!pendingLoginVerification.userId || data.user.id === pendingLoginVerification.userId)) {
      trustDevice(data.user.id)
      window.location.href = '/'
    } else if (data.user) {
      await supabase.auth.signOut()
      setError('验证码账户不匹配，请重新登录')
      setLoading(false)
    } else {
      setError('验证失败，请稍后重试')
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoginVerifying) {
      handleVerifyLoginCode()
    } else if (isLogin) {
      handleEmailLogin()
    } else {
      handleSignUp()
    }
  }

  return (
    <div className="auth-card-enter mx-auto w-full max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="text-xs tracking-[0.2em] text-[#eee7db]/38">
            邮箱
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoginVerifying}
            className="mt-2 w-full border-0 border-b border-white/[0.14] bg-transparent py-2.5 text-[#f4ead9] placeholder:text-[#eee7db]/18 focus:border-[#eee7db]/46 transition-colors"
            placeholder="your@email.com"
            autoComplete="email"
          />
        </div>

        <div>
          <label className="text-xs tracking-[0.2em] text-[#eee7db]/38">
            密码
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoginVerifying}
            className="mt-2 w-full border-0 border-b border-white/[0.14] bg-transparent py-2.5 text-[#f4ead9] placeholder:text-[#eee7db]/18 focus:border-[#eee7db]/46 transition-colors"
            placeholder={isLogin ? '输入密码' : '至少 6 位'}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
          />
        </div>

        {!isLogin && (
          <div>
            <label className="text-xs tracking-[0.2em] text-[#eee7db]/38">
              确认密码
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-2 w-full border-0 border-b border-white/[0.14] bg-transparent py-2.5 text-[#f4ead9] placeholder:text-[#eee7db]/18 focus:border-[#eee7db]/46 transition-colors"
              placeholder="再次输入密码"
              autoComplete="new-password"
            />
          </div>
        )}

        {!isLogin && (
          <div>
            <label className="text-xs tracking-[0.2em] text-[#eee7db]/38">
              邮箱验证码
            </label>
            <div className="mt-2 flex gap-3">
              <input
                type="text"
                inputMode="numeric"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="min-w-0 flex-1 border-0 border-b border-white/[0.14] bg-transparent py-2.5 text-[#f4ead9] placeholder:text-[#eee7db]/18 focus:border-[#eee7db]/46 transition-colors"
                placeholder="输入验证码"
                autoComplete="one-time-code"
              />
              <button
                type="button"
                onClick={handleSendSignupCode}
                disabled={isSendingCode || loading || resendCooldown > 0}
                className="shrink-0 border-b border-[#eee7db]/18 px-1 text-xs tracking-[0.14em] text-[#d8b46f]/60 transition hover:border-[#eee7db]/32 hover:text-[#d8b46f] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isSendingCode ? '发送中'
                  : resendCooldown > 0 ? `${resendCooldown}s`
                  : codeSent ? '重新发送'
                  : '发送验证码'}
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-[#eee7db]/28">
              没收到？倒计时结束后可以重新发送。
            </p>
          </div>
        )}

        {isLoginVerifying && (
          <div>
            <label className="text-xs tracking-[0.2em] text-[#eee7db]/38">
              新设备验证码
            </label>
            <div className="mt-2 flex gap-3">
              <input
                type="text"
                inputMode="numeric"
                value={loginVerificationCode}
                onChange={(e) => setLoginVerificationCode(e.target.value)}
                className="min-w-0 flex-1 border-0 border-b border-white/[0.14] bg-transparent py-2.5 text-[#f4ead9] placeholder:text-[#eee7db]/18 focus:border-[#eee7db]/46 transition-colors"
                placeholder="输入验证码"
                autoComplete="one-time-code"
              />
              <button
                type="button"
                onClick={handleResendLoginCode}
                disabled={isResending || loading || resendCooldown > 0}
                className="shrink-0 border-b border-[#eee7db]/18 px-1 text-xs tracking-[0.14em] text-[#d8b46f]/60 transition hover:border-[#eee7db]/32 hover:text-[#d8b46f] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isResending ? '发送中'
                  : resendCooldown > 0 ? `${resendCooldown}s`
                  : '重新发送'}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs text-[#d55a4a]/80">{error}</p>
        )}
        {alreadyRegistered && (
          <button
            type="button"
            onClick={handleResendConfirmation}
            disabled={isResending || resendCooldown > 0}
            className="w-full py-2.5 text-xs tracking-[0.16em] border border-[#eee7db]/12 text-[#d8b46f]/50 hover:text-[#d8b46f] hover:border-[#eee7db]/22 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isResending ? '发送中...'
              : resendCooldown > 0 ? `重新发送 (${resendCooldown}s)`
              : '重新发送验证邮件'}
          </button>
        )}
        {message && (
          <p className="text-xs text-[#b99052]/80">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 text-sm font-semibold tracking-[0.2em] bg-[#f4ead9] text-[#17110b] hover:shadow-lg hover:shadow-[#b99052]/15 transition-all ${
            loading ? 'auth-btn-loading' : ''
          }`}
        >
          {loading ? '处理中...' : isLoginVerifying ? '验证并登录' : isLogin ? '登录' : '注册'}
        </button>
      </form>

      {isLogin && !isLoginVerifying && (
        <button
          type="button"
          onClick={handleEmailCodeLogin}
          disabled={loading}
          className="mt-4 w-full py-2.5 text-xs tracking-[0.16em] border border-[#eee7db]/12 text-[#d8b46f]/50 hover:text-[#d8b46f] hover:border-[#eee7db]/22 transition-all"
        >
          发送邮箱验证码登录
        </button>
      )}

      {isLogin && !isLoginVerifying && (
        <>
          <div className="mt-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-white/[0.06]" />
            <span className="text-[10px] text-[#eee7db]/16 tracking-[0.1em]">或</span>
            <div className="flex-1 h-px bg-white/[0.06]" />
          </div>
          <button
            type="button"
            onClick={signInAsGuest}
            className="mt-4 w-full py-2.5 text-xs tracking-[0.16em] border border-[#eee7db]/08 text-[#eee7db]/28 hover:text-[#eee7db]/55 hover:border-[#eee7db]/18 transition-all"
          >
            游客登录
          </button>
        </>
      )}

      <p className="mt-8 text-center text-xs text-[#eee7db]/28">
        {isLogin ? (
          <>
            还没有账号？{' '}
            <a href="/auth/signup" className="text-[#d8b46f]/50 hover:text-[#d8b46f] transition-colors">
              注册
            </a>
          </>
        ) : (
          <>
            已有账号？{' '}
            <a href="/auth/login" className="text-[#d8b46f]/50 hover:text-[#d8b46f] transition-colors">
              登录
            </a>
          </>
        )}
      </p>
    </div>
  )
}
