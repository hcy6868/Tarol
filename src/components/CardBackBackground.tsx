'use client'

import React from 'react'

interface CardBackBackgroundProps {
  className?: string
}

export function CardBackBackground({ className = '' }: CardBackBackgroundProps) {
  return (
    <div className={`card-back-bg ${className}`} aria-hidden="true">
      <div className="card-back-bg__inner">
        <div className="card-back-bg__rect-frame" />
        <div className="card-back-bg__circle-frame" />
        <div className="card-back-bg__ellipse" />
        <div className="card-back-bg__center" />
        <div className="card-back-bg__text">塔罗</div>

        <div className="card-back-bg__corner card-back-bg__corner--tl" />
        <div className="card-back-bg__corner card-back-bg__corner--tr" />
        <div className="card-back-bg__corner card-back-bg__corner--bl" />
        <div className="card-back-bg__corner card-back-bg__corner--br" />

        <div className="card-back-bg__grain" />
      </div>
    </div>
  )
}
