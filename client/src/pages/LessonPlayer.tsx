import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, Link, useLocation } from 'wouter';
import { AcademyLayout } from '@/components/Academy/AcademyLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, ArrowRight, BookOpen, Clock, CheckCircle, PlayCircle, 
  FileText, Download, Menu, X, Award, Target, ChevronRight
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createSlug } from '@/lib/slugUtils';
import type { AcademyCourse, AcademyLesson } from '@shared/schema';

export default function LessonPlayer() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // Handle both old ID-based URLs and new slug-based URLs
  const courseParam = params.courseId || params.courseSlug;
  const lessonParam = params.lessonId || params.lessonSlug;
  
  const isSlugBased = !params.courseId; // If no courseId, it's slug-based
  
  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: isSlugBased ? ['/api/academy/course', courseParam] : ['/api/academy/courses', parseInt(courseParam!)],
    queryFn: async () => {
      const url = isSlugBased 
        ? `/api/academy/course/${courseParam}` 
        : `/api/academy/courses/${courseParam}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch course');
      return response.json() as Promise<AcademyCourse & { lessons: AcademyLesson[] }>;
    }
  });

  const { data: lesson, isLoading: lessonLoading } = useQuery({
    queryKey: isSlugBased 
      ? ['/api/academy/lesson', courseParam, lessonParam] 
      : ['/api/academy/lessons', parseInt(lessonParam!)],
    queryFn: async () => {
      const url = isSlugBased 
        ? `/api/academy/lesson/${courseParam}/${lessonParam}`
        : `/api/academy/lessons/${lessonParam}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch lesson');
      return response.json() as Promise<AcademyLesson>;
    }
  });

  const { data: progress } = useQuery({
    queryKey: ['/api/academy/progress', course?.id],
    queryFn: async () => {
      if (!course?.id) return null;
      const response = await fetch(`/api/academy/progress/${course.id}`);
      if (!response.ok) throw new Error('Failed to fetch progress');
      return response.json();
    },
    enabled: !!course?.id
  });

  // Fetch lesson-specific progress
  const { data: lessonProgress } = useQuery({
    queryKey: ['/api/academy/lesson-progress', lesson?.id],
    queryFn: async () => {
      if (!lesson?.id) return null;
      const response = await fetch(`/api/academy/lesson-progress/${lesson.id}`);
      if (response.status === 404) return null; // No progress yet
      if (!response.ok) throw new Error('Failed to fetch lesson progress');
      return response.json();
    },
    enabled: !!lesson?.id
  });

  // Sync isCompleted state with server data
  useEffect(() => {
    if (lessonProgress) {
      setIsCompleted(lessonProgress.isCompleted || false);
    } else {
      setIsCompleted(false);
    }
  }, [lessonProgress]);

  const markCompleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/academy/lesson-progress/${lesson?.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          courseId: course?.id,
          isCompleted: true,
          watchTime: lesson?.duration ? lesson.duration * 60 : 0
        }),
      });
      if (!response.ok) throw new Error('Failed to mark lesson as complete');
      return response.json();
    },
    onSuccess: () => {
      setIsCompleted(true);
      queryClient.invalidateQueries({ queryKey: ['/api/academy/progress', course?.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/academy/lesson-progress', lesson?.id] });
      toast({
        title: "¡Lección completada!",
        description: "Tu progreso ha sido guardado",
      });
    }
  });

  const currentLessonIndex = course?.lessons?.findIndex(l => l.id === lesson?.id) ?? -1;
  const nextLesson = course?.lessons?.[currentLessonIndex + 1];
  const previousLesson = course?.lessons?.[currentLessonIndex - 1];

  // Organizar lecciones en módulos
  const modules = course?.lessons ? [
    {
      title: "Módulo 1: Fundamentos del Turismo Sostenible",
      lessons: course.lessons.filter(l => l.order <= 4)
    },
    {
      title: "Módulo 2: Implementación Práctica", 
      lessons: course.lessons.filter(l => l.order > 4)
    }
  ] : [];

  const goToNextLesson = () => {
    if (nextLesson) {
      setLocation(`/academy/${createSlug(course?.title || '')}/${createSlug(nextLesson.title)}`);
    } else {
      // Ir al examen final
      setLocation(`/academy/${createSlug(course?.title || '')}/exam`);
    }
  };

  const goToPreviousLesson = () => {
    if (previousLesson) {
      setLocation(`/academy/${createSlug(course?.title || '')}/${createSlug(previousLesson.title)}`);
    }
  };

  if (courseLoading || lessonLoading || !course || !lesson) {
    return (
      <AcademyLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            <div className="h-96 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </AcademyLayout>
    );
  }

  return (
    <AcademyLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href={`/academy/${createSlug(course?.title || '')}`}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver al curso
              </Button>
            </Link>
            
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <span>{course.title}</span>
              <ChevronRight className="h-4 w-4" />
              <span>Lección {lesson.order}</span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="md:hidden"
          >
            {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar - Course Progress (Left) */}
          <div className={`lg:block ${isSidebarOpen ? 'block' : 'hidden'} space-y-6`}>
            {/* Progress Card */}
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle className="text-lg">Tu Progreso</CardTitle>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Completado</span>
                    <span className="font-medium text-purple-600 dark:text-purple-400">
                      {Math.round(Number(progress?.progress || 0))}%
                    </span>
                  </div>
                  <Progress value={Number(progress?.progress || 0)} className="h-2" />
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {modules.map((module, moduleIndex) => (
                  <div key={moduleIndex} className="space-y-2">
                    <h4 className="font-medium text-gray-900 dark:text-white text-sm">
                      {module.title}
                    </h4>
                    <div className="space-y-1">
                      {module.lessons.map((moduleLesson) => (
                        <Link 
                          key={moduleLesson.id} 
                          href={`/academy/${createSlug(course?.title || '')}/${createSlug(moduleLesson.title)}`}
                        >
                          <div className={`flex items-center gap-2 p-2 rounded-lg text-sm transition-colors ${
                            moduleLesson.id === lesson?.id 
                              ? 'bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400'
                              : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300'
                          }`}>
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
                              moduleLesson.id === lesson?.id
                                ? 'bg-purple-600 text-white'
                                : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                            }`}>
                              {isCompleted && moduleLesson.id === lesson?.id ? (
                                <CheckCircle className="h-3 w-3" />
                              ) : (
                                <span className="text-xs">{moduleLesson.order}</span>
                              )}
                            </div>
                            <span className="flex-1 truncate">{moduleLesson.title}</span>
                            <span className="text-xs text-gray-400">{moduleLesson.duration}m</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}

                <Separator />

                {/* Final Exam */}
                <Link href={`/academy/${createSlug(course?.title || '')}/exam`}>
                  <div className="flex items-center gap-2 p-2 rounded-lg text-sm hover:bg-amber-50 dark:hover:bg-amber-900/10 text-amber-600 dark:text-amber-400 transition-colors">
                    <div className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
                      <Award className="h-3 w-3" />
                    </div>
                    <span className="flex-1">Examen Final</span>
                    <span className="text-xs">45m</span>
                  </div>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Video Player */}
            <Card>
              <CardContent className="p-0">
                <div className="aspect-video bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 rounded-t-lg flex items-center justify-center">
                  <div className="text-center text-white">
                    <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                      <PlayCircle className="h-10 w-10" />
                    </div>
                    <h3 className="text-lg font-medium mb-2">Video de la Lección</h3>
                    <p className="text-purple-200">
                      {lesson.duration} minutos de contenido
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Lesson Content */}
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl font-bold">
                      {lesson.order}. {lesson.title}
                    </CardTitle>
                    <CardDescription className="text-lg mt-2">
                      {lesson.description}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="ml-4">
                    <Clock className="h-3 w-3 mr-1" />
                    {lesson.duration} min
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                <div className="prose dark:prose-invert max-w-none">
                  <div className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                    {lesson.content}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-4">
                    {!isCompleted && (
                      <Button
                        onClick={() => markCompleteMutation.mutate()}
                        disabled={markCompleteMutation.isPending}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        {markCompleteMutation.isPending ? 'Marcando...' : 'Marcar como Completada'}
                      </Button>
                    )}
                    
                    {isCompleted && (
                      <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                        <CheckCircle className="h-5 w-5" />
                        <span className="font-medium">Lección completada</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {previousLesson && (
                      <Button
                        variant="outline"
                        onClick={goToPreviousLesson}
                      >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Anterior
                      </Button>
                    )}
                    
                    {nextLesson ? (
                      <Button
                        onClick={goToNextLesson}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        Siguiente
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                    ) : (
                      <Button
                        onClick={goToNextLesson}
                        className="bg-amber-600 hover:bg-amber-700 text-white"
                      >
                        <Award className="h-4 w-4 mr-2" />
                        Ir al Examen
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Resources */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Recursos Adicionales
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                        <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Resumen de la Lección
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          PDF con los puntos clave
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-2" />
                      Descargar
                    </Button>
                  </div>

                  <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                        <FileText className="h-4 w-4 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Ejercicios Prácticos
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Actividades para aplicar lo aprendido
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-2" />
                      Descargar
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AcademyLayout>
  );
}