# Infinity TravelOS - Travel Agency Operating System

## Overview
Infinity TravelOS is a comprehensive Operating System designed exclusively for travel agencies. It aims to streamline operations by providing complete client management, sales tracking, payment processing, itinerary management, and automated reminder systems. A key feature is the integrated AI assistant, Infinity AI, which offers quick data queries and intelligent insights, enhancing efficiency and decision-making for travel businesses.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
Infinity TravelOS is built as a full-stack application with a modern technology stack.

### Frontend
- **Framework**: React 18 with TypeScript.
- **Build Tool**: Vite.
- **UI Framework**: Shadcn/ui components leveraging Radix UI primitives.
- **Styling**: Tailwind CSS with custom design tokens, supporting a New York style theme with neutral base colors and a professional blue primary palette, including success, warning, and danger variants. Full dark mode implementation with `ThemeProvider` and automatic toggle.
- **Routing**: Wouter for lightweight client-side routing.
- **State Management**: TanStack Query (React Query) for server state management.
- **Form Handling**: React Hook Form with Zod validation.
- **Responsive Design**: Mobile-first approach with breakpoint-based layouts, including a mobile-optimized bottom navigation and PWA support with `manifest.json` and service worker.

### Backend
- **Runtime**: Node.js with Express.js.
- **Language**: TypeScript with ES modules.
- **Database**: PostgreSQL with Drizzle ORM, utilizing Neon Database for serverless PostgreSQL.
- **File Uploads**: Multer middleware for document management and Sharp for image optimization (automatic compression, thumbnail generation).
- **AI Integration**: OpenAI GPT-4o for intelligent assistant features, enabling natural language query processing and real-time data insights.
- **Authentication**: Custom secure authentication with bcryptjs and Express sessions, including Two-Factor Authentication (TFA) with speakeasy, QR code generation, and trusted device functionality. reCAPTCHA v2 is integrated for bot protection on login and registration forms.

### Core System Features
- **Client Management**: Comprehensive profiles, document storage (passport, ID, contracts), travel preferences, and customizable fields.
- **Sales Management**: Multi-product sales tracking (tours, flights, hotels, packages), revenue analytics, and performance metrics.
- **Payment & Collection**: Flexible payment plan configuration, multiple payment methods, automated reminders, and outstanding balance tracking.
- **Automated Reminder System**: Notifications for payments, travel dates, and customizable follow-up tasks via email automation.
- **Document Management**: Secure upload, storage, categorization, and optimization of various document types associated with clients or sales.
- **AI Assistant Integration**: Natural language queries for real-time data insights, sales statistics, and client information retrieval.
- **System Optimizations**: Gzip compression, optimized database indexes, ETag and cache headers for static files, and automated backup system.
- **Deployment**: Health check endpoints and optimized server startup for robust deployment.

## External Dependencies

### Frontend Dependencies
- **React Ecosystem**: React 18, React DOM, React Hook Form.
- **UI Components**: Radix UI primitives (`@radix-ui/react-*`).
- **Data Fetching**: TanStack React Query.
- **Validation**: Zod schema validation.
- **Styling**: Tailwind CSS, `class-variance-authority`, `clsx`.

### Backend Dependencies
- **Database**: Drizzle ORM, `@neondatabase/serverless`.
- **Server**: Express.js, Node.js types, `compression`.
- **File Processing**: Multer, Sharp.
- **AI Services**: OpenAI SDK.
- **Email**: Nodemailer.
- **Authentication**: bcryptjs, speakeasy.
- **Security**: Google reCAPTCHA.
- **Utilities**: `date-fns`, UUID.

### Development Tools
- **Build**: Vite, esbuild.
- **TypeScript**: For full type safety.
- **Database Migrations**: Drizzle Kit.