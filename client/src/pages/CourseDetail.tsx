import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, Link } from 'wouter';
import { AcademyLayout } from '@/components/Academy/AcademyLayout';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BookOpen, Clock, Users, Star, Play, CheckCircle, Lock, 
  Award, User, Calendar, Target, FileText, Zap,
  PlayCircle, GraduationCap, TrendingUp
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { createSlug } from '@/lib/slugUtils';
import type { AcademyCourse, AcademyLesson } from '@shared/schema';

export default function CourseDetail() {
  const params = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [enrolling, setEnrolling] = useState(false);

  // Check if parameter is a slug or ID
  const courseParam = params.id || params.courseSlug;
  const isSlug = isNaN(parseInt(courseParam!));

  // Scroll to top when component loads or courseParam changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [courseParam]);

  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: isSlug ? ['/api/academy/course', courseParam] : ['/api/academy/courses', parseInt(courseParam!)],
    queryFn: async () => {
      const url = isSlug ? `/api/academy/course/${courseParam}` : `/api/academy/courses/${courseParam}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch course');
      return response.json() as Promise<AcademyCourse & { lessons: AcademyLesson[] }>;
    }
  });

  const { data: progress } = useQuery({
    queryKey: ['/api/academy/progress', course?.id],
    queryFn: async () => {
      if (!course?.id) return null;
      const response = await fetch(`/api/academy/progress/${course.id}`);
      if (response.status === 404) return null; // Not enrolled
      if (!response.ok) throw new Error('Failed to fetch progress');
      return response.json();
    },
    enabled: !!course?.id
  });

  const enrollMutation = useMutation({
    mutationFn: async () => {
      setEnrolling(true);
      const response = await fetch(`/api/academy/enroll/${course?.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) throw new Error('Failed to enroll in course');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/academy/progress', course?.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/academy/my-enrollments'] });
      toast({
        title: "¡Inscripción exitosa!",
        description: "Ya puedes comenzar a estudiar este curso",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error al inscribirse",
        description: error.message || "Hubo un problema con la inscripción",
      });
    },
    onSettled: () => {
      setEnrolling(false);
    }
  });

  if (courseLoading || !course) {
    return (
      <AcademyLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded"></div>
                <div className="h-40 bg-gray-200 dark:bg-gray-700 rounded"></div>
              </div>
              <div className="h-80 bg-gray-200 dark:bg-gray-700 rounded"></div>
            </div>
          </div>
        </div>
      </AcademyLayout>
    );
  }

  const isEnrolled = !!progress;
  const progressPercentage = progress?.progress || 0;
  
  // Organizar lecciones en módulos
  const modules = [
    {
      title: "Módulo 1: Fundamentos del Turismo Sostenible",
      lessons: course.lessons?.filter(lesson => lesson.order <= 4) || []
    },
    {
      title: "Módulo 2: Implementación Práctica",
      lessons: course.lessons?.filter(lesson => lesson.order > 4) || []
    }
  ];

  return (
    <AcademyLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 rounded-2xl shadow-2xl mb-8">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="relative px-8 py-12">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              <div className="lg:col-span-2">
                <div className="flex items-center gap-3 mb-4">
                  <Badge variant="outline" className="bg-white/20 text-white border-white/30">
                    {course.category}
                  </Badge>
                  <Badge variant="outline" className="bg-white/20 text-white border-white/30">
                    {course.level}
                  </Badge>
                  {course.isFeatured && (
                    <Badge className="bg-amber-500 hover:bg-amber-600 text-white">
                      <Star className="h-3 w-3 mr-1" />
                      Destacado
                    </Badge>
                  )}
                </div>
                
                <h1 className="text-3xl lg:text-4xl font-bold text-white mb-4">
                  {course.title}
                </h1>
                
                <p className="text-lg text-purple-100 mb-6 leading-relaxed">
                  {course.description}
                </p>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="h-4 w-4 text-amber-300" />
                      <span className="text-white text-sm font-medium">{course.duration || 240} min</span>
                    </div>
                    <p className="text-purple-100 text-xs">Duración total</p>
                  </div>
                  
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
                    <div className="flex items-center gap-2 mb-1">
                      <BookOpen className="h-4 w-4 text-amber-300" />
                      <span className="text-white text-sm font-medium">{course.totalLessons || 8} lecciones</span>
                    </div>
                    <p className="text-purple-100 text-xs">Contenido</p>
                  </div>
                  
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Users className="h-4 w-4 text-amber-300" />
                      <span className="text-white text-sm font-medium">{course.totalStudents || 456}</span>
                    </div>
                    <p className="text-purple-100 text-xs">Estudiantes</p>
                  </div>
                  
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Star className="h-4 w-4 text-amber-300" />
                      <span className="text-white text-sm font-medium">{course.rating || 4.8}/5</span>
                    </div>
                    <p className="text-purple-100 text-xs">Calificación</p>
                  </div>
                </div>
              </div>

              {/* Instructor Info */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <h3 className="text-white font-semibold mb-4">Instructor</h3>
                
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-purple-300 rounded-full flex items-center justify-center">
                    <User className="h-6 w-6 text-purple-800" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium">{course.instructorName}</h4>
                    <p className="text-purple-200 text-sm">Experto en Turismo Sostenible</p>
                  </div>
                </div>

                <p className="text-purple-100 text-sm mb-4">
                  Especialista con más de 15 años de experiencia en implementación de prácticas sostenibles en la industria turística.
                </p>

                <div className="flex items-center gap-4 text-sm text-purple-200">
                  <div className="flex items-center gap-1">
                    <GraduationCap className="h-4 w-4" />
                    <span>15+ años</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Award className="h-4 w-4" />
                    <span>Certificado</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Tabs defaultValue="curriculum" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
                <TabsTrigger value="overview">Descripción</TabsTrigger>
                <TabsTrigger value="reviews">Reseñas</TabsTrigger>
              </TabsList>

              <TabsContent value="curriculum" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-purple-600" />
                      Contenido del Curso
                    </CardTitle>
                    <CardDescription>
                      {modules.length} módulos • {course.totalLessons || 8} lecciones • {course.duration || 240} minutos
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {modules.map((module, moduleIndex) => (
                      <div key={moduleIndex} className="border border-gray-200 dark:border-gray-700 rounded-lg">
                        <div className="p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                          <h3 className="font-medium text-gray-900 dark:text-white">
                            {module.title}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {module.lessons.length} lecciones
                          </p>
                        </div>
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {module.lessons.map((lesson, lessonIndex) => {
                            const LessonItem = ({ children }: { children: React.ReactNode }) => 
                              isEnrolled ? (
                                <Link href={`/academy/${createSlug(course.title)}/${createSlug(lesson.title)}`}>
                                  {children}
                                </Link>
                              ) : (
                                <>{children}</>
                              );

                            return (
                              <LessonItem key={lesson.id}>
                                <div className={`p-4 flex items-center justify-between transition-colors ${
                                  isEnrolled ? 'hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer' : ''
                                }`}>
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                      isEnrolled 
                                        ? 'bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400'
                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
                                    }`}>
                                      {isEnrolled ? (
                                        <PlayCircle className="h-4 w-4" />
                                      ) : (
                                        <Lock className="h-4 w-4" />
                                      )}
                                    </div>
                                    <div>
                                      <h4 className="font-medium text-gray-900 dark:text-white">
                                        {lesson.order}. {lesson.title}
                                      </h4>
                                      <p className="text-sm text-gray-500 dark:text-gray-400">
                                        {lesson.description}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                                    <Clock className="h-4 w-4" />
                                    <span>{lesson.duration} min</span>
                                  </div>
                                </div>
                              </LessonItem>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {/* Examen Final */}
                    <div className="border border-amber-200 dark:border-amber-800 rounded-lg bg-amber-50 dark:bg-amber-900/10">
                      <div className="p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
                            <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              Examen Final
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                              Evaluación integral de conocimientos • 10 preguntas
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                          <Target className="h-4 w-4" />
                          <span>80% para aprobar</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="overview" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Descripción del Curso</CardTitle>
                  </CardHeader>
                  <CardContent className="prose dark:prose-invert max-w-none">
                    <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                      Este curso integral te proporcionará los conocimientos fundamentales y las herramientas prácticas 
                      necesarias para implementar el turismo sostenible en cualquier empresa o destino turístico.
                    </p>
                    
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                      ¿Qué aprenderás?
                    </h3>
                    <ul className="space-y-2 text-gray-600 dark:text-gray-300">
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                        Principios fundamentales del turismo sostenible
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                        Estrategias de implementación práctica en empresas turísticas
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                        Principales certificaciones internacionales
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                        Casos de éxito mundiales y mejores prácticas
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                        Herramientas de medición y monitoreo de impacto
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                        Desarrollo de estrategias sostenibles personalizadas
                      </li>
                    </ul>

                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                      Metodología
                    </h3>
                    <p className="text-gray-600 dark:text-gray-300">
                      El curso combina teoría y práctica a través de videos explicativos, estudios de caso reales, 
                      ejercicios interactivos y un examen final integral. Al completar satisfactoriamente el curso, 
                      recibirás un certificado oficial que acredita tu conocimiento en turismo sostenible.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="reviews" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-amber-500" />
                      Reseñas de Estudiantes
                    </CardTitle>
                    <CardDescription>
                      {course.rating || 4.8}/5 • Basado en {course.totalStudents || 456} reseñas
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Rating Distribution */}
                    <div className="space-y-3">
                      {[5, 4, 3, 2, 1].map((stars) => (
                        <div key={stars} className="flex items-center gap-3">
                          <span className="text-sm w-2">{stars}</span>
                          <Star className="h-4 w-4 text-amber-500" />
                          <Progress 
                            value={stars === 5 ? 75 : stars === 4 ? 20 : 5} 
                            className="flex-1 h-2"
                          />
                          <span className="text-sm text-gray-500 w-8 text-right">
                            {stars === 5 ? '75%' : stars === 4 ? '20%' : '5%'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <Separator />

                    {/* Sample Reviews */}
                    <div className="space-y-4">
                      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex text-amber-500">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star key={star} className="h-4 w-4 fill-current" />
                            ))}
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white">Ana Martínez</span>
                          <span className="text-sm text-gray-500">hace 2 semanas</span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-300">
                          "Excelente curso con contenido muy práctico. Me ayudó a implementar varias mejoras 
                          sostenibles en nuestro hotel. La instructora explica muy bien los conceptos."
                        </p>
                      </div>

                      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex text-amber-500">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star key={star} className="h-4 w-4 fill-current" />
                            ))}
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white">Carlos Ruiz</span>
                          <span className="text-sm text-gray-500">hace 1 mes</span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-300">
                          "Muy completo y actualizado. Los casos de estudio son muy útiles para entender 
                          cómo aplicar la teoría en situaciones reales. Lo recomiendo totalmente."
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Enrollment Card */}
            <Card className="sticky top-8">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {Number(course.price) > 0 ? `$${course.price}` : 'Gratis'}
                  </CardTitle>
                  {Number(course.price) > 0 && (
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      Inversión en tu futuro
                    </Badge>
                  )}
                </div>
                {isEnrolled && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-300">Tu progreso</span>
                      <span className="font-medium text-purple-600 dark:text-purple-400">
                        {Math.round(Number(progressPercentage))}%
                      </span>
                    </div>
                    <Progress value={Number(progressPercentage)} className="h-2" />
                  </div>
                )}
              </CardHeader>
              
              <CardContent className="space-y-4">
                {isEnrolled ? (
                  <Link href={`/academy/${createSlug(course.title)}/${createSlug(modules[0]?.lessons?.[0]?.title || 'primera-leccion')}`}>
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white" size="lg">
                      <PlayCircle className="h-5 w-5 mr-2" />
                      {Number(progressPercentage) > 0 ? 'Continuar Curso' : 'Comenzar Curso'}
                    </Button>
                  </Link>
                ) : (
                  <Button 
                    onClick={() => enrollMutation.mutate()}
                    disabled={enrolling}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white" 
                    size="lg"
                  >
                    <BookOpen className="h-5 w-5 mr-2" />
                    {enrolling ? 'Inscribiendo...' : 'Inscribirse Ahora'}
                  </Button>
                )}

                <div className="text-center text-sm text-gray-500 dark:text-gray-400">
                  {isEnrolled ? (
                    "Acceso completo al curso y certificado"
                  ) : (
                    "Acceso inmediato • Certificado incluido"
                  )}
                </div>
              </CardContent>

              <CardFooter className="border-t pt-4">
                <div className="w-full space-y-3 text-sm text-gray-600 dark:text-gray-300">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-green-500" />
                    <span>Acceso de por vida</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-500" />
                    <span>Certificado al completar</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-purple-500" />
                    <span>Aplicable en el trabajo</span>
                  </div>
                </div>
              </CardFooter>
            </Card>

            {/* Course Features */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Incluye</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <PlayCircle className="h-4 w-4 text-green-500" />
                  <span>{course.totalLessons || 8} video lecciones</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <Clock className="h-4 w-4 text-blue-500" />
                  <span>{course.duration || 240} minutos de contenido</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <FileText className="h-4 w-4 text-purple-500" />
                  <span>Material descargable</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <Award className="h-4 w-4 text-amber-500" />
                  <span>Examen final y certificado</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <Zap className="h-4 w-4 text-green-500" />
                  <span>Acceso móvil</span>
                </div>
              </CardContent>
            </Card>

            {/* Share Course */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Comparte este curso</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  Ayuda a otros profesionales del turismo a crecer
                </p>
                <Button variant="outline" className="w-full" size="sm">
                  <Users className="h-4 w-4 mr-2" />
                  Compartir Curso
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AcademyLayout>
  );
}