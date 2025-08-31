import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import ReCAPTCHA from "react-google-recaptcha";
import { 
  Globe, 
  Mail, 
  Lock, 
  User, 
  ArrowRight, 
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Shield,
  Zap,
  Users,
  Check,
  X
} from "lucide-react";

interface LoginData {
  email: string;
  password: string;
  recaptchaToken?: string;
}

interface RegisterData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  username: string;
  recaptchaToken?: string;
}

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [activeTab, setActiveTab] = useState("login");
  const [isLogin, setIsLogin] = useState(true);
  const [recaptchaSiteKey, setRecaptchaSiteKey] = useState<string>("");
  const loginRecaptchaRef = useRef<ReCAPTCHA>(null);
  const registerRecaptchaRef = useRef<ReCAPTCHA>(null);
  
  // Form states
  const [loginData, setLoginData] = useState<LoginData>({
    email: "",
    password: ""
  });
  
  const [registerData, setRegisterData] = useState<RegisterData>({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    username: ""
  });

  // Password strength validation
  const getPasswordStrength = (password: string) => {
    const checks = {
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
    
    const passedChecks = Object.values(checks).filter(Boolean).length;
    
    // Calculate strength level and description
    let strengthLevel = 0;
    let strengthLabel = '';
    let strengthColor = '';
    let barColor = '';
    
    if (password.length === 0) {
      strengthLevel = 0;
      strengthLabel = '';
      strengthColor = '';
      barColor = '';
    } else if (passedChecks <= 1) {
      strengthLevel = 1;
      strengthLabel = 'Muy Insegura';
      strengthColor = 'text-red-600 dark:text-red-400';
      barColor = 'bg-red-500';
    } else if (passedChecks === 2) {
      strengthLevel = 2;
      strengthLabel = 'Insegura';
      strengthColor = 'text-red-500 dark:text-red-400';
      barColor = 'bg-red-400';
    } else if (passedChecks === 3) {
      strengthLevel = 3;
      strengthLabel = 'Poco Segura';
      strengthColor = 'text-yellow-600 dark:text-yellow-400';
      barColor = 'bg-yellow-500';
    } else if (passedChecks === 4) {
      strengthLevel = 4;
      strengthLabel = 'Segura';
      strengthColor = 'text-blue-600 dark:text-blue-400';
      barColor = 'bg-blue-500';
    } else if (passedChecks === 5) {
      strengthLevel = 5;
      strengthLabel = 'Muy Segura';
      strengthColor = 'text-green-600 dark:text-green-400';
      barColor = 'bg-green-500';
    }
    
    const strengthPercentage = (strengthLevel / 5) * 100;
    
    return { 
      checks, 
      passedChecks, 
      isStrong: passedChecks === 5,
      strengthLevel,
      strengthLabel,
      strengthColor,
      barColor,
      strengthPercentage
    };
  };

  const passwordsMatch = registerData.password && registerData.confirmPassword && 
    registerData.password === registerData.confirmPassword;

  // Check if user is already authenticated and handle URL parameters
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/user/current", {
          credentials: "include"
        });
        if (response.ok) {
          setLocation("/dashboard");
        }
      } catch (error) {
        // User not authenticated, continue to auth page
      }
    };

    const fetchRecaptchaSiteKey = async () => {
      try {
        const response = await fetch("/api/recaptcha/site-key");
        if (response.ok) {
          const data = await response.json();
          setRecaptchaSiteKey(data.siteKey);
        }
      } catch (error) {
        console.error("Failed to fetch reCAPTCHA site key:", error);
      }
    };
    
    // Check URL parameters to determine which tab to show
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');
    
    if (action === 'register') {
      setActiveTab("register");
      setIsLogin(false);
    } else {
      setActiveTab("login");
      setIsLogin(true);
    }
    
    checkAuth();
    fetchRecaptchaSiteKey();
  }, [setLocation]);

  const loginMutation = useMutation({
    mutationFn: async (data: LoginData) => {
      const response = await apiRequest("POST", "/api/auth/login", data);
      return await response.json();
    },
    onSuccess: (data: any) => {
      // Check if TFA verification is required
      if (data.requiresTFA) {
        toast({
          title: "Verificación TFA requerida",
          description: "Ingresa el código de tu aplicación de autenticación.",
        });
        setLocation("/tfa-verify");
      } else {
        toast({
          title: "¡Bienvenido!",
          description: "Has iniciado sesión exitosamente.",
        });
        setLocation("/dashboard");
      }
    },
    onError: (error: any) => {
      console.error("Error en login:", error);
      toast({
        title: "Error de autenticación",
        description: "Email o contraseña incorrectos. Intenta de nuevo.",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      const response = await apiRequest("POST", "/api/auth/register", data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "¡Cuenta creada!",
        description: "Tu cuenta ha sido creada exitosamente. Bienvenido a Infinity TravelOS.",
      });
      setLocation("/dashboard");
    },
    onError: (error: any) => {
      console.error("Error en registro:", error);
      toast({
        title: "Error al crear cuenta",
        description: "No se pudo crear la cuenta. Verifica que el email no esté en uso.",
        variant: "destructive",
      });
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) {
      toast({
        title: "Campos requeridos",
        description: "Por favor completa todos los campos.",
        variant: "destructive",
      });
      return;
    }

    // Get reCAPTCHA token
    const recaptchaToken = loginRecaptchaRef.current?.getValue();
    if (!recaptchaToken) {
      toast({
        title: "Verificación requerida",
        description: "Por favor completa la verificación reCAPTCHA.",
        variant: "destructive",
      });
      return;
    }

    loginMutation.mutate({ ...loginData, recaptchaToken });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerData.email || !registerData.password || !registerData.firstName || !registerData.lastName) {
      toast({
        title: "Campos requeridos",
        description: "Por favor completa todos los campos obligatorios.",
        variant: "destructive",
      });
      return;
    }

    // Validate password strength
    const { isStrong } = getPasswordStrength(registerData.password);
    if (!isStrong) {
      toast({
        title: "Contraseña débil",
        description: "La contraseña debe cumplir todos los requisitos de seguridad.",
        variant: "destructive",
      });
      return;
    }

    // Validate password confirmation
    if (registerData.password !== registerData.confirmPassword) {
      toast({
        title: "Contraseñas no coinciden",
        description: "La contraseña y su confirmación deben ser idénticas.",
        variant: "destructive",
      });
      return;
    }
    
    // Auto-generate username from email if not provided
    if (!registerData.username) {
      registerData.username = registerData.email.split('@')[0];
    }

    // Get reCAPTCHA token
    const recaptchaToken = registerRecaptchaRef.current?.getValue();
    if (!recaptchaToken) {
      toast({
        title: "Verificación requerida",
        description: "Por favor completa la verificación reCAPTCHA.",
        variant: "destructive",
      });
      return;
    }
    
    registerMutation.mutate({ ...registerData, recaptchaToken });
  };

  const features = [
    {
      icon: Users,
      title: "Gestión Completa",
      description: "Administra clientes, ventas y pagos desde un solo lugar"
    },
    {
      icon: Zap,
      title: "Automatización",
      description: "Recordatorios automáticos y seguimiento inteligente"
    },
    {
      icon: Shield,
      title: "Seguridad Total",
      description: "Datos protegidos con encriptación de nivel bancario"
    },
    {
      icon: Sparkles,
      title: "IA Integrada",
      description: "Infinity AI responde tus consultas al instante"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Header */}
      <header className="relative z-50 border-b border-gray-200/50 dark:border-gray-700/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-2">
              <Globe className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Infinity TravelOS
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400">
                  Inicio
                </Button>
              </Link>
              <Button 
                variant="default"
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                Login
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
      {/* Left Panel - Hero/Features */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-indigo-700" />
        <div className="absolute inset-0 bg-black/20" />
        
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full" 
               style={{
                 backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Ccircle cx='7' cy='7' r='1'/%3E%3Ccircle cx='27' cy='7' r='1'/%3E%3Ccircle cx='47' cy='7' r='1'/%3E%3Ccircle cx='7' cy='27' r='1'/%3E%3Ccircle cx='27' cy='27' r='1'/%3E%3Ccircle cx='47' cy='27' r='1'/%3E%3Ccircle cx='7' cy='47' r='1'/%3E%3Ccircle cx='27' cy='47' r='1'/%3E%3Ccircle cx='47' cy='47' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
               }} 
          />
        </div>

        <div className="relative z-10 flex flex-col justify-center p-12 text-white">
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="relative">
                <Globe className="h-10 w-10 text-white animate-pulse" />
                <div className="absolute inset-0 h-10 w-10 text-white animate-spin opacity-30">
                  <Globe />
                </div>
              </div>
              <span className="text-2xl font-bold">Infinity TravelOS</span>
            </div>
            <h1 className="text-4xl font-bold mb-4 leading-tight">
              Transforma tu agencia con el poder de la automatización
            </h1>
            <p className="text-xl text-blue-100 mb-8">
              Únete a miles de agencias que ya están creciendo con nuestro sistema integral de gestión
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="flex items-start space-x-4 p-4 rounded-lg bg-white/10 backdrop-blur-sm">
                <div className="flex-shrink-0">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <feature.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">{feature.title}</h3>
                  <p className="text-blue-100 text-sm">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Auth Forms */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-2 mb-8">
            <Globe className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Infinity TravelOS
            </span>
          </div>

          <Card className="border-0 shadow-2xl">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white">
                Bienvenido
              </CardTitle>
              <CardDescription className="text-slate-600 dark:text-slate-300">
                Accede a tu sistema de gestión de viajes
              </CardDescription>
            </CardHeader>

            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login">Iniciar Sesión</TabsTrigger>
                  <TabsTrigger value="register">Crear Cuenta</TabsTrigger>
                </TabsList>

                {/* Login Tab */}
                <TabsContent value="login" className="space-y-4">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="tu@email.com"
                          value={loginData.email}
                          onChange={(e) => setLoginData(prev => ({ ...prev, email: e.target.value }))}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password">Contraseña</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={loginData.password}
                          onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                          className="pl-10 pr-10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {/* reCAPTCHA for login */}
                    {recaptchaSiteKey && (
                      <div className="flex justify-center">
                        <ReCAPTCHA
                          ref={loginRecaptchaRef}
                          sitekey={recaptchaSiteKey}
                          theme="light"
                        />
                      </div>
                    )}

                    <Button 
                      type="submit" 
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? "Iniciando sesión..." : "Iniciar Sesión"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </form>

                  <div className="text-center">
                    <a href="#" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                      ¿Olvidaste tu contraseña?
                    </a>
                  </div>
                </TabsContent>

                {/* Register Tab */}
                <TabsContent value="register" className="space-y-4">
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">Nombre</Label>
                        <Input
                          id="firstName"
                          placeholder="Nombre"
                          value={registerData.firstName}
                          onChange={(e) => setRegisterData(prev => ({ ...prev, firstName: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Apellido</Label>
                        <Input
                          id="lastName"
                          placeholder="Apellido"
                          value={registerData.lastName}
                          onChange={(e) => setRegisterData(prev => ({ ...prev, lastName: e.target.value }))}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="registerEmail">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          id="registerEmail"
                          type="email"
                          placeholder="tu@email.com"
                          value={registerData.email}
                          onChange={(e) => setRegisterData(prev => ({ 
                            ...prev, 
                            email: e.target.value,
                            username: e.target.value.split('@')[0] // Auto-generate username
                          }))}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="registerPassword">Contraseña</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          id="registerPassword"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={registerData.password}
                          onChange={(e) => setRegisterData(prev => ({ ...prev, password: e.target.value }))}
                          className="pl-10 pr-10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      
                      {/* Password Strength Indicator */}
                      {registerData.password && (
                        <div className="mt-2 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                          {/* Strength Level and Progress Bar */}
                          <div className="mb-3">
                            <div className="flex items-center justify-between mb-2">
                              <div className="text-sm font-medium text-slate-700 dark:text-slate-300">Fortaleza de la contraseña:</div>
                              {getPasswordStrength(registerData.password).strengthLabel && (
                                <span className={`text-sm font-semibold ${getPasswordStrength(registerData.password).strengthColor}`}>
                                  {getPasswordStrength(registerData.password).strengthLabel}
                                </span>
                              )}
                            </div>
                            {getPasswordStrength(registerData.password).strengthLevel > 0 && (
                              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                <div 
                                  className={`h-2 rounded-full transition-all duration-300 ${getPasswordStrength(registerData.password).barColor}`}
                                  style={{ width: `${getPasswordStrength(registerData.password).strengthPercentage}%` }}
                                ></div>
                              </div>
                            )}
                          </div>
                          
                          <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Requisitos de contraseña:</div>
                          <div className="space-y-1 text-xs">
                            {[
                              { key: 'minLength', text: 'Mínimo 8 caracteres', check: getPasswordStrength(registerData.password).checks.minLength },
                              { key: 'hasUppercase', text: 'Al menos una mayúscula (A-Z)', check: getPasswordStrength(registerData.password).checks.hasUppercase },
                              { key: 'hasLowercase', text: 'Al menos una minúscula (a-z)', check: getPasswordStrength(registerData.password).checks.hasLowercase },
                              { key: 'hasNumber', text: 'Al menos un número (0-9)', check: getPasswordStrength(registerData.password).checks.hasNumber },
                              { key: 'hasSpecialChar', text: 'Al menos un carácter especial (!@#$%)', check: getPasswordStrength(registerData.password).checks.hasSpecialChar }
                            ].map(requirement => (
                              <div key={requirement.key} className="flex items-center space-x-2">
                                {requirement.check ? (
                                  <Check className="h-3 w-3 text-green-600" />
                                ) : (
                                  <X className="h-3 w-3 text-red-500" />
                                )}
                                <span className={requirement.check ? 'text-green-700 dark:text-green-400' : 'text-slate-600 dark:text-slate-400'}>
                                  {requirement.text}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirmar Contraseña</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={registerData.confirmPassword}
                          onChange={(e) => setRegisterData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                          className="pl-10 pr-10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      
                      {/* Password Match Indicator */}
                      {registerData.confirmPassword && (
                        <div className="flex items-center space-x-2 mt-1">
                          {passwordsMatch ? (
                            <>
                              <Check className="h-3 w-3 text-green-600" />
                              <span className="text-xs text-green-700 dark:text-green-400">Las contraseñas coinciden</span>
                            </>
                          ) : (
                            <>
                              <X className="h-3 w-3 text-red-500" />
                              <span className="text-xs text-red-600 dark:text-red-400">Las contraseñas no coinciden</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-sm">
                        Al crear una cuenta, aceptas nuestros términos de servicio y política de privacidad.
                      </AlertDescription>
                    </Alert>

                    {/* reCAPTCHA for register */}
                    {recaptchaSiteKey && (
                      <div className="flex justify-center">
                        <ReCAPTCHA
                          ref={registerRecaptchaRef}
                          sitekey={recaptchaSiteKey}
                          theme="light"
                        />
                      </div>
                    )}

                    <Button 
                      type="submit" 
                      className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? "Creando cuenta..." : "Crear Cuenta"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>


        </div>
      </div>
      </div>
    </div>
  );
}