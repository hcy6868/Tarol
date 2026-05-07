import { PortalTransitionLink } from '@/components/PortalTransitionLink'

export default function Home() {
  return (
    <main className="min-h-screen bg-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl" />
      </div>

      <div
        className="relative z-10 text-center max-w-2xl animate-in fade-in duration-500"
        style={{
          animation: 'fadeInUp 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <div className="mb-8">
          <h1 className="text-7xl font-light tracking-tighter mb-4 text-white">Tarol</h1>
          <div className="h-1 w-16 bg-gradient-to-r from-purple-500 to-indigo-500 mx-auto rounded-full" />
        </div>

        <p className="text-xl text-gray-400 font-light mb-12 leading-relaxed">
          探索神秘的塔罗世界
          <br />
          让 AI 为你揭示命运的秘钥
        </p>

        <PortalTransitionLink
          href="/reading"
          className="inline-flex items-center justify-center px-8 py-4 bg-white text-black font-medium rounded-lg group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/20"
          style={{
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <span className="relative z-10">开始占卜</span>
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-indigo-500 opacity-0 group-hover:opacity-10 transition-opacity duration-300" />
        </PortalTransitionLink>
      </div>

      <div className="absolute bottom-8 text-center text-gray-500 text-sm font-light animate-pulse">
        点击开始探索
      </div>
    </main>
  )
}
