import { useState } from "react";
import { Plus, Upload, Download, Eye, Trash2, FileText, Image, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import DataTable from "@/components/Tables/DataTable";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { documentsApi, clientsApi, salesApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDate, formatFileSize, formatFullName } from "@/lib/formatters";
import type { Document, Client, Sale } from "@shared/schema";

const documentTypes = [
  { value: "receipt", label: "Comprobante de Pago" },
  { value: "invoice", label: "Factura" },
  { value: "ticket", label: "Boleto/Ticket" },
  { value: "passport", label: "Pasaporte" },
  { value: "id", label: "Identificación" },
  { value: "itinerary", label: "Itinerario" },
  { value: "voucher", label: "Voucher" },
  { value: "contract", label: "Contrato" },
  { value: "general", label: "Documento General" },
];

export default function Documents() {
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [deleteDocument, setDeleteDocument] = useState<Document | undefined>();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadMetadata, setUploadMetadata] = useState({
    documentType: "general",
    clientId: "",
    saleId: "",
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: documents = [], isLoading } = useQuery<Document[]>({
    queryKey: [documentsApi.getAll()],
  });

  const { data: clients } = useQuery<Client[]>({
    queryKey: [clientsApi.getAll()],
  });

  const { data: sales } = useQuery<Array<Sale & { client: any }>>({
    queryKey: [salesApi.getAll()],
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile) throw new Error("No file selected");
      
      return documentsApi.upload(selectedFile, {
        documentType: uploadMetadata.documentType,
        clientId: uploadMetadata.clientId ? parseInt(uploadMetadata.clientId) : undefined,
        saleId: uploadMetadata.saleId ? parseInt(uploadMetadata.saleId) : undefined,
        uploadedBy: 1, // TODO: Get from auth context
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [documentsApi.getAll()] });
      setShowUploadForm(false);
      setSelectedFile(null);
      setUploadMetadata({ documentType: "general", clientId: "", saleId: "" });
      toast({
        title: "Documento subido",
        description: "El documento ha sido subido exitosamente.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `No se pudo subir el documento: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: documentsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [documentsApi.getAll()] });
      setDeleteDocument(undefined);
      toast({
        title: "Documento eliminado",
        description: "El documento ha sido eliminado exitosamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar el documento.",
        variant: "destructive",
      });
    },
  });

  const handleUpload = () => {
    uploadMutation.mutate();
  };

  const handleDelete = () => {
    if (deleteDocument) {
      deleteMutation.mutate(deleteDocument.id);
    }
  };

  const getFileIcon = (fileType: string, fileName: string) => {
    if (fileType.startsWith("image/")) {
      return <Image className="h-4 w-4 text-blue-500" />;
    }
    if (fileType.includes("pdf")) {
      return <FileText className="h-4 w-4 text-red-500" />;
    }
    if (fileType.includes("word") || fileType.includes("document")) {
      return <FileText className="h-4 w-4 text-blue-600" />;
    }
    if (fileType.includes("excel") || fileType.includes("spreadsheet")) {
      return <FileText className="h-4 w-4 text-green-600" />;
    }
    return <File className="h-4 w-4 text-gray-500" />;
  };

  const getDocumentTypeLabel = (type: string) => {
    const docType = documentTypes.find(dt => dt.value === type);
    return docType ? docType.label : type;
  };

  const getClientFromDocument = (doc: Document) => {
    if (!doc.clientId || !clients) return null;
    return clients.find(c => c.id === doc.clientId);
  };

  const getSaleFromDocument = (doc: Document) => {
    if (!doc.saleId || !sales) return null;
    return sales.find(s => s.id === doc.saleId);
  };

  // Calculate summary statistics
  const totalSize = documents.reduce((sum, doc) => sum + doc.fileSize, 0);
  const documentsByType = documentTypes.map(type => ({
    ...type,
    count: documents.filter(doc => doc.documentType === type.value).length
  })).filter(type => type.count > 0);

  const columns = [
    {
      key: "fileName",
      title: "Documento",
      render: (_, document: Document) => (
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            {getFileIcon(document.fileType, document.fileName)}
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-gray-100">{document.originalName}</div>
            <div className="text-sm text-gray-500 dark:text-gray-300">{formatFileSize(document.fileSize)}</div>
          </div>
        </div>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: "documentType",
      title: "Tipo",
      render: (value: string) => (
        <Badge variant="outline" className="text-xs">
          {getDocumentTypeLabel(value)}
        </Badge>
      ),
      filterable: true,
    },
    {
      key: "client",
      title: "Cliente",
      render: (_, document: Document) => {
        const client = getClientFromDocument(document);
        return client ? (
          <div className="text-sm text-gray-900 dark:text-gray-100">
            {formatFullName(client.firstName, client.lastName)}
          </div>
        ) : (
          <span className="text-gray-400 dark:text-gray-600">-</span>
        );
      },
    },
    {
      key: "sale",
      title: "Venta Relacionada",
      render: (_, document: Document) => {
        const sale = getSaleFromDocument(document);
        return sale ? (
          <div>
            <div className="text-sm text-gray-900 dark:text-gray-100">{sale.productName}</div>
            <div className="text-xs text-gray-500 dark:text-gray-300">ID: {sale.id}</div>
          </div>
        ) : (
          <span className="text-gray-400 dark:text-gray-600">-</span>
        );
      },
    },
    {
      key: "createdAt",
      title: "Fecha de Subida",
      render: (value: string) => formatDate(value),
      sortable: true,
    },
  ];

  const actions = [
    {
      label: "Descargar",
      onClick: (document: Document) => {
        // In a real implementation, this would download the file
        window.open(`/api/documents/${document.id}/download`, '_blank');
      },
    },
    {
      label: "Ver",
      onClick: (document: Document) => {
        // In a real implementation, this would open a preview
        window.open(`/api/documents/${document.id}/preview`, '_blank');
      },
    },
    {
      label: "Eliminar",
      onClick: (document: Document) => setDeleteDocument(document),
      variant: "destructive" as const,
    },
  ];

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Page header */}
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-gray-100 sm:text-3xl sm:truncate">
              Documentos
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Gestiona los documentos y archivos de clientes y ventas
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Button 
              onClick={() => setShowUploadForm(true)}
              className="bg-primary-500 hover:bg-primary-600 flex items-center"
            >
              <Upload className="h-4 w-4 mr-2" />
              Subir Documento
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Documentos</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{documents.length}</div>
              <p className="text-xs text-muted-foreground">
                Archivos almacenados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Espacio Usado</CardTitle>
              <File className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatFileSize(totalSize)}</div>
              <p className="text-xs text-muted-foreground">
                Almacenamiento total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Subidos Hoy</CardTitle>
              <Upload className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {documents.filter(doc => {
                  const docDate = new Date(doc.createdAt);
                  const today = new Date();
                  return docDate.toDateString() === today.toDateString();
                }).length}
              </div>
              <p className="text-xs text-muted-foreground">
                Nuevos documentos
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tipos Únicos</CardTitle>
              <Badge className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{documentsByType.length}</div>
              <p className="text-xs text-muted-foreground">
                Categorías diferentes
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Documents by Type */}
        {documentsByType.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Documentos por Tipo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {documentsByType.map((type) => (
                  <div key={type.value} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{type.label}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-300">{type.count} archivos</div>
                    </div>
                    <Badge variant="secondary">{type.count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Documents Table */}
        <DataTable
          data={documents}
          columns={columns}
          title={`Documentos (${documents.length})`}
          loading={isLoading}
          searchPlaceholder="Buscar por nombre, tipo, cliente..."
          actions={actions}
        />

        {/* Upload Document Dialog */}
        <Dialog open={showUploadForm} onOpenChange={setShowUploadForm}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Subir Documento</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="file">Archivo *</Label>
                <Input
                  id="file"
                  type="file"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Máximo 10MB. Formatos: PDF, Word, Excel, Imágenes
                </p>
              </div>

              <div>
                <Label htmlFor="documentType">Tipo de Documento</Label>
                <Select
                  value={uploadMetadata.documentType}
                  onValueChange={(value) => setUploadMetadata(prev => ({ ...prev, documentType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione el tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {documentTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="client">Cliente (Opcional)</Label>
                <Select
                  value={uploadMetadata.clientId}
                  onValueChange={(value) => setUploadMetadata(prev => ({ ...prev, clientId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione un cliente" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Sin cliente</SelectItem>
                    {clients?.map((client) => (
                      <SelectItem key={client.id} value={client.id.toString()}>
                        {formatFullName(client.firstName, client.lastName)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="sale">Venta Relacionada (Opcional)</Label>
                <Select
                  value={uploadMetadata.saleId}
                  onValueChange={(value) => setUploadMetadata(prev => ({ ...prev, saleId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione una venta" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Sin venta</SelectItem>
                    {sales?.map((sale) => (
                      <SelectItem key={sale.id} value={sale.id.toString()}>
                        {sale.productName} - {formatFullName(sale.client?.firstName, sale.client?.lastName)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end space-x-4 pt-4">
                <Button variant="outline" onClick={() => setShowUploadForm(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={handleUpload}
                  disabled={!selectedFile || uploadMutation.isPending}
                  className="bg-primary-500 hover:bg-primary-600"
                >
                  {uploadMutation.isPending ? "Subiendo..." : "Subir"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteDocument} onOpenChange={() => setDeleteDocument(undefined)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Confirmar eliminación?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. Se eliminará permanentemente el documento{" "}
                <strong>{deleteDocument?.originalName}</strong>.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? "Eliminando..." : "Eliminar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
