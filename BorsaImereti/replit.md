# Borsa İmereti - Stock Trading Platform

## Overview

Borsa İmereti is a real-time stock trading simulation platform for the fictional Zümrütistan Stock Exchange. Built as a demo/MVP application, it provides a complete trading experience with live price updates, user portfolios, and administrative controls. The platform features three distinct user interfaces: a client trading dashboard, and two administrative panels for stock price manipulation and user balance management.

The application uses Firebase Realtime Database for all data storage and real-time synchronization, enabling instant updates across all connected clients. Stock prices fluctuate automatically through a client-side simulation system, with administrative overrides available for manual market control.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript, using Vite as the build tool and development server.

**Routing**: Wouter is used for client-side routing, providing a lightweight alternative to React Router. The application has four main routes:
- `/` - Login page with code-based authentication
- `/client` - Client trading dashboard
- `/admin1` - Stock price manipulation panel
- `/admin2` - User balance management panel

**State Management**: The application uses React Query (@tanstack/react-query) for server state management and caching. Local state is managed with React hooks (useState, useEffect). No global state management library (Redux, Zustand) is used.

**UI Components**: The interface is built with shadcn/ui components (Radix UI primitives with Tailwind CSS styling). The design follows a custom "hacker aesthetic" theme with a black background (#0a0a0a) and neon green accents (#00ff99), using monospace fonts throughout.

**Charts**: Chart.js is integrated for displaying stock price history as sparkline graphs on each stock card.

**Authentication Flow**: Simple code-based authentication without traditional user accounts. Users enter predefined codes that determine their role (customer, admin1, or admin2). Customer codes follow the pattern `BANK_CODE-NUMBER` (e.g., "ZIB-1234"), while admin codes are hardcoded strings.

### Backend Architecture

**Server Framework**: Express.js serves as the HTTP server, though most application logic runs client-side.

**Development vs Production**: The application uses different entry points:
- `server/index-dev.ts` - Development mode with Vite middleware for HMR
- `server/index-prod.ts` - Production mode serving static built assets

**API Routes**: The `/api` prefix is reserved for backend routes, though the current implementation has minimal server-side logic since Firebase handles data operations directly from the client.

**Build Process**: Vite builds the client application, while esbuild bundles the server code. The production build outputs to `dist/public` for client assets and `dist/index.js` for the server.

### Data Storage

**Primary Database**: Firebase Realtime Database is used for all persistent storage. The database structure includes:
- `/stocks/{stockId}` - Stock information (price, history, metadata)
- `/users/{userCode}` - User accounts (balance, portfolio holdings)

**Schema Definitions**: TypeScript interfaces in `shared/schema.ts` define the data models:
- `Stock` - Represents a tradable stock with price history
- `UserAccount` - User balance and portfolio (map of stock IDs to quantities)
- `DepositRequest` - (Defined but not actively used in current implementation)

**Data Initialization**: On first load, if the database is empty, the client initializes it with predefined stock data from `STOCKS_DATA` array. Each stock starts with a randomized base price and 20-point price history.

**Real-time Updates**: Firebase's `onValue` listeners are used throughout the application to subscribe to data changes, ensuring all clients see updates instantly when stocks are traded or prices change.

**Transactions**: Firebase transactions (`runTransaction`) ensure data consistency during critical operations like buying stocks (deducting balance and updating portfolio atomically).

### Price Simulation System

**Automatic Fluctuations**: A client-side interval (started in `main.tsx`) updates all stock prices every 10 seconds with random ±2% variations.

**Admin Overrides**: Admin1 users can manually adjust stock prices by any percentage between -10% and +10%.

**Stock Relationships**: The system implements market interconnections:
- **Zeus Company Effect**: When ZEUSC stock changes, related stocks (ZEUSF, ZEA1T) are affected proportionally
- **KBSOM Umbrella**: A group of stocks (BAMPE, ZFRMK, ZUMIB) that influence each other when any member's price changes

These relationships are implemented in `stockUtils.ts` using recursive price updates.

### Authentication & Authorization

**No Traditional Auth**: The application doesn't use Firebase Authentication or any session management. Authentication is purely code-based validation.

**Login Logic**: The `validateLoginCode` function (in `shared/schema.ts`) checks if an entered code matches:
- Admin codes ("admin1", "admin2") - Hardcoded strings
- Bank codes (pattern: `[ZIB|RB|KB|DB]-NUMBER`) - Any number with valid bank prefix
- Test code ("TEST-1409") - Special development/demo account

**Session Persistence**: User codes are stored in `localStorage` to maintain login state across page refreshes. No secure tokens or cookies are used.

**Security Considerations**: As noted in `README_SECURITY.md`, this is a demo/MVP. Production deployment would require:
- Firebase Security Rules to restrict database access
- Proper Firebase Authentication integration
- Server-side validation for all critical operations
- Removal of hardcoded credentials

### Styling System

**CSS Framework**: Tailwind CSS with custom configuration for the hacker theme.

**Color System**: HSL-based CSS custom properties defined in `index.css`:
- Primary accent: Neon green (HSL 160 100% 50%)
- Background: Deep black (HSL 160 100% 4%)
- Borders and accents use green with varying opacity

**Component Variants**: shadcn/ui components use class-variance-authority (CVA) for variant management, with custom styling applied through Tailwind utilities.

**Typography**: Three monospace font families are loaded: JetBrains Mono, Space Mono, and Fira Code, prioritizing the "hacker aesthetic" design guideline.

**Responsive Design**: The application uses Tailwind's responsive utilities and a custom `useIsMobile` hook for layout adaptations.

## External Dependencies

### Third-Party Services

**Firebase Realtime Database**: The primary and only external service dependency. Configuration is managed through environment variables (prefixed with `VITE_FIREBASE_*`) with fallback values for development.

**Connection Details**:
- Database URL: `https://bimeborsazumrutistan-default-rtdb.firebaseio.com`
- Project ID: `bimeborsazumrutistan`
- No authentication service integration (intentionally unused)

### Database Configuration

**Drizzle ORM**: The project includes Drizzle ORM configuration (`drizzle.config.ts`) and schema file, suggesting PostgreSQL was considered or may be added later. However, it's currently not actively used in the application.

**Database URL**: The `DATABASE_URL` environment variable is expected but not utilized in the current Firebase-based implementation.

### Major NPM Dependencies

**UI & Styling**:
- `@radix-ui/*` - Headless UI components (18+ packages)
- `tailwindcss` - Utility-first CSS framework
- `class-variance-authority` - Component variant management
- `lucide-react` - Icon library

**State & Data**:
- `@tanstack/react-query` - Server state management
- `firebase` - Realtime database client SDK

**Charts**:
- `chart.js` - Canvas-based charting library
- `react-chartjs-2` - React wrapper for Chart.js

**Forms & Validation**:
- `react-hook-form` - Form state management
- `@hookform/resolvers` - Validation resolvers
- `zod` - Schema validation (via drizzle-zod)

**Backend** (minimal usage):
- `express` - HTTP server
- `@neondatabase/serverless` - Neon PostgreSQL client (configured but unused)
- `connect-pg-simple` - PostgreSQL session store (present but unused)

**Development**:
- `vite` - Build tool and dev server
- `esbuild` - Server code bundler
- `tsx` - TypeScript execution for development server
- `@replit/*` plugins - Replit-specific development enhancements