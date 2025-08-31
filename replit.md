# Infinity TravelOS - Travel Agency Operating System

## Overview

Infinity TravelOS is a comprehensive Operating System designed exclusively for travel agencies. The application provides complete client management, sales tracking, payment processing, itinerary management, and automated reminder systems with an integrated AI assistant (Infinity AI) for quick data queries and intelligent insights.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **File Uploads**: Multer middleware for document management
- **AI Integration**: OpenAI GPT-4o for intelligent assistant features

### Design System
- **Component Library**: Custom components based on Shadcn/ui
- **Theme**: New York style with neutral base colors
- **Responsive Design**: Mobile-first approach with breakpoint-based layouts
- **Color Palette**: Professional blue primary with success, warning, and danger variants

## Key Components

### Client Management Module
- Comprehensive client profiles with customizable fields
- Document storage (passport, ID, contracts, receipts)
- Travel preferences and social media contact tracking
- Client assignment to sales representatives
- Advanced search and filtering capabilities

### Sales Management Module  
- Multi-product sales tracking (tours, flights, hotels, packages)
- Sales status workflow (pending, paid, in process, cancelled)
- Revenue analytics and performance metrics
- Client purchase history integration

### Payment & Collection System
- Flexible payment plan configuration
- Multiple payment method support (cash, card, transfer, check)
- Automated payment reminders
- Outstanding balance tracking
- Payment receipt generation

### Automated Reminder System
- Payment due date notifications
- Travel date reminders (check-in, departure)
- Follow-up task scheduling
- Email automation for client communications
- Customizable reminder templates

### Document Management
- Secure file upload and storage with optimized directory structure
- Automatic image optimization and thumbnail generation
- Document categorization (receipts, invoices, tickets, passports)
- Client and sale association
- File type validation and size limits
- Download and viewing capabilities with cache optimization

### AI Assistant Integration
- Natural language query processing
- Real-time data insights ("Who has payments due today?")
- Sales statistics and client information retrieval
- Contextual responses based on current data

## Data Flow

1. **Client Onboarding**: New clients are registered with comprehensive profile data
2. **Sales Creation**: Sales representatives create sales records linked to clients and products
3. **Payment Processing**: Payments are recorded and tracked against sales with automated reminders
4. **Document Association**: Related documents are uploaded and linked to clients or sales
5. **Reporting & Analytics**: Dashboard provides real-time metrics and trends
6. **AI Assistance**: Natural language queries provide instant access to system data

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React 18, React DOM, React Hook Form
- **UI Components**: Radix UI primitives (@radix-ui/react-*)
- **Data Fetching**: TanStack React Query
- **Validation**: Zod schema validation
- **Styling**: Tailwind CSS, class-variance-authority, clsx

### Backend Dependencies
- **Database**: Drizzle ORM, @neondatabase/serverless
- **Server**: Express.js, Node.js types, compression
- **File Processing**: Multer for uploads, Sharp for image optimization
- **AI Services**: OpenAI SDK
- **Email**: Nodemailer for notifications
- **Utilities**: date-fns for date manipulation, UUID for unique IDs

### Performance Optimizations
- **Compression**: Gzip compression enabled for responses > 1KB
- **Image Processing**: Sharp for automatic image optimization and thumbnail generation
- **Database**: Optimized indexes for frequently queried columns
- **Caching**: ETags and cache headers for static file serving
- **Backup System**: Automated backups every 6 hours with cleanup of old files

### Development Tools
- **Build**: Vite, esbuild for production builds
- **TypeScript**: Full type safety across frontend and backend
- **Database Migrations**: Drizzle Kit for schema management

## Deployment Strategy

### Development Environment
- Vite dev server with HMR for frontend development
- Express server with TypeScript compilation via tsx
- Database schema synchronization with `drizzle-kit push`
- Environment-based configuration for database and API keys

### Production Build Process
1. Frontend assets built with Vite and output to `dist/public`
2. Backend compiled with esbuild to `dist/index.js`
3. Static assets served by Express in production
4. Database migrations applied during deployment

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: For AI assistant functionality
- `SMTP_*`: Email configuration for automated notifications

### Hosting Considerations
- Node.js runtime environment
- PostgreSQL database (Neon Database recommended)
- File storage for document uploads
- HTTPS required for secure client data handling

## User Preferences

Preferred communication style: Simple, everyday language.

## Changelog

Changelog:
- June 30, 2025. Initial setup
- June 30, 2025. Sistema renombrado a "COSMOS CRM" y asistente AI a "COSMOS AI"
- January 08, 2025. Sistema renombrado a "Infinity TravelOS" y asistente AI a "Infinity AI"
- January 08, 2025. Icono del sistema actualizado con Globe animado para representar viajes globales infinitos
- January 08, 2025. Corregido error DOM en componente RecentSales (elementos <a> anidados)
- January 08, 2025. Corregido iconos duplicados en sidebar (administración con escudo, configuración con settings)
- January 08, 2025. Sistema de almacenamiento optimizado implementado:
  • Almacenamiento de imágenes con compresión automática usando Sharp
  • Generación automática de thumbnails para imágenes
  • Separación de archivos por tipo (imágenes/documentos)
  • Sistema de cache con ETags y headers optimizados
  • Compresión Gzip habilitada para mejor rendimiento
  • Índices de base de datos optimizados para consultas frecuentes
  • Sistema de backup automático cada 6 horas
  • Panel de administración del sistema agregado (/admin)
- July 07, 2025. Sistema de modo oscuro implementado completamente:
  • ThemeProvider con alternancia light/dark/system
  • Botón de toggle de tema agregado al sidebar
  • Paleta de colores actualizada para modo oscuro con azul profesional
  • Colores de acento amarillo-naranja agregados para destacar elementos especiales
  • Todos los componentes actualizados con clases dark: apropiadas
  • Animaciones y efectos visuales optimizados para ambos modos
- July 13, 2025. Correcciones exhaustivas de modo oscuro:
  • DataTable completamente actualizado con colores apropiados para ambos modos
  • Componentes del Dashboard (StatsCard, RecentSales, UpcomingReminders) corregidos
  • SalesChart y TopProducts adaptados para modo oscuro con gráficos responsivos
  • Páginas principales (Payments, Itineraries, Reports) con contrastes mejorados
  • Headers y texto de contenido con legibilidad optimizada en modo oscuro
- July 21, 2025. Auditoría completa del proyecto y correcciones críticas:
  • Corregidos errores críticos en índices de base de datos (nombres de columnas incorrectos)
  • Mejorado manejo de errores en componentes frontend con logging detallado
  • Corregidos errores de TypeScript en SalesChart y routes.ts
  • Optimizado rendimiento en componentes con memoización apropiada
  • Validación de integridad de datos mejorada
  • Sistema completamente funcional y estable para producción
- July 21, 2025. Sistema de autenticación personalizado implementado:
  • Landing page profesional como página principal (/) con botón "Login" único
  • Página de autenticación moderna (/auth) con formularios de login y registro
  • Header en auth page con botones "Inicio" y "Login" simplificados
  • Sistema de autenticación seguro con bcryptjs y sesiones Express
  • Usuario administrador: Tomas@cosmostravel.io / Abundancia.2025 (Tomas Pineda - Administrador)
  • Dashboard y rutas protegidas movidas a /dashboard, /clients, etc.
  • Redirección automática después de login/registro al dashboard
  • Landing page optimizada con botones "Regístrate Ahora" únicos
  • Eliminados botones "Prueba Gratis 30 Días", "Ver Demo en Vivo" y "Agendar Demo"
  • Destacadas notificaciones automáticas de pagos, cobros y emisiones
  • Sistema de expiración de sesión configurado a 2 horas de inactividad
  • Botón "Cerrar Sesión" agregado en panel de configuración personal (botón Settings en sidebar)
  • Notificaciones automáticas de advertencia 10 minutos antes de expirar sesión
  • Sidebar colapsable implementado con tooltips informativos en iconos
  • Botón de colapso/expansión en esquina superior derecha del logo
  • Animaciones suaves de transición para colapso del sidebar
  • Tooltips aparecen al hacer hover sobre iconos cuando sidebar está colapsado
- July 23, 2025. Sistema de autenticación de dos factores (TFA) implementado:
  • Esquema de base de datos actualizado con campos TFA en tabla users
  • Tabla tfaTrustedDevices para funcionalidad "Recordar dispositivo"
  • Servicio TFAService para generación y verificación de códigos con speakeasy
  • Generación automática de códigos QR para configuración en apps de autenticación
  • Códigos de respaldo para recuperación de acceso
  • Funcionalidad "Recordar dispositivo" con expiración de 30 días
  • Página de verificación TFA independiente (/tfa-verify)
  • Sección TFA en panel de configuración personal
  • API endpoints para setup, enable, verify y disable TFA
  • Integración con Google Authenticator, Authy y otras apps de autenticación
  • Sistema de device fingerprinting para dispositivos de confianza
  • Usuario administrador corregido: Tomas@cosmostravel.io / Abundancia.2025 (Tomás Pineda - ID: 22)
  • Eliminado usuario admin duplicado para evitar confusión en perfiles
- July 26, 2025. Aplicación móvil completa y PWA implementada:
  • Navegación inferior móvil (MobileBottomNav) con iconos principales y menú "Más"
  • Layout responsive con topbar móvil simplificado sin sidebar
  • Componentes móviles optimizados (MobileContainer, MobileGrid, MobileCard)
  • Configuración PWA completa con manifest.json y service worker
  • Iconos SVG vectoriales para diferentes resoluciones (192x192, 512x512)
  • Meta tags optimizadas para iOS, Android y social media (OG tags)
  • Safe area support para dispositivos con notch o dynamic island
  • Hooks personalizados useIsMobile y useIsStandalone para detección de entorno
  • Prompt de instalación PWA automático para agregar a pantalla de inicio
  • CSS optimizado para touch targets y experiencia móvil nativa
  • Sistema preparado para deployment en Google Play Store y App Store
  • Dashboard y componentes principales optimizados para pantallas móviles
- August 31, 2025. Sección de precios agregada a landing page:
  • Tabla de precios profesional con dos planes: Mensual ($200,000 COP) y Anual ($2,000,000 COP)
  • Plan anual incluye ahorro de 2 meses (equivalente a $400,000 COP de descuento)
  • Diseño responsive con badges y gradientes para destacar el valor del plan anual
  • Funciones detalladas para cada plan con iconos de verificación
  • Garantías y políticas claramente mostradas (30 días garantía, sin permanencia, migración gratuita)
  • Enlaces del footer vinculados a secciones específicas de la landing page (#inicio, #caracteristicas, #precios)
  • Eliminadas referencias a "prueba gratuita" en favor de "30 días de garantía"
  • Footer actualizado con emails de contacto y navegación funcional a secciones internas
  • Botones "Regístrate Ahora" ahora redirigen a /auth?action=register para mostrar directamente la pestaña de registro
  • Sistema de detección de parámetros URL implementado en AuthPage para mostrar automáticamente la pestaña correcta
- August 31, 2025. Sistema reCAPTCHA implementado completamente:
  • Verificación reCAPTCHA v2 agregada a formularios de login y registro
  • Endpoint backend /api/recaptcha/site-key para obtener clave del sitio de forma segura
  • Validación del backend con verificación del token reCAPTCHA en Google
  • Interfaz de usuario con componentes ReCAPTCHA integrados en ambos formularios
  • Sistema de protección contra bots y ataques automatizados implementado
  • Manejo de errores y validación tanto en frontend como backend