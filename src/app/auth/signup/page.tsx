'use client'

import { AuthForm } from '@/components/AuthForm'

export default function SignUpPage() {
  return (
    <main className="min-h-screen bg-[#08070a] flex flex-col items-center justify-center p-6">
      <div className="mb-10 text-center">
        <h1 className="text-5xl font-light tracking-tighter text-white">Mysterious</h1>
        <div className="mt-4 h-px w-12 bg-gradient-to-r from-transparent via-[#b99052]/40 to-transparent mx-auto" />
        <p className="mt-3 text-xs tracking-[0.3em] text-[#eee7db]/24">注册</p>
      </div>

      <AuthForm mode="signup" />

      <a
        href="/"
        className="mt-12 text-xs tracking-[0.16em] text-[#eee7db]/18 hover:text-[#eee7db]/42 transition-colors"
      >
        返回首页
      </a>
    </main>
  )
}
