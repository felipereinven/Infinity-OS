import { useState } from "react";
import { X, Bot, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Message {
  id: string;
  type: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export default function AIAssistant({ isOpen, onClose }: AIAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "assistant",
      content: "¡Hola! Soy Infinity AI, tu asistente inteligente. Puedo ayudarte con información sobre tus clientes, ventas, pagos y más. ¿En qué puedo ayudarte?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const { toast } = useToast();

  const queryMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest("POST", "/api/ai/query", { query });
      return await response.json();
    },
    onSuccess: (data) => {
      const assistantMessage: Message = {
        id: Date.now().toString(),
        type: "assistant",
        content: data.response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
    },
    onError: (error: any) => {
      console.error("Error en consulta AI:", error);
      toast({
        title: "Error",
        description: "No pude procesar tu consulta. Intenta de nuevo.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    queryMutation.mutate(input);
    setInput("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div 
          className="absolute inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
          onClick={onClose}
        />
        <section className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-xl">
          <div className="flex h-full flex-col">
            {/* Header */}
            <div className="bg-primary-600 px-4 py-6 sm:px-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center">
                  <div className="mr-3">
                    <Bot className="text-white h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-medium text-white">Infinity AI</h2>
                    <p className="text-sm text-blue-100">Pregúntame sobre tus datos</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="text-blue-100 hover:text-white"
                  onClick={onClose}
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto">
              <ScrollArea className="h-full px-4 py-6 sm:px-6">
                <div className="space-y-4">
                  {messages.map((message) => (
                    <div key={message.id} className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          message.type === "assistant" 
                            ? "bg-primary-500" 
                            : "bg-gray-300"
                        }`}>
                          {message.type === "assistant" ? (
                            <Bot className="text-white h-4 w-4" />
                          ) : (
                            <span className="text-gray-600 text-sm font-medium">U</span>
                          )}
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className={`rounded-lg px-4 py-2 ${
                          message.type === "assistant"
                            ? "bg-gray-100"
                            : "bg-primary-500 text-white"
                        }`}>
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">
                          {message.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  {queryMutation.isPending && (
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
                          <Bot className="text-white h-4 w-4" />
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="bg-gray-100 rounded-lg px-4 py-2">
                          <p className="text-sm text-gray-900">Escribiendo...</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Input */}
            <div className="border-t border-gray-200 px-4 py-4 sm:px-6">
              <div className="flex space-x-4">
                <div className="min-w-0 flex-1">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Escribe tu pregunta..."
                    className="border border-gray-300 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    disabled={queryMutation.isPending}
                  />
                </div>
                <div className="flex-shrink-0">
                  <Button
                    onClick={handleSendMessage}
                    disabled={!input.trim() || queryMutation.isPending}
                    className="bg-primary-600 hover:bg-primary-700"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-3">
                <p className="text-xs text-gray-500">
                  Ejemplos: "¿Cuánto vendimos hoy?", "¿Quién tiene pagos vencidos?"
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
