import React from 'react';
import { ArrowLeft, BookOpen, PlayCircle, Trophy, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'wouter';

interface AcademyLayoutProps {
  children: React.ReactNode;
}

export function AcademyLayout({ children }: AcademyLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-purple-900/20 dark:to-indigo-900/20">
      {/* Academy Header */}
      <header className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-purple-200/50 dark:border-purple-800/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Back to Admin Button */}
            <Link href="/dashboard">
              <Button variant="ghost" className="flex items-center gap-2 text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white">
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Volver al Panel</span>
                <span className="sm:hidden">Volver</span>
              </Button>
            </Link>

            {/* Academy Logo & Title */}
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg">
                  <BookOpen className="h-6 w-6 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full animate-pulse shadow-sm"></div>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  Infinity Academy
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">Centro de Capacitación</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  Academy
                </h1>
              </div>
            </div>

            {/* Academy Navigation */}
            <nav className="hidden md:flex items-center space-x-6">
              <Link href="/academy">
                <Button variant="ghost" className="flex items-center gap-2 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400 dark:hover:text-purple-300 dark:hover:bg-purple-900/20">
                  <BookOpen className="h-4 w-4" />
                  Cursos
                </Button>
              </Link>
              
              <Link href="/academy/my-courses">
                <Button variant="ghost" className="flex items-center gap-2 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400 dark:hover:text-purple-300 dark:hover:bg-purple-900/20">
                  <PlayCircle className="h-4 w-4" />
                  Mis Cursos
                </Button>
              </Link>

              <Link href="/academy/achievements">
                <Button variant="ghost" className="flex items-center gap-2 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400 dark:hover:text-purple-300 dark:hover:bg-purple-900/20">
                  <Trophy className="h-4 w-4" />
                  Logros
                </Button>
              </Link>
            </nav>

            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <Button variant="ghost" size="sm" className="text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400 dark:hover:text-purple-300">
                <Users className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Academy Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Academy Footer */}
      <footer className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm border-t border-purple-200/50 dark:border-purple-800/50 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <BookOpen className="h-5 w-5 text-purple-500" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Infinity Academy</span>
              </div>
              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800">
                Powered by Infinity TravelOS
              </Badge>
            </div>
            
            <div className="flex items-center space-x-6 text-sm text-gray-500 dark:text-gray-400">
              <span>Desarrolla tus habilidades profesionales</span>
              <div className="hidden sm:flex items-center space-x-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                <span>Certificaciones Oficiales</span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation for Academy */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-t border-purple-200/50 dark:border-purple-800/50">
        <div className="flex items-center justify-around px-2 py-2">
          <Link href="/academy">
            <Button variant="ghost" size="sm" className="flex flex-col items-center py-2 px-3 rounded-xl transition-all duration-200 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400 dark:hover:text-purple-300 dark:hover:bg-purple-900/20 min-w-[64px]">
              <BookOpen className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">Cursos</span>
            </Button>
          </Link>

          <Link href="/academy/my-courses">
            <Button variant="ghost" size="sm" className="flex flex-col items-center py-2 px-3 rounded-xl transition-all duration-200 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400 dark:hover:text-purple-300 dark:hover:bg-purple-900/20 min-w-[64px]">
              <PlayCircle className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">Mis Cursos</span>
            </Button>
          </Link>

          <Link href="/academy/achievements">
            <Button variant="ghost" size="sm" className="flex flex-col items-center py-2 px-3 rounded-xl transition-all duration-200 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:text-purple-400 dark:hover:text-purple-300 dark:hover:bg-purple-900/20 min-w-[64px]">
              <Trophy className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">Logros</span>
            </Button>
          </Link>

          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="flex flex-col items-center py-2 px-3 rounded-xl transition-all duration-200 text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:text-gray-400 dark:hover:text-gray-300 dark:hover:bg-gray-800 min-w-[64px]">
              <ArrowLeft className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">Volver</span>
            </Button>
          </Link>
        </div>
      </div>
      
      {/* Padding for mobile bottom nav */}
      <div className="md:hidden h-16"></div>
    </div>
  );
}