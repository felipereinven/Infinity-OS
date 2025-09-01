import { useQuery } from '@tanstack/react-query';
import { AcademyLayout } from '@/components/Academy/AcademyLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  BookOpen, Clock, Users, Star, PlayCircle, CheckCircle, 
  Trophy, Target, Calendar, TrendingUp
} from 'lucide-react';
import { Link } from 'wouter';
import { createSlug } from '@/lib/slugUtils';
import type { AcademyCourse } from '@shared/schema';

interface CourseCardProps {
  course: AcademyCourse;
  isEnrolled?: boolean;
  progress?: string | number;
  featured?: boolean;
}

function CourseCard({ course, isEnrolled = false, progress, featured = false }: CourseCardProps) {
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
              <Trophy className="h-3 w-3 text-purple-600 dark:text-purple-400" />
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

        <div className="flex items-center justify-between pt-2">
          <div className="text-lg font-bold text-purple-600 dark:text-purple-400">
            {Number(progress) === 100 ? 'Completado' : `${Math.round(Number(progress) || 0)}% completado`}
          </div>
          
          <Link href={`/academy/${createSlug(course.title)}`}>
            <Button className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-200">
              <PlayCircle className="h-4 w-4 mr-2" />
              Continuar
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function MyCourses() {
  const { data: myEnrollments = [], isLoading } = useQuery({
    queryKey: ['/api/academy/my-enrollments'],
    queryFn: async () => {
      const response = await fetch('/api/academy/my-enrollments');
      if (!response.ok) throw new Error('Failed to fetch enrollments');
      return response.json();
    }
  });

  if (isLoading) {
    return (
      <AcademyLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-96 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </AcademyLayout>
    );
  }

  return (
    <AcademyLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Mis Cursos
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Continúa tu aprendizaje y completa tus cursos en progreso
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                  <BookOpen className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Cursos Inscritos</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{myEnrollments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Completados</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {myEnrollments.filter((e: any) => Number(e.progress) >= 100).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">En Progreso</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {myEnrollments.filter((e: any) => Number(e.progress) > 0 && Number(e.progress) < 100).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                  <Target className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Progreso Promedio</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {myEnrollments.length > 0 
                      ? `${Math.round(myEnrollments.reduce((acc: number, e: any) => acc + Number(e.progress || 0), 0) / myEnrollments.length)}%`
                      : '0%'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Course Grid */}
        {myEnrollments.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookOpen className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No tienes cursos inscritos
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Explora nuestro catálogo y comienza tu aprendizaje
              </p>
              <Link href="/academy">
                <Button className="bg-purple-600 hover:bg-purple-700">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Explorar Cursos
                </Button>
              </Link>
            </CardContent>
          </Card>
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
      </div>
    </AcademyLayout>
  );
}