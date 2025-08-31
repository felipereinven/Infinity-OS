import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Globe, 
  Users, 
  CreditCard, 
  Calendar, 
  BarChart3, 
  MessageSquare,
  CheckCircle,
  ArrowRight,
  MapPin,
  Star,
  Plane,
  Shield,
  Zap,
  HeartHandshake
} from "lucide-react";

export default function LandingPage() {
  const [isHovered, setIsHovered] = useState<string | null>(null);

  const features = [
    {
      icon: Users,
      title: "Gestión de Clientes",
      description: "Administra tu cartera completa de clientes con perfiles detallados, preferencias de viaje y historial completo.",
      color: "from-blue-500 to-blue-600"
    },
    {
      icon: CreditCard,
      title: "Control de Pagos",
      description: "Sistema completo de facturación, planes de pago y recordatorios automáticos para nunca perder un cobro.",
      color: "from-green-500 to-green-600"
    },
    {
      icon: Calendar,
      title: "Notificaciones Automáticas",
      description: "Sistema completo de recordatorios automáticos de pagos, cobros y emisiones para una gestión perfecta de tu agencia.",
      color: "from-purple-500 to-purple-600"
    },
    {
      icon: BarChart3,
      title: "Analytics Avanzados",
      description: "Reportes detallados de ventas, comisiones y rendimiento de tu equipo de asesores.",
      color: "from-orange-500 to-orange-600"
    },
    {
      icon: MessageSquare,
      title: "Infinity AI Assistant",
      description: "Asistente de IA que responde consultas sobre clientes, ventas y estadísticas en tiempo real.",
      color: "from-cyan-500 to-cyan-600"
    },
    {
      icon: Shield,
      title: "Seguridad Total",
      description: "Protección de datos nivel bancario con backups automáticos y control de acceso granular.",
      color: "from-red-500 to-red-600"
    }
  ];

  const stats = [
    { number: "10,000+", label: "Agencias Activas", icon: MapPin },
    { number: "500M+", label: "USD Procesados", icon: CreditCard },
    { number: "99.9%", label: "Uptime Garantizado", icon: Zap },
    { number: "4.9/5", label: "Satisfacción Cliente", icon: Star }
  ];

  const testimonials = [
    {
      name: "María González",
      company: "Viajes Bogotá Premium",
      role: "Directora Comercial",
      content: "Infinity TravelOS revolucionó nuestra operación. Aumentamos las ventas 40% y redujimos el tiempo administrativo a la mitad.",
      rating: 5
    },
    {
      name: "Carlos Mendoza",
      company: "Aventuras Colombia",
      role: "CEO",
      content: "El sistema de recordatorios automáticos nos ayudó a no perder ni un solo pago. La mejor inversión que hemos hecho.",
      rating: 5
    },
    {
      name: "Ana Rodríguez",
      company: "Destinos Únicos",
      role: "Gerente de Ventas",
      content: "La interfaz es intuitiva y el soporte técnico excepcional. Nuestro equipo se adaptó en días, no semanas.",
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Globe className="h-8 w-8 text-blue-600 dark:text-blue-400 animate-pulse" />
                <div className="absolute inset-0 h-8 w-8 text-blue-600 dark:text-blue-400 animate-spin opacity-30">
                  <Globe />
                </div>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Infinity TravelOS
              </span>
            </div>
            <div className="flex items-center">
              <Link href="/auth">
                <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg">
                  Login
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="inicio" className="relative overflow-hidden py-20 sm:py-32">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-indigo-600/10 dark:from-blue-600/5 dark:to-indigo-600/5" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-6 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 border-blue-200 dark:border-blue-700">
              <Plane className="w-4 h-4 mr-2" />
              Sistema Operativo para Agencias de Viajes
            </Badge>
            <h1 className="text-4xl sm:text-6xl font-bold text-slate-900 dark:text-white mb-6 leading-tight">
              Transforma tu
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"> Agencia de Viajes </span>
              en una Máquina de Ventas
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-300 mb-8 leading-relaxed max-w-3xl mx-auto">
              El único CRM que necesitas para gestionar clientes, ventas, pagos y operaciones. 
              Con <strong>notificaciones automáticas</strong> de recordatorios de pagos, cobros y emisiones para una gestión perfecta de tu agencia.
            </p>
            <div className="flex justify-center">
              <Link href="/auth?action=register">
                <Button size="lg" className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-3 text-lg shadow-xl">
                  Regístrate Ahora
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-4">
              30 días de garantía • Sin permanencia • Migración incluida
            </p>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white dark:bg-slate-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg">
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
                <div className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  {stat.number}
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="caracteristicas" className="py-20 bg-slate-50 dark:bg-slate-900">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">
              Todo lo que necesitas para hacer crecer tu agencia
            </h2>
            <p className="text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto">
              Desde la captación del cliente hasta el viaje terminado, Infinity TravelOS te acompaña en cada paso
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card 
                key={index}
                className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 group cursor-pointer"
                onMouseEnter={() => setIsHovered(feature.title)}
                onMouseLeave={() => setIsHovered(null)}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
                <CardContent className="p-6">
                  <div className="flex items-center mb-4">
                    <div className={`p-3 rounded-lg bg-gradient-to-br ${feature.color} mr-4`}>
                      <feature.icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {feature.description}
                  </p>
                  <div className="mt-4 flex items-center text-blue-600 dark:text-blue-400 group-hover:translate-x-2 transition-transform duration-300">
                    <span className="text-sm font-medium">Explorar función</span>
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-white dark:bg-slate-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">
              Lo que dicen nuestros clientes
            </h2>
            <p className="text-xl text-slate-600 dark:text-slate-300">
              Miles de agencias ya confían en nosotros para hacer crecer su negocio
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mb-6 italic">
                    "{testimonial.content}"
                  </p>
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg mr-4">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {testimonial.name}
                      </div>
                      <div className="text-sm text-slate-500 dark:text-slate-400">
                        {testimonial.role}, {testimonial.company}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="precios" className="py-20 bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">
              Precios Transparentes
            </h2>
            <p className="text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              Un solo plan, todas las funciones. Sin límites de usuarios ni transacciones.
            </p>
          </div>
          
          <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8">
            {/* Monthly Plan */}
            <Card className="relative border-2 border-slate-200 dark:border-slate-700 shadow-xl">
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Plan Mensual</h3>
                  <div className="flex items-center justify-center mb-4">
                    <span className="text-4xl font-bold text-slate-900 dark:text-white">$200,000</span>
                    <span className="text-slate-600 dark:text-slate-400 ml-2">COP/mes</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">Flexibilidad total, cancela cuando quieras</p>
                </div>
                
                <div className="space-y-4 mb-8">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Usuarios ilimitados</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Transacciones ilimitadas</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Infinity AI Assistant</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Soporte técnico 24/7</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Backups automáticos</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Todas las funciones incluidas</span>
                  </div>
                </div>
                
                <Link href="/auth?action=register" className="block">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 text-lg font-semibold">
                    Comenzar Ahora
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Annual Plan */}
            <Card className="relative border-2 border-blue-500 shadow-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-1 text-sm font-semibold">
                  Ahorra 2 meses
                </Badge>
              </div>
              
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Plan Anual</h3>
                  <div className="flex items-center justify-center mb-2">
                    <span className="text-4xl font-bold text-blue-600 dark:text-blue-400">$2,000,000</span>
                    <span className="text-slate-600 dark:text-slate-400 ml-2">COP/año</span>
                  </div>
                  <div className="flex items-center justify-center mb-4">
                    <span className="text-slate-500 dark:text-slate-400 line-through text-lg">$2,400,000</span>
                    <span className="text-green-600 dark:text-green-400 ml-2 font-semibold">Ahorras $400,000</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">Equivale a $166,667 COP/mes</p>
                </div>
                
                <div className="space-y-4 mb-8">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Todo lo del plan mensual</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">2 meses gratis</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Onboarding personalizado</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Manager de cuenta dedicado</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Capacitación para tu equipo</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <span className="text-slate-700 dark:text-slate-300">Soporte prioritario</span>
                  </div>
                </div>
                
                <Link href="/auth?action=register" className="block">
                  <Button className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-3 text-lg font-semibold">
                    Ahorra Ahora
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
          
          <div className="text-center mt-12">
            <p className="text-slate-600 dark:text-slate-400 mb-4">
              ¿Necesitas más de 50 usuarios? Contáctanos para descuentos corporativos.
            </p>
            <div className="flex items-center justify-center space-x-6 text-sm text-slate-500 dark:text-slate-400">
              <div className="flex items-center">
                <Shield className="h-4 w-4 mr-2" />
                <span>30 días de garantía</span>
              </div>
              <div className="flex items-center">
                <CreditCard className="h-4 w-4 mr-2" />
                <span>Sin permanencia</span>
              </div>
              <div className="flex items-center">
                <HeartHandshake className="h-4 w-4 mr-2" />
                <span>Migración gratuita</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-600">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-3xl mx-auto">
            <HeartHandshake className="h-16 w-16 text-white mx-auto mb-6" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
              ¿Listo para transformar tu agencia?
            </h2>
            <p className="text-xl text-blue-100 mb-8">
              Únete a miles de agencias que ya están creciendo con Infinity TravelOS
            </p>
            <div className="flex justify-center">
              <Link href="/auth?action=register">
                <Button size="lg" className="w-full sm:w-auto bg-white text-blue-600 hover:bg-blue-50 px-8 py-3 text-lg font-semibold shadow-lg">
                  Regístrate Ahora
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Globe className="h-6 w-6 text-blue-400" />
                <span className="text-lg font-bold">Infinity TravelOS</span>
              </div>
              <p className="text-slate-400 mb-4">
                El sistema operativo definitivo para agencias de viajes modernas.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Producto</h4>
              <ul className="space-y-2 text-slate-400">
                <li><a href="#caracteristicas" className="hover:text-white transition-colors">Características</a></li>
                <li><a href="#precios" className="hover:text-white transition-colors">Precios</a></li>
                <li><a href="/auth" className="hover:text-white transition-colors">Acceso al Sistema</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Soporte</h4>
              <ul className="space-y-2 text-slate-400">
                <li><a href="mailto:soporte@infinitytraveloss.com" className="hover:text-white transition-colors">Centro de Ayuda</a></li>
                <li><a href="mailto:contacto@infinitytraveloss.com" className="hover:text-white transition-colors">Contacto</a></li>
                <li><a href="#inicio" className="hover:text-white transition-colors">Estado del Sistema</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Empresa</h4>
              <ul className="space-y-2 text-slate-400">
                <li><a href="#inicio" className="hover:text-white transition-colors">Acerca de</a></li>
                <li><a href="mailto:info@infinitytraveloss.com" className="hover:text-white transition-colors">Información</a></li>
                <li><a href="/auth" className="hover:text-white transition-colors">Únete al Equipo</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-12 pt-8 text-center text-slate-400">
            <p>&copy; 2025 Infinity TravelOS. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}