# Tarol - Tarot Card Reading Service

A modern, AI-powered Tarot card reading web application built with Next.js.

## Features

- Interactive card drawing with smooth animations
- Multiple spreads: Three Card and Celtic Cross
- AI-generated readings using DeepSeek API
- Beautiful, iOS-inspired UI with gradients and transitions

## Setup

1. Clone the repository
2. Install dependencies: `npm install`
3. Create `.env.local` and add your DeepSeek API key:
   ```
   NEXT_PUBLIC_DEEPSEEK_API_KEY=your_api_key_here
   ```
4. Run the development server: `npm run dev`

## Usage

1. Enter your question
2. Choose a spread
3. Click "Draw Cards" to get your reading
4. View the cards and AI-generated interpretation

## Technologies

- Next.js 14
- TypeScript
- Tailwind CSS
- Framer Motion
- Axios