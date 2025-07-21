import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

const INACTIVITY_TIME = 2 * 60 * 60 * 1000; // 2 hours in milliseconds
const WARNING_TIME = 10 * 60 * 1000; // 10 minutes before expiry

export function useSessionTimeout() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const timeoutRef = useRef<NodeJS.Timeout>();
  const warningTimeoutRef = useRef<NodeJS.Timeout>();
  
  const resetTimer = () => {
    // Clear existing timers
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
    
    // Set warning timer (10 minutes before expiry)
    warningTimeoutRef.current = setTimeout(() => {
      toast({
        title: "Sesión por expirar",
        description: "Tu sesión expirará en 10 minutos por inactividad. Mueve el mouse o haz clic para mantenerla activa.",
        duration: 10000,
      });
    }, INACTIVITY_TIME - WARNING_TIME);
    
    // Set logout timer (2 hours)
    timeoutRef.current = setTimeout(() => {
      // Clear all cached data
      queryClient.clear();
      
      toast({
        title: "Sesión expirada",
        description: "Tu sesión ha expirado por inactividad. Por favor, inicia sesión de nuevo.",
        variant: "destructive",
        duration: 5000,
      });
      
      // Redirect to auth page after a short delay
      setTimeout(() => {
        setLocation('/auth');
      }, 1000);
    }, INACTIVITY_TIME);
  };
  
  useEffect(() => {
    // Events that reset the timer
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    const resetOnActivity = () => {
      resetTimer();
    };
    
    // Add event listeners
    events.forEach(event => {
      document.addEventListener(event, resetOnActivity, true);
    });
    
    // Start the timer initially
    resetTimer();
    
    // Cleanup
    return () => {
      events.forEach(event => {
        document.removeEventListener(event, resetOnActivity, true);
      });
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
    };
  }, []);
  
  return { resetTimer };
}