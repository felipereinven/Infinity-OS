import { useState } from "react";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface SetGoalsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface NewGoalForm {
  userId: number;
  targetPeriod: string;
  year: number;
  month: number | null;
  quarter: number | null;
  targetAmount: string;
  targetSalesCount: number | null;
  description: string;
}

export function SetGoalsDialog({ open, onOpenChange }: SetGoalsDialogProps) {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  const [formData, setFormData] = useState<NewGoalForm>({
    userId: 0,
    targetPeriod: "monthly",
    year: currentYear,
    month: currentMonth,
    quarter: null,
    targetAmount: "",
    targetSalesCount: null,
    description: ""
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Obtener lista de asesores
  const { data: advisors, isLoading: isLoadingAdvisors } = useQuery({
    queryKey: ["/api/sales-ranking"],
    enabled: open
  });

  const createGoalMutation = useMutation({
    mutationFn: async (data: NewGoalForm) => {
      const goalData = {
        ...data,
        targetAmount: parseFloat(data.targetAmount.replace(/[,\.]/g, '')).toString(),
        month: data.targetPeriod === "monthly" ? data.month : null,
        quarter: data.targetPeriod === "quarterly" ? data.quarter : null
      };
      
      return await apiRequest("/api/sales-targets", {
        method: "POST",
        body: JSON.stringify(goalData),
      });
    },
    onSuccess: () => {
      toast({
        title: "Meta establecida",
        description: "La meta de ventas ha sido creada exitosamente.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/sales-targets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sales-ranking"] });
      onOpenChange(false);
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "No se pudo crear la meta de ventas. Intenta nuevamente.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      userId: 0,
      targetPeriod: "monthly",
      year: currentYear,
      month: currentMonth,
      quarter: null,
      targetAmount: "",
      targetSalesCount: null,
      description: ""
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.userId || !formData.targetAmount) {
      toast({
        title: "Campos requeridos",
        description: "Por favor selecciona un asesor y establece una meta de ventas.",
        variant: "destructive",
      });
      return;
    }

    createGoalMutation.mutate(formData);
  };

  const handleInputChange = (field: keyof NewGoalForm, value: string | number | null) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const formatCurrency = (value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    if (!numericValue) return '';
    
    return new Intl.NumberFormat('es-CO').format(parseInt(numericValue));
  };

  const handleAmountChange = (value: string) => {
    const formatted = formatCurrency(value);
    handleInputChange("targetAmount", formatted);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Establecer Meta de Ventas</DialogTitle>
          <DialogDescription>
            Define objetivos de ventas para los asesores del equipo.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="advisor">Asesor *</Label>
            <Select 
              value={formData.userId.toString()} 
              onValueChange={(value) => handleInputChange("userId", parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecciona un asesor" />
              </SelectTrigger>
              <SelectContent>
                {advisors?.map((advisor: any) => (
                  <SelectItem key={advisor.userId} value={advisor.userId.toString()}>
                    {advisor.user.firstName} {advisor.user.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="targetPeriod">Período *</Label>
              <Select 
                value={formData.targetPeriod} 
                onValueChange={(value) => {
                  handleInputChange("targetPeriod", value);
                  if (value === "monthly") {
                    handleInputChange("quarter", null);
                    handleInputChange("month", currentMonth);
                  } else if (value === "quarterly") {
                    handleInputChange("month", null);
                    handleInputChange("quarter", Math.ceil(currentMonth / 3));
                  } else if (value === "yearly") {
                    handleInputChange("month", null);
                    handleInputChange("quarter", null);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona período" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensual</SelectItem>
                  <SelectItem value="quarterly">Trimestral</SelectItem>
                  <SelectItem value="yearly">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="year">Año *</Label>
              <Input
                id="year"
                type="number"
                value={formData.year}
                onChange={(e) => handleInputChange("year", parseInt(e.target.value))}
                min={currentYear}
                max={currentYear + 5}
              />
            </div>
          </div>

          {formData.targetPeriod === "monthly" && (
            <div className="space-y-2">
              <Label htmlFor="month">Mes *</Label>
              <Select 
                value={formData.month?.toString() || ""} 
                onValueChange={(value) => handleInputChange("month", parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona mes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Enero</SelectItem>
                  <SelectItem value="2">Febrero</SelectItem>
                  <SelectItem value="3">Marzo</SelectItem>
                  <SelectItem value="4">Abril</SelectItem>
                  <SelectItem value="5">Mayo</SelectItem>
                  <SelectItem value="6">Junio</SelectItem>
                  <SelectItem value="7">Julio</SelectItem>
                  <SelectItem value="8">Agosto</SelectItem>
                  <SelectItem value="9">Septiembre</SelectItem>
                  <SelectItem value="10">Octubre</SelectItem>
                  <SelectItem value="11">Noviembre</SelectItem>
                  <SelectItem value="12">Diciembre</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {formData.targetPeriod === "quarterly" && (
            <div className="space-y-2">
              <Label htmlFor="quarter">Trimestre *</Label>
              <Select 
                value={formData.quarter?.toString() || ""} 
                onValueChange={(value) => handleInputChange("quarter", parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona trimestre" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Q1 (Enero - Marzo)</SelectItem>
                  <SelectItem value="2">Q2 (Abril - Junio)</SelectItem>
                  <SelectItem value="3">Q3 (Julio - Septiembre)</SelectItem>
                  <SelectItem value="4">Q4 (Octubre - Diciembre)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="targetAmount">Meta de Ventas (COP) *</Label>
            <Input
              id="targetAmount"
              value={formData.targetAmount}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetSalesCount">Número de Ventas (opcional)</Label>
            <Input
              id="targetSalesCount"
              type="number"
              value={formData.targetSalesCount || ""}
              onChange={(e) => handleInputChange("targetSalesCount", e.target.value ? parseInt(e.target.value) : null)}
              placeholder="Ej: 10 ventas"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción (opcional)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Detalles adicionales sobre la meta..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                resetForm();
              }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createGoalMutation.isPending}
            >
              {createGoalMutation.isPending ? "Creando..." : "Establecer Meta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}