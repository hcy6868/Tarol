'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface AuthFormProps {
  mode: 'login' | 'signup'
}

export function AuthForm({ mode }: AuthFormProps) {
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const isLogin = mode === 'login'

  const handleEmailLogin = async () => {
    if (!email || !password) {
      setError('请填写邮箱和密码')
      return
    }
    setLoading(true)
    setError('')

    const { error: err } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (err) {
      setError(err.message === 'Invalid login credentials'
        ? '邮箱或密码错误'
        : err.message)
      setLoading(false)
    } else {
      window.location.href = '/'
    }
  }

  const handleMagicLink = async () => {
    if (!email) {
      setError('请填写邮箱地址')
      return
    }
    setLoading(true)
    setError('')

    const { error: err } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin + '/auth/callback',
      },
    })

    if (err) {
      setError('发送失败，请稍后重试')
      setLoading(false)
    } else {
      setMessage('登录链接已发送到你的邮箱，请查收')
      setLoading(false)
    }
  }

  const handleSignUp = async () => {
    if (!email || !password) {
      setError('请填写邮箱和密码')
      return
    }
    if (password.length < 6) {
      setError('密码至少需要 6 位')
      return
    }
    if (password !== confirmPassword) {
      setError('两次密码不一致')
      return
    }

    setLoading(true)
    setError('')

    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin + '/auth/callback',
      },
    })

    if (err) {
      setError(err.message.includes('already')
        ? '该邮箱已注册，请直接登录'
        : err.message)
      setLoading(false)
    } else if (data.user?.identities?.length === 0) {
      setError('该邮箱已注册，请直接登录')
      setLoading(false)
    } else if (!data.user) {
      setError('注册失败，请稍后重试')
      setLoading(false)
    } else {
      setMessage('注册成功！请检查邮箱中的确认链接。')
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isLogin) {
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

        {error && (
          <p className="text-xs text-[#d55a4a]/80">{error}</p>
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
          {loading ? '处理中...' : isLogin ? '登录' : '注册'}
        </button>
      </form>

      {isLogin && (
        <button
          type="button"
          onClick={handleMagicLink}
          disabled={loading}
          className="mt-4 w-full py-2.5 text-xs tracking-[0.16em] border border-[#eee7db]/12 text-[#d8b46f]/50 hover:text-[#d8b46f] hover:border-[#eee7db]/22 transition-all"
        >
          发送魔法链接登录
        </button>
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
