import { useState } from "react";
import { Plus, MapPin, Calendar, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDate, formatFullName } from "@/lib/formatters";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Itinerary, Sale } from "@shared/schema";


export default function Itineraries() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    saleId: '',
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    details: {}
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch real itineraries from API
  const { data: itineraries = [], isLoading } = useQuery<Itinerary[]>({
    queryKey: ["/api/itineraries"],
  });

  // Fetch sales for dropdown
  const { data: sales = [] } = useQuery<Sale[]>({
    queryKey: ["/api/sales"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('/api/itineraries', 'POST', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/itineraries'] });
      setShowForm(false);
      setFormData({
        saleId: '',
        title: '',
        description: '',
        startDate: '',
        endDate: '',
        details: {}
      });
      toast({
        title: "¡Éxito!",
        description: "Itinerario creado correctamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Error al crear el itinerario.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.saleId || !formData.title || !formData.startDate || !formData.endDate) {
      toast({
        title: "Error",
        description: "Por favor completa todos los campos requeridos.",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate({
      saleId: parseInt(formData.saleId),
      title: formData.title,
      description: formData.description,
      startDate: new Date(formData.startDate).toISOString(),
      endDate: new Date(formData.endDate).toISOString(),
      details: formData.details
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "confirmed":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      case "completed":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusText = (status: string) => {
    switch (status.toLowerCase()) {
      case "confirmed":
        return "Confirmado";
      case "pending":
        return "Pendiente";
      case "cancelled":
        return "Cancelado";
      case "completed":
        return "Completado";
      default:
        return status;
    }
  };

  if (isLoading) {
    return (
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="space-y-6">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-48 w-full" />
            ))}
          </div>
        </div>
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
              Itinerarios
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Gestiona los itinerarios y planes de viaje de los clientes
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Itinerario
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Itinerarios</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{itineraries.length}</div>
              <p className="text-xs text-muted-foreground">
                Viajes planificados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">En Curso</CardTitle>
              <Clock className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {itineraries.filter(i => {
                  const now = new Date();
                  const start = new Date(i.startDate);
                  const end = new Date(i.endDate);
                  return start <= now && end >= now;
                }).length}
              </div>
              <p className="text-xs text-muted-foreground">
                Viajes activos
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Próximos</CardTitle>
              <Calendar className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {itineraries.filter(i => new Date(i.startDate) > new Date()).length}
              </div>
              <p className="text-xs text-muted-foreground">
                Próximos 30 días
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completados</CardTitle>
              <MapPin className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">
                {itineraries.filter(i => new Date(i.endDate) < new Date()).length}
              </div>
              <p className="text-xs text-muted-foreground">
                Este año
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Itineraries Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {itineraries.map((itinerary) => (
            <Card key={itinerary.id} className="hover:shadow-md transition-shadow bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg text-gray-900 dark:text-gray-100">{itinerary.title}</CardTitle>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                      {formatFullName(itinerary.client.firstName, itinerary.client.lastName)}
                    </p>
                  </div>
                  <Badge className={`${getStatusColor(itinerary.status)} text-xs font-semibold px-2 py-1`} variant="secondary">
                    {getStatusText(itinerary.status)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Dates */}
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-600 dark:text-gray-300">
                        {formatDate(itinerary.startDate)} - {formatDate(itinerary.endDate)}
                      </span>
                    </div>
                  </div>

                  {/* Destinations */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Destinos</h4>
                    <div className="flex flex-wrap gap-1">
                      {itinerary.details.destinations.map((destination, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {destination}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Hotels */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Alojamiento</h4>
                    <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                      {itinerary.details.hotels.slice(0, 2).map((hotel, index) => (
                        <li key={index} className="flex items-center space-x-2">
                          <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                          <span>{hotel}</span>
                        </li>
                      ))}
                      {itinerary.details.hotels.length > 2 && (
                        <li className="text-xs text-gray-500">
                          +{itinerary.details.hotels.length - 2} más...
                        </li>
                      )}
                    </ul>
                  </div>

                  {/* Activities */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Actividades</h4>
                    <div className="flex flex-wrap gap-1">
                      {itinerary.details.activities.slice(0, 3).map((activity, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {activity}
                        </Badge>
                      ))}
                      {itinerary.details.activities.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{itinerary.details.activities.length - 3}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end space-x-2 pt-4 border-t">
                    <Button variant="outline" size="sm">
                      Ver Detalles
                    </Button>
                    <Button variant="outline" size="sm">
                      Editar
                    </Button>
                    <Button variant="outline" size="sm">
                      Descargar PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {itineraries.length === 0 && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <MapPin className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No hay itinerarios</h3>
                <p className="text-gray-500 mb-4">
                  Comienza creando el primer itinerario para tus clientes.
                </p>
                <Button onClick={() => setShowForm(true)} className="bg-primary-500 hover:bg-primary-600">
                  <Plus className="h-4 w-4 mr-2" />
                  Crear Itinerario
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Create Itinerary Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Crear Nuevo Itinerario</DialogTitle>
              <DialogDescription>
                Completa la información para crear un nuevo itinerario.
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="saleId">Venta Asociada *</Label>
                  <Select value={formData.saleId} onValueChange={(value) => setFormData({...formData, saleId: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar venta" />
                    </SelectTrigger>
                    <SelectContent>
                      {sales.map((sale) => (
                        <SelectItem key={sale.id} value={sale.id.toString()}>
                          {sale.productName} - {sale.clientName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="title">Título *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder="Ej. Viaje a París"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Descripción del itinerario..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate">Fecha de Inicio *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                  />
                </div>

                <div>
                  <Label htmlFor="endDate">Fecha de Fin *</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending}
                  className="bg-primary-500 hover:bg-primary-600"
                >
                  {createMutation.isPending ? "Creando..." : "Crear Itinerario"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
