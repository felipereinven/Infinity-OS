import { useState } from "react";
import { Plus, MapPin, Calendar, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { formatDate, formatFullName } from "@/lib/formatters";

// Mock data for itineraries - in a real app this would come from API
const mockItineraries = [
  {
    id: 1,
    title: "Tour Europa Clásica - Ana Martínez",
    startDate: "2024-07-15",
    endDate: "2024-07-30",
    client: { firstName: "Ana", lastName: "Martínez" },
    sale: { productName: "Tour Europa 15 días" },
    status: "confirmed",
    details: {
      destinations: ["París", "Roma", "Madrid", "Barcelona"],
      hotels: ["Hotel Eiffel", "Hotel Colosseum", "Hotel Prado", "Hotel Gothic"],
      activities: ["City Tour", "Museum Visit", "Wine Tasting", "Beach Day"]
    }
  },
  {
    id: 2,
    title: "Escapada Caribe - Carlos Rodríguez",
    startDate: "2024-08-01",
    endDate: "2024-08-08",
    client: { firstName: "Carlos", lastName: "Rodríguez" },
    sale: { productName: "Paquete Caribe" },
    status: "pending",
    details: {
      destinations: ["Cancún", "Playa del Carmen"],
      hotels: ["Resort Paradise", "Hotel Riviera"],
      activities: ["Snorkeling", "Mayan Ruins", "Beach Activities"]
    }
  }
];

export default function Itineraries() {
  const [showForm, setShowForm] = useState(false);

  // In a real implementation, this would fetch from the API
  const { data: itineraries = mockItineraries, isLoading } = useQuery({
    queryKey: ["/api/itineraries"],
    enabled: false, // Disable for mock data
  });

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
      </div>
    </div>
  );
}
