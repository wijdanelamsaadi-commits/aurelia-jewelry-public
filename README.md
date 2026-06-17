# Aurelia Jewelry

Aurelia Jewelry is a luxury jewelry storefront built with Next.js. It includes public catalog pages, product detail pages, cart and account screens, themed UI components, and reusable product/category utilities.

## Tech Stack

- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide React
- next-themes

## Installation

```bash
npm install
```

Create local environment files only when needed. Do not commit `.env`, `.env.local`, or secret files.

## Build

```bash
npm run build
```

## Run

Development server:

```bash
npm run dev
```

Production server after a build:

```bash
npm run start
```

The app runs at:

```text
http://localhost:3000
```

## Available Scripts

- `npm run dev` starts the Next.js development server.
- `npm run build` creates a production build.
- `npm run start` serves the production build.
- `npm run lint` runs Next.js linting.

## Project Structure

```text
app/          Next.js App Router pages and layouts
components/   Reusable UI and commerce components
lib/          Utilities, API helpers, formatting, storage helpers
public/       Static images and assets
types/        Shared TypeScript types
```
