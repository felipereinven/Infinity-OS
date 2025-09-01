import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Users, MessageSquare, Target, TrendingUp, Phone, Mail, Building, Calendar, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

// Types
interface PipelineStage {
  id: number;
  name: string;
  position: number;
  color?: string;
  isActive: boolean;
}

interface Lead {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  source?: string;
  interest?: string;
  budget?: string;
  travelDate?: string;
  destination?: string;
  notes?: string;
  stageId: number;
  priority: string;
  score: number;
  createdAt: string;
  stage: PipelineStage;
}

// Form schemas
const leadFormSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  company: z.string().optional(),
  source: z.string().optional(),
  interest: z.string().optional(),
  budget: z.string().optional(),
  travelDate: z.string().optional(),
  destination: z.string().optional(),
  notes: z.string().optional(),
  stageId: z.number(),
  priority: z.string().default("medium"),
});

type LeadFormData = z.infer<typeof leadFormSchema>;

export default function CRM() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isLeadDialogOpen, setIsLeadDialogOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [selectedStageId, setSelectedStageId] = useState<number | null>(null);

  // Fetch pipeline stages
  const { data: stages = [], isLoading: stagesLoading } = useQuery<PipelineStage[]>({
    queryKey: ["/api/crm/pipeline-stages"],
  });

  // Fetch leads
  const { data: leads = [], isLoading: leadsLoading } = useQuery<Lead[]>({
    queryKey: ["/api/crm/leads"],
  });

  // Initialize default stages for new users (only once)
  const hasRunInitialization = useRef(false);
  
  useEffect(() => {
    if (stages.length === 0 && !stagesLoading && !hasRunInitialization.current) {
      hasRunInitialization.current = true;
      initializeDefaultStages();
    }
  }, [stages.length, stagesLoading]);

  const initializeDefaultStages = async () => {
    const defaultStages = [
      { name: "Prospecto", position: 1, color: "#6B7280" },
      { name: "Conversación", position: 2, color: "#3B82F6" },
      { name: "Cotización", position: 3, color: "#F59E0B" },
      { name: "Negociación", position: 4, color: "#8B5CF6" },
      { name: "Venta Ganada", position: 5, color: "#10B981" },
      { name: "Venta Perdida", position: 6, color: "#EF4444" },
      { name: "Seguimiento", position: 7, color: "#6366F1" },
    ];

    try {
      for (const stage of defaultStages) {
        const response = await fetch("/api/crm/pipeline-stages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(stage),
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }
    } catch (error) {
      console.error("Error creating default stages:", error);
    }
    
    queryClient.invalidateQueries({ queryKey: ["/api/crm/pipeline-stages"] });
  };

  // Create/Update lead mutation
  const leadMutation = useMutation({
    mutationFn: async (data: LeadFormData) => {
      const url = editingLead ? `/api/crm/leads/${editingLead.id}` : "/api/crm/leads";
      const method = editingLead ? "PATCH" : "POST";
      
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/leads"] });
      setIsLeadDialogOpen(false);
      setEditingLead(null);
      toast({
        title: editingLead ? "Lead actualizado" : "Lead creado",
        description: editingLead 
          ? "El lead ha sido actualizado correctamente" 
          : "El nuevo lead ha sido creado exitosamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Hubo un problema al guardar el lead",
        variant: "destructive",
      });
    },
  });

  // Update lead stage mutation (for drag & drop)
  const updateStageMutation = useMutation({
    mutationFn: async ({ leadId, stageId }: { leadId: number; stageId: number }) => {
      const response = await fetch(`/api/crm/leads/${leadId}/stage`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ stageId }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/leads"] });
      toast({
        title: "Lead movido",
        description: "El lead ha sido movido correctamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo mover el lead",
        variant: "destructive",
      });
    },
  });

  // Lead form
  const form = useForm<LeadFormData>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      source: "",
      interest: "",
      budget: "",
      destination: "",
      notes: "",
      stageId: stages[0]?.id || 1,
      priority: "medium",
    },
  });

  useEffect(() => {
    if (editingLead) {
      form.reset({
        name: editingLead.name,
        email: editingLead.email || "",
        phone: editingLead.phone || "",
        company: editingLead.company || "",
        source: editingLead.source || "",
        interest: editingLead.interest || "",
        budget: editingLead.budget || "",
        travelDate: editingLead.travelDate || "",
        destination: editingLead.destination || "",
        notes: editingLead.notes || "",
        stageId: editingLead.stageId,
        priority: editingLead.priority,
      });
    } else {
      form.reset({
        name: "",
        email: "",
        phone: "",
        company: "",
        source: "",
        interest: "",
        budget: "",
        destination: "",
        notes: "",
        stageId: selectedStageId || stages[0]?.id || 1,
        priority: "medium",
      });
    }
  }, [editingLead, selectedStageId, stages, form]);

  const onSubmit = (data: LeadFormData) => {
    leadMutation.mutate(data);
  };

  // Group leads by stage
  const leadsByStage = stages.reduce((acc: Record<number, Lead[]>, stage: PipelineStage) => {
    acc[stage.id] = leads.filter(lead => lead.stageId === stage.id);
    return acc;
  }, {});

  // Handle drag end
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;
    
    // If dropped in the same position, do nothing
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    const leadId = parseInt(draggableId);
    const newStageId = parseInt(destination.droppableId);

    updateStageMutation.mutate({ leadId, stageId: newStageId });
  };

  const openNewLeadDialog = (stageId?: number) => {
    setEditingLead(null);
    setSelectedStageId(stageId || null);
    setIsLeadDialogOpen(true);
  };

  const openEditLeadDialog = (lead: Lead) => {
    setEditingLead(lead);
    setIsLeadDialogOpen(true);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-500";
      case "medium": return "bg-yellow-500";
      case "low": return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  const getSourceIcon = (source?: string) => {
    switch (source?.toLowerCase()) {
      case "whatsapp": return "💬";
      case "instagram": return "📸";
      case "facebook": return "📘";
      case "tiktok": return "🎵";
      case "website": return "🌐";
      case "referral": return "👥";
      default: return "📧";
    }
  };

  if (stagesLoading || leadsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Cargando pipeline...</div>
      </div>
    );
  }

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              CRM Pipeline
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Gestiona tus leads y prospectos a través del embudo de ventas
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Button 
              onClick={() => openNewLeadDialog()}
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Lead
            </Button>
          </div>
        </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Total Leads</p>
                <p className="text-2xl font-bold">{leads.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">En Negociación</p>
                <p className="text-2xl font-bold">
                  {leads.filter(l => l.stage.name === "Negociación").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              <div>
                <p className="text-sm text-muted-foreground">Ventas Ganadas</p>
                <p className="text-2xl font-bold">
                  {leads.filter(l => l.stage.name === "Venta Ganada").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">En Conversación</p>
                <p className="text-2xl font-bold">
                  {leads.filter(l => l.stage.name === "Conversación").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="overflow-x-auto">
          <div className="flex gap-6 min-w-max pb-4" style={{ minWidth: 'calc(320px * 7)' }}>
            {stages.map((stage: PipelineStage) => (
              <div key={stage.id} className="flex flex-col w-80 flex-shrink-0">
                <Card className="flex-1 min-h-[600px]">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: stage.color || "#6B7280" }}
                      />
                      {stage.name}
                      <Badge variant="secondary" className="ml-auto">
                        {leadsByStage[stage.id]?.length || 0}
                      </Badge>
                    </CardTitle>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openNewLeadDialog(stage.id)}
                    className="w-full"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Añadir
                  </Button>
                </CardHeader>
                <CardContent className="pt-0">
                  <Droppable droppableId={stage.id.toString()}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`space-y-2 min-h-[400px] p-1 rounded-lg transition-colors ${
                          snapshot.isDraggingOver ? "bg-muted/50" : ""
                        }`}
                      >
                        {leadsByStage[stage.id]?.map((lead, index) => (
                          <Draggable
                            key={lead.id}
                            draggableId={lead.id.toString()}
                            index={index}
                          >
                            {(provided, snapshot) => (
                              <Card
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`cursor-pointer hover:shadow-md transition-shadow ${
                                  snapshot.isDragging ? "shadow-lg" : ""
                                }`}
                                onClick={() => openEditLeadDialog(lead)}
                              >
                                <CardContent className="p-3">
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <h4 className="font-semibold text-sm truncate">
                                        {lead.name}
                                      </h4>
                                      <div className="flex items-center gap-1">
                                        <div
                                          className={`w-2 h-2 rounded-full ${getPriorityColor(lead.priority)}`}
                                          title={`Prioridad: ${lead.priority}`}
                                        />
                                        <span className="text-xs">
                                          {getSourceIcon(lead.source)}
                                        </span>
                                      </div>
                                    </div>
                                    
                                    {lead.company && (
                                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Building className="h-3 w-3" />
                                        {lead.company}
                                      </div>
                                    )}
                                    
                                    {lead.phone && (
                                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Phone className="h-3 w-3" />
                                        {lead.phone}
                                      </div>
                                    )}
                                    
                                    {lead.email && (
                                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Mail className="h-3 w-3" />
                                        {lead.email}
                                      </div>
                                    )}
                                    
                                    {lead.destination && (
                                      <div className="text-xs text-muted-foreground">
                                        📍 {lead.destination}
                                      </div>
                                    )}
                                    
                                    {lead.budget && (
                                      <div className="flex items-center gap-1 text-xs text-green-600">
                                        <DollarSign className="h-3 w-3" />
                                        ${lead.budget}
                                      </div>
                                    )}
                                    
                                    {lead.travelDate && (
                                      <div className="flex items-center gap-1 text-xs text-blue-600">
                                        <Calendar className="h-3 w-3" />
                                        {new Date(lead.travelDate).toLocaleDateString()}
                                      </div>
                                    )}
                                    
                                    <div className="flex items-center justify-between">
                                      <Badge variant="outline" className="text-xs">
                                        Score: {lead.score}/100
                                      </Badge>
                                      <span className="text-xs text-muted-foreground">
                                        {new Date(lead.createdAt).toLocaleDateString()}
                                      </span>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </CardContent>
              </Card>
            </div>
          ))}
          </div>
        </div>
      </DragDropContext>

      {/* Lead Dialog */}
      <Dialog open={isLeadDialogOpen} onOpenChange={setIsLeadDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingLead ? "Editar Lead" : "Crear Nuevo Lead"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre *</FormLabel>
                      <FormControl>
                        <Input placeholder="Nombre del lead" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="email@ejemplo.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Teléfono</FormLabel>
                      <FormControl>
                        <Input placeholder="+1 234 567 8900" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="company"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Empresa</FormLabel>
                      <FormControl>
                        <Input placeholder="Nombre de la empresa" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="source"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fuente</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccionar fuente" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="whatsapp">WhatsApp</SelectItem>
                          <SelectItem value="instagram">Instagram</SelectItem>
                          <SelectItem value="facebook">Facebook</SelectItem>
                          <SelectItem value="tiktok">TikTok</SelectItem>
                          <SelectItem value="website">Website</SelectItem>
                          <SelectItem value="referral">Referencia</SelectItem>
                          <SelectItem value="other">Otro</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Prioridad</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="high">Alta</SelectItem>
                          <SelectItem value="medium">Media</SelectItem>
                          <SelectItem value="low">Baja</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="stageId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Etapa del Pipeline</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))} 
                        defaultValue={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {stages.map((stage: PipelineStage) => (
                            <SelectItem key={stage.id} value={stage.id.toString()}>
                              {stage.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="budget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Presupuesto</FormLabel>
                      <FormControl>
                        <Input placeholder="5000" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="destination"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Destino</FormLabel>
                      <FormControl>
                        <Input placeholder="París, Francia" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="travelDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha de Viaje</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="interest"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Interés/Servicio</FormLabel>
                    <FormControl>
                      <Input placeholder="Tour por Europa, vuelos, hoteles..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notas</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Notas adicionales sobre el lead..."
                        rows={3}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsLeadDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={leadMutation.isPending}>
                  {leadMutation.isPending ? "Guardando..." : editingLead ? "Actualizar" : "Crear"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}