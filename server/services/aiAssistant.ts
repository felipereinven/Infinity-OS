import OpenAI from "openai";
import type { IStorage } from "../storage";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "your-openai-key"
});

class AIAssistant {
  async processQuery(query: string, storage: IStorage): Promise<string> {
    try {
      // Analyze the query to determine what data to fetch
      const intent = await this.analyzeIntent(query);
      
      let context = "";
      
      // Fetch relevant data based on intent
      switch (intent.type) {
        case "sales_stats":
          const stats = await storage.getDashboardStats();
          context = `Current stats: ${stats.activeClients} active clients, $${stats.monthlySales} monthly sales, $${stats.pendingPayments} pending payments, ${stats.weeklyTrips} trips this week.`;
          break;
          
        case "client_info":
          if (intent.clientName) {
            const clients = await storage.searchClients(intent.clientName);
            context = `Found ${clients.length} clients matching "${intent.clientName}": ${clients.map(c => `${c.firstName} ${c.lastName} (${c.email})`).join(", ")}`;
          }
          break;
          
        case "payment_reminders":
          const reminders = await storage.getUpcomingReminders();
          const paymentReminders = reminders.filter(r => r.type === "payment");
          context = `Payment reminders: ${paymentReminders.map(r => `${r.title} - ${r.description}`).join(", ")}`;
          break;
          
        case "recent_sales":
          const recentSales = await storage.getSales(5);
          context = `Recent sales: ${recentSales.map(s => `${s.client.firstName} ${s.client.lastName} - ${s.productName} ($${s.totalAmount})`).join(", ")}`;
          break;
      }

      // Generate response using OpenAI
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `Eres Infinity AI, el asistente inteligente para Infinity TravelOS. Ayudas a agentes de viajes a encontrar rápidamente información sobre clientes, ventas, pagos y reservas de viajes.
            
            Responde SIEMPRE en español. Sé profesional, conciso y útil. Cuando proporciones datos, formatéalos claramente y destaca información importante como pagos vencidos o fechas de viaje próximas.
            
            Datos del contexto: ${context}`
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
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `Analyze the user query and determine the intent. Respond with JSON in this format:
            {
              "type": "sales_stats|client_info|payment_reminders|recent_sales|travel_info|general",
              "clientName": "extracted client name if mentioned",
              "confidence": 0.0-1.0
            }`
          },
          {
            role: "user",
            content: query
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 200,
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
