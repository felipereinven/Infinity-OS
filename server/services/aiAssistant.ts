import OpenAI from "openai";
import type { IStorage } from "../storage";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "your-openai-key"
});

class AIAssistant {
  async processQuery(query: string, storage: IStorage, user: any): Promise<string> {
    try {
      // Analyze the query to determine what data to fetch
      const intent = await this.analyzeIntent(query);
      
      let context = "";
      const isFirstMessage = query.toLowerCase().includes('hola') || query.toLowerCase().includes('hi') || query.toLowerCase().includes('hello');
      
      // Fetch relevant data based on intent
      switch (intent.type) {
        case "sales_stats":
          const stats = await storage.getSalesStats(user.id);
          context = `Estadísticas actuales de ${user.firstName}: ${stats.totalSales} ventas totales, $${stats.monthlySales} en ventas mensuales, $${stats.pendingPayments} en pagos pendientes, ${stats.weeklyTrips} viajes esta semana.`;
          break;
          
        case "client_info":
          if (intent.clientName) {
            const clients = await storage.searchClients(intent.clientName, user.id);
            context = `Clientes encontrados para "${intent.clientName}": ${clients.map(c => `${c.firstName} ${c.lastName} (${c.email})`).join(", ")}`;
          } else {
            const allClients = await storage.getClients(user.id);
            context = `Tienes ${allClients.length} clientes en total.`;
          }
          break;
          
        case "team_analytics":
          const teamStats = await storage.getSalesTeamStats(user.id);
          if (teamStats.activeUsers > 0) {
            context = `Equipo de ventas: ${teamStats.totalUsers} asesores en total, ${teamStats.activeUsers} con ventas activas. Mejor vendedor: ${teamStats.topSalesperson?.name || 'No determinado'} con ${teamStats.topSalesperson?.totalSales || 0} ventas y $${teamStats.topSalesperson?.totalRevenue || 0} en ingresos.`;
          } else {
            context = `Tienes ${teamStats.totalUsers} asesores registrados, pero ninguno ha registrado ventas aún.`;
          }
          break;
          
        case "payment_reminders":
          const reminders = await storage.getUpcomingReminders(user.id);
          const paymentReminders = reminders.filter(r => r.type === "payment");
          context = `Recordatorios de pago: ${paymentReminders.map(r => `${r.title} - ${r.description || 'Sin descripción'}`).join(", ")}`;
          break;
          
        case "recent_sales":
          const recentSales = await storage.getSales(user.id, 10);
          context = `Ventas recientes: ${recentSales.map(s => `Cliente ID ${s.clientId} - ${s.productName} ($${s.totalAmount})`).join(", ")}`;
          break;
          
        case "top_sales":
          const allSales = await storage.getSales(user.id, 100);
          const sortedSales = allSales.sort((a, b) => parseFloat(b.totalAmount) - parseFloat(a.totalAmount));
          const topSales = sortedSales.slice(0, 5);
          context = `Ventas más grandes: ${topSales.map(s => `Cliente ID ${s.clientId} - ${s.productName} ($${s.totalAmount})`).join(", ")}`;
          break;
          
        case "travel_reminders":
          const travelReminders = await storage.getUpcomingReminders(user.id);
          const travels = travelReminders.filter(r => r.type === "travel" || r.type === "trip");
          context = `Próximos viajes: ${travels.map(r => `${r.title} - ${r.description || 'Sin descripción'}`).join(", ")}`;
          break;
          
        case "reports":
          const reports = await storage.getAdvancedReports(user.id);
          const recentTrend = reports.monthlyTrends.slice(-3);
          const topProduct = reports.topProducts[0];
          context = `Reportes: Últimos 3 meses - ${recentTrend.map(m => `${m.month}: ${m.sales} ventas, $${m.revenue}`).join("; ")}. Producto más vendido: ${topProduct?.product || 'N/A'} (${topProduct?.sales || 0} ventas). ${reports.clientAnalytics.totalClients} clientes totales, ${reports.clientAnalytics.newThisMonth} nuevos este mes. Próximos eventos: ${reports.upcomingEvents.slice(0, 3).map(e => `${e.date}: ${e.event}`).join(", ")}.`;
          break;
          
        case "today_events":
          const today = new Date();
          const todayReminders = await storage.getUpcomingReminders(user.id);
          const todayEvents = todayReminders.filter(r => {
            const eventDate = new Date(r.reminderDate);
            return eventDate.toDateString() === today.toDateString();
          });
          context = `Eventos de hoy: ${todayEvents.map(r => `${r.title} - ${r.description || 'Sin descripción'}`).join(", ")}`;
          break;
          
        case "general":
        default:
          if (isFirstMessage) {
            const stats = await storage.getSalesStats(user.id);
            context = `Usuario actual: ${user.firstName} ${user.lastName} (${user.organizationName || 'Agencia de Viajes'}). Estadísticas: ${stats.totalSales} ventas totales, $${stats.monthlySales} en ventas mensuales.`;
          }
          break;
      }

      // Generate response using OpenAI
      // Using GPT-4o for better compatibility and reliability
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `Eres Infinity AI, el asistente inteligente especializado en turismo para Infinity TravelOS. Tu especialidad es ayudar a agentes de viajes y administradores de agencias de turismo.
            
            CONTEXTO DE TURISMO:
            - Eres experto en destinos turísticos, paquetes de viaje, hoteles, vuelos, tours y actividades
            - Conoces sobre gestión de agencias de viaje, CRM turístico, ventas de servicios turísticos
            - Puedes ayudar con itinerarios, reservas, facturación turística, seguimiento de clientes
            - Entiendes términos como: pax, vouchers, traslados, city tours, paquetes todo incluido, temporada alta/baja
            
            INSTRUCCIONES:
            - Responde SIEMPRE en español con un tono profesional pero amigable
            - Si es la primera interacción, saluda al usuario por su nombre: "¡Hola ${user.firstName}!"
            - En conversaciones posteriores, NO repitas el nombre a menos que sea relevante
            - Formatea los datos claramente, usa listas cuando sea apropiado
            - Destaca información importante como pagos vencidos, viajes próximos, fechas críticas
            - Si no tienes datos específicos, ofrece ayuda con consultas relacionadas al turismo
            
            USUARIO ACTUAL: ${user.firstName} ${user.lastName} - ${user.organizationName || 'Agencia de Viajes'}
            DATOS DEL CONTEXTO: ${context}`
          },
          {
            role: "user",
            content: query
          }
        ],
        max_tokens: 500,
        temperature: 0.7,
      });

      return response.choices[0].message.content || "No pude procesar tu solicitud. Por favor reformula tu pregunta.";
      
    } catch (error) {
      console.error("AI Assistant error:", error);
      return "Lo siento, tengo problemas para procesar tu solicitud en este momento. Por favor inténtalo de nuevo más tarde.";
    }
  }

  private async analyzeIntent(query: string): Promise<{
    type: string;
    clientName?: string;
    confidence: number;
  }> {
    try {
      // Using GPT-4o for better compatibility and reliability
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `Analiza la consulta del usuario en español y determina la intención. Responde con JSON en este formato:
            {
              "type": "sales_stats|client_info|payment_reminders|recent_sales|top_sales|travel_reminders|today_events|general",
              "clientName": "nombre del cliente si se menciona",
              "confidence": 0.0-1.0
            }
            
            Tipos de consulta:
            - sales_stats: estadísticas de ventas, facturación, ingresos, cuánto vendimos
            - client_info: información de clientes, cuántos clientes
            - payment_reminders: cobros pendientes, pagos por recibir
            - recent_sales: ventas recientes, últimas ventas
            - top_sales: ventas más grandes, mejores ventas
            - travel_reminders: viajes próximos, salidas, regresos
            - today_events: eventos de hoy, agenda del día
            - team_analytics: asesores de venta, equipo, quién vende más, rendimiento del equipo
            - reports: reportes, análisis, tendencias, productos más vendidos
            - general: saludos, consultas generales`
          },
          {
            role: "user",
            content: query
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 200,
        temperature: 0.3,
      });

      const result = JSON.parse(response.choices[0].message.content || '{"type": "general", "confidence": 0.5}');
      return result;
      
    } catch (error) {
      console.error("Intent analysis error:", error);
      return { type: "general", confidence: 0.5 };
    }
  }
}

export const aiAssistant = new AIAssistant();
