import { useQuery } from '@tanstack/react-query';
import { AcademyLayout } from '@/components/Academy/AcademyLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Award, Trophy, Star, Target, BookOpen, CheckCircle, 
  Download, Calendar, Clock, Medal, Crown, Zap
} from 'lucide-react';
import { Link } from 'wouter';

export default function Achievements() {
  const { data: myEnrollments = [], isLoading } = useQuery({
    queryKey: ['/api/academy/my-enrollments'],
    queryFn: async () => {
      const response = await fetch('/api/academy/my-enrollments');
      if (!response.ok) throw new Error('Failed to fetch enrollments');
      return response.json();
    }
  });

  const completedCourses = myEnrollments.filter((e: any) => Number(e.progress) >= 100);
  const totalLessonsCompleted = myEnrollments.reduce((acc: number, e: any) => {
    const progress = Number(e.progress) || 0;
    const totalLessons = e.course?.totalLessons || 8; // Default to 8 lessons
    return acc + Math.floor((progress / 100) * totalLessons);
  }, 0);

  // Mock achievements data
  const achievements = [
    {
      id: 1,
      title: "Primer Paso",
      description: "Completa tu primera lección",
      icon: BookOpen,
      earned: totalLessonsCompleted > 0,
      earnedDate: totalLessonsCompleted > 0 ? new Date() : null,
      color: "bg-blue-500",
      bgColor: "bg-blue-100 dark:bg-blue-900/20"
    },
    {
      id: 2,
      title: "Estudiante Dedicado",
      description: "Completa 5 lecciones",
      icon: Target,
      earned: totalLessonsCompleted >= 5,
      earnedDate: totalLessonsCompleted >= 5 ? new Date() : null,
      color: "bg-green-500",
      bgColor: "bg-green-100 dark:bg-green-900/20"
    },
    {
      id: 3,
      title: "Explorador del Conocimiento",
      description: "Completa 10 lecciones",
      icon: Star,
      earned: totalLessonsCompleted >= 10,
      earnedDate: totalLessonsCompleted >= 10 ? new Date() : null,
      color: "bg-purple-500",
      bgColor: "bg-purple-100 dark:bg-purple-900/20"
    },
    {
      id: 4,
      title: "Graduado",
      description: "Completa tu primer curso",
      icon: Award,
      earned: completedCourses.length > 0,
      earnedDate: completedCourses.length > 0 ? new Date() : null,
      color: "bg-amber-500",
      bgColor: "bg-amber-100 dark:bg-amber-900/20"
    },
    {
      id: 5,
      title: "Experto en Turismo Sostenible",
      description: "Completa el curso de Fundamentos del Turismo Sostenible",
      icon: Trophy,
      earned: completedCourses.some((c: any) => c.course.title.includes("Turismo Sostenible")),
      earnedDate: completedCourses.some((c: any) => c.course.title.includes("Turismo Sostenible")) ? new Date() : null,
      color: "bg-emerald-500",
      bgColor: "bg-emerald-100 dark:bg-emerald-900/20"
    },
    {
      id: 6,
      title: "Maestro del Aprendizaje",
      description: "Alcanza el 100% en todos los cursos inscritos",
      icon: Crown,
      earned: myEnrollments.length > 0 && completedCourses.length === myEnrollments.length,
      earnedDate: myEnrollments.length > 0 && completedCourses.length === myEnrollments.length ? new Date() : null,
      color: "bg-rose-500",
      bgColor: "bg-rose-100 dark:bg-rose-900/20"
    }
  ];

  const earnedAchievements = achievements.filter(a => a.earned);
  const upcomingAchievements = achievements.filter(a => !a.earned);

  if (isLoading) {
    return (
      <AcademyLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-48 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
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
            Logros y Certificaciones
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Celebra tus logros y descarga tus certificados
          </p>
        </div>

        {/* Progress Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                  <Trophy className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Logros Obtenidos</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{earnedAchievements.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                  <Award className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Certificados</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{completedCourses.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <BookOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Lecciones Completadas</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalLessonsCompleted}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                  <Zap className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Progreso Total</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {myEnrollments.length > 0 
                      ? `${Math.round(earnedAchievements.length / achievements.length * 100)}%`
                      : '0%'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Certificates Section */}
        {completedCourses.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Mis Certificados
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {completedCourses.map((enrollment: any) => (
                <Card key={enrollment.id} className="border-l-4 border-l-green-500">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{enrollment.course.title}</CardTitle>
                        <CardDescription>
                          Completado el {new Date(enrollment.completedAt || enrollment.updatedAt).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Completado
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Progreso: {Math.round(Number(enrollment.progress))}%
                      </div>
                      <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Descargar Certificado
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Achievements Section */}
        <div className="space-y-8">
          {/* Earned Achievements */}
          {earnedAchievements.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                Logros Obtenidos ({earnedAchievements.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {earnedAchievements.map((achievement) => {
                  const IconComponent = achievement.icon;
                  return (
                    <Card key={achievement.id} className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/10 dark:to-emerald-900/10">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <div className={`p-3 rounded-full ${achievement.bgColor}`}>
                            <IconComponent className={`h-6 w-6 text-green-600 dark:text-green-400`} />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                              {achievement.title}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                              {achievement.description}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-green-600 dark:text-green-400">
                              <CheckCircle className="h-3 w-3" />
                              <span>Obtenido</span>
                              {achievement.earnedDate && (
                                <span className="text-gray-500">
                                  • {achievement.earnedDate.toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* Upcoming Achievements */}
          {upcomingAchievements.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                Próximos Logros ({upcomingAchievements.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingAchievements.map((achievement) => {
                  const IconComponent = achievement.icon;
                  return (
                    <Card key={achievement.id} className="opacity-75 hover:opacity-100 transition-opacity">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <div className={`p-3 rounded-full ${achievement.bgColor}`}>
                            <IconComponent className={`h-6 w-6 text-gray-400 dark:text-gray-500`} />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                              {achievement.title}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                              {achievement.description}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                              <Clock className="h-3 w-3" />
                              <span>Próximamente</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Call to Action */}
        {earnedAchievements.length === 0 && (
          <Card className="mt-8">
            <CardContent className="text-center py-12">
              <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trophy className="h-8 w-8 text-amber-600 dark:text-amber-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                ¡Comienza tu viaje de aprendizaje!
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Completa lecciones y cursos para ganar logros y certificados
              </p>
              <Link href="/academy">
                <Button className="bg-purple-600 hover:bg-purple-700">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Explorar Cursos
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </AcademyLayout>
  );
}