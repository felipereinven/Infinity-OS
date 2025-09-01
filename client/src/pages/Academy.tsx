import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AcademyLayout } from '@/components/Academy/AcademyLayout';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BookOpen, Clock, Users, Star, Play, Search, Filter, 
  GraduationCap, Award, TrendingUp, Calendar, User, Trophy,
  PlayCircle, CheckCircle, Timer
} from 'lucide-react';
import { Link } from 'wouter';
import type { AcademyCourse } from '@shared/schema';
import { createSlug } from '@/lib/slugUtils';

export default function Academy() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Fetch current user data
  const { data: user } = useQuery({
    queryKey: ['/api/user/current'],
    queryFn: async () => {
      const response = await fetch('/api/user/current');
      if (!response.ok) throw new Error('Failed to fetch user');
      return response.json();
    }
  });

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ['/api/academy/courses'],
    queryFn: async () => {
      const response = await fetch('/api/academy/courses');
      if (!response.ok) throw new Error('Failed to fetch courses');
      return response.json() as Promise<AcademyCourse[]>;
    }
  });

  const { data: myEnrollments = [] } = useQuery({
    queryKey: ['/api/academy/my-enrollments'],
    queryFn: async () => {
      const response = await fetch('/api/academy/my-enrollments');
      if (!response.ok) throw new Error('Failed to fetch enrollments');
      return response.json();
    }
  });

  const categories = [
    { id: 'all', name: 'Todos los Cursos', icon: BookOpen },
    { id: 'tourism', name: 'Turismo', icon: GraduationCap },
    { id: 'sales', name: 'Ventas', icon: TrendingUp },
    { id: 'management', name: 'Gestión', icon: Award },
    { id: 'customer-service', name: 'Atención al Cliente', icon: Users }
  ];

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || course.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredCourses = courses.filter(course => course.isFeatured);

  if (isLoading) {
    return (
      <AcademyLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="animate-pulse">
                <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-t-lg"></div>
                <CardHeader>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </AcademyLayout>
    );
  }

  return (
    <AcademyLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 rounded-2xl shadow-2xl">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="relative px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                {user && (
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                      <User className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="text-purple-100 text-sm">¡Bienvenido de vuelta!</p>
                      <p className="text-white font-semibold text-lg">{user.username}</p>
                    </div>
                  </div>
                )}
                <h1 className="text-3xl lg:text-5xl font-bold text-white mb-4">
                  Impulsa tu 
                  <span className="block bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">
                    Carrera Profesional
                  </span>
                </h1>
                <p className="text-lg text-purple-100 mb-6 leading-relaxed">
                  Accede a cursos especializados en turismo, ventas y gestión. 
                  Desarrolla nuevas habilidades y obtén certificaciones que impulsen tu crecimiento profesional.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button size="lg" className="bg-white text-purple-600 hover:bg-purple-50 shadow-lg">
                    <Play className="h-5 w-5 mr-2" />
                    Explorar Cursos
                  </Button>
                  <Link href="/academy/achievements">
                    <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 hover:border-white transition-all duration-200 shadow-lg backdrop-blur-sm">
                      <Award className="h-5 w-5 mr-2" />
                      Mis Certificaciones
                    </Button>
                  </Link>
                </div>
              </div>
              
              <div className="hidden lg:block">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-amber-400 rounded-lg flex items-center justify-center">
                          <GraduationCap className="h-4 w-4 text-amber-900" />
                        </div>
                        <span className="text-white font-medium">Mis Cursos</span>
                      </div>
                      <p className="text-purple-100 text-sm">{myEnrollments.length} inscritos</p>
                    </div>
                    
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-green-400 rounded-lg flex items-center justify-center">
                          <CheckCircle className="h-4 w-4 text-green-900" />
                        </div>
                        <span className="text-white font-medium">Mi Progreso</span>
                      </div>
                      <p className="text-purple-100 text-sm">
                        {myEnrollments.length > 0 
                          ? `${Math.round(myEnrollments.reduce((acc: any, e: any) => acc + Number(e.progress || 0), 0) / myEnrollments.length)}% promedio`
                          : '0% completado'
                        }
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-4 mt-8">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-blue-400 rounded-lg flex items-center justify-center">
                          <Award className="h-4 w-4 text-blue-900" />
                        </div>
                        <span className="text-white font-medium">Certificados</span>
                      </div>
                      <p className="text-purple-100 text-sm">
                        {myEnrollments.filter((e: any) => Number(e.progress) >= 100).length} obtenidos
                      </p>
                    </div>
                    
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-purple-400 rounded-lg flex items-center justify-center">
                          <Trophy className="h-4 w-4 text-purple-900" />
                        </div>
                        <span className="text-white font-medium">Mis Logros</span>
                      </div>
                      <p className="text-purple-100 text-sm">
                        {myEnrollments.filter((e: any) => Number(e.progress) > 0).length} desbloqueados
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex flex-col lg:flex-row gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar cursos por título o descripción..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-12 text-base"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-500 whitespace-nowrap">Filtrar por:</span>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => {
                const Icon = category.icon;
                return (
                  <Button
                    key={category.id}
                    variant={selectedCategory === category.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(category.id)}
                    className={`transition-all duration-200 ${
                      selectedCategory === category.id
                        ? 'bg-purple-600 text-white shadow-lg scale-105'
                        : 'hover:bg-purple-50 hover:border-purple-200 dark:hover:bg-purple-900/20'
                    }`}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {category.name}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        <Tabs defaultValue="all-courses" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid lg:grid-cols-3">
            <TabsTrigger value="all-courses" className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Todos los Cursos
            </TabsTrigger>
            <TabsTrigger value="featured" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              Destacados
            </TabsTrigger>
            <TabsTrigger value="my-courses" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Mis Cursos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all-courses" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Todos los Cursos ({filteredCourses.length})
              </h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} isEnrolled={false} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="featured" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Cursos Destacados ({featuredCourses.length})
              </h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredCourses.map((course) => (
                <CourseCard key={course.id} course={course} isEnrolled={false} featured />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="my-courses" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Mis Cursos ({myEnrollments.length})
              </h2>
            </div>
            
            {myEnrollments.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No tienes cursos inscritos
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6">
                  Explora nuestro catálogo y comienza tu aprendizaje
                </p>
                <Button onClick={() => window.scrollTo(0, 0)} className="bg-purple-600 hover:bg-purple-700">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Explorar Cursos
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myEnrollments.map((enrollment: any) => (
                  <CourseCard 
                    key={enrollment.course.id} 
                    course={enrollment.course} 
                    isEnrolled={true}
                    progress={enrollment.progress}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AcademyLayout>
  );
}

function CourseCard({ 
  course, 
  isEnrolled, 
  progress, 
  featured 
}: { 
  course: AcademyCourse; 
  isEnrolled: boolean; 
  progress?: number;
  featured?: boolean;
}) {
  return (
    <Card className={`group hover:shadow-xl transition-all duration-300 overflow-hidden bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 ${featured ? 'ring-2 ring-purple-200 dark:ring-purple-800' : ''}`}>
      <div className="relative">
        <div className="h-48 bg-gradient-to-br from-purple-400 via-indigo-500 to-blue-600 flex items-center justify-center">
          <div className="text-white text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
              <BookOpen className="h-8 w-8" />
            </div>
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
              {course.category}
            </Badge>
          </div>
        </div>
        
        {featured && (
          <Badge className="absolute top-3 right-3 bg-amber-500 hover:bg-amber-600 text-white shadow-lg">
            <Star className="h-3 w-3 mr-1" />
            Destacado
          </Badge>
        )}
        
        {course.level && (
          <Badge 
            variant="outline" 
            className="absolute top-3 left-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm"
          >
            {course.level}
          </Badge>
        )}
      </div>

      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-lg font-bold line-clamp-2 group-hover:text-purple-600 transition-colors">
            {course.title}
          </CardTitle>
          <div className="flex items-center gap-1 text-amber-500 shrink-0">
            <Star className="h-4 w-4 fill-current" />
            <span className="text-sm font-medium">{course.rating || '4.8'}</span>
          </div>
        </div>
        
        <CardDescription className="line-clamp-2 text-gray-600 dark:text-gray-300">
          {course.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-0 space-y-4">
        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{course.duration || 120} min</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{course.totalStudents || 0}</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <BookOpen className="h-4 w-4" />
            <span>{course.totalLessons || 0} lecciones</span>
          </div>
        </div>

        {course.instructorName && (
          <div className="flex items-center gap-2 text-sm">
            <div className="w-6 h-6 bg-purple-100 dark:bg-purple-900/20 rounded-full flex items-center justify-center">
              <User className="h-3 w-3 text-purple-600 dark:text-purple-400" />
            </div>
            <span className="text-gray-600 dark:text-gray-300">
              Instructor: {course.instructorName}
            </span>
          </div>
        )}

        {isEnrolled && progress !== undefined && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">Progreso</span>
              <span className="font-medium text-purple-600 dark:text-purple-400">
                {Math.round(Number(progress))}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-purple-500 to-indigo-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.round(Number(progress))}%` }}
              ></div>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-0">
        <div className="w-full flex items-center justify-between">
          <div className="text-lg font-bold text-purple-600 dark:text-purple-400">
            {Number(course.price) > 0 ? `$${course.price}` : 'Gratis'}
          </div>
          
          <Link href={`/academy/${createSlug(course.title)}`}>
            <Button className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-200">
              {isEnrolled ? (
                <>
                  <PlayCircle className="h-4 w-4 mr-2" />
                  Continuar
                </>
              ) : (
                <>
                  <BookOpen className="h-4 w-4 mr-2" />
                  Ver Curso
                </>
              )}
            </Button>
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}