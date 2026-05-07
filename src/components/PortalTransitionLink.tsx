'use client'

import { MouseEvent, ReactNode, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface PortalTransitionLinkProps {
  href: string
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}

export function PortalTransitionLink({
  href,
  children,
  className,
  style,
}: PortalTransitionLinkProps) {
  const router = useRouter()
  const [isLeaving, setIsLeaving] = useState(false)

  useEffect(() => {
    router.prefetch(href)
  }, [href, router])

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return
    }

    event.preventDefault()
    if (isLeaving) return

    setIsLeaving(true)
    window.setTimeout(() => {
      router.push(href)
    }, 760)
  }

  return (
    <>
      <a href={href} onClick={handleClick} className={className} style={style}>
        {children}
      </a>

      {isLeaving && (
        <div className="portal-transition" aria-hidden="true">
          <div className="portal-transition__shade" />
          <div className="portal-transition__line" />
          <div className="portal-transition__grain" />
        </div>
      )}
    </>
  )
}
