'use client'

import React from 'react'

interface CardBackBackgroundProps {
  className?: string
}

export function CardBackBackground({ className = '' }: CardBackBackgroundProps) {
  return (
    <div className={`card-back-bg ${className}`} aria-hidden="true">
      <div className="card-back-bg__inner" />
    </div>
  )
}
