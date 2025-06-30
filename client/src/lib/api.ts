import { apiRequest } from "./queryClient";
import type { 
  Client, InsertClient, 
  Sale, InsertSale,
  Payment, InsertPayment,
  Reminder, InsertReminder,
  Document
} from "@shared/schema";

// Client API functions
export const clientsApi = {
  getAll: () => "/api/clients",
  getById: (id: number) => `/api/clients/${id}`,
  search: (query: string) => `/api/clients/search/${query}`,
  
  create: async (data: InsertClient): Promise<Client> => {
    const response = await apiRequest("POST", "/api/clients", data);
    return response.json();
  },
  
  update: async (id: number, data: Partial<InsertClient>): Promise<Client> => {
    const response = await apiRequest("PUT", `/api/clients/${id}`, data);
    return response.json();
  },
  
  delete: async (id: number): Promise<void> => {
    await apiRequest("DELETE", `/api/clients/${id}`);
  }
};

// Sales API functions
export const salesApi = {
  getAll: () => "/api/sales",
  getById: (id: number) => `/api/sales/${id}`,
  
  create: async (data: InsertSale): Promise<Sale> => {
    const response = await apiRequest("POST", "/api/sales", data);
    return response.json();
  },
  
  update: async (id: number, data: Partial<InsertSale>): Promise<Sale> => {
    const response = await apiRequest("PUT", `/api/sales/${id}`, data);
    return response.json();
  }
};

// Payments API functions
export const paymentsApi = {
  getAll: (saleId?: number) => saleId ? `/api/payments?saleId=${saleId}` : "/api/payments",
  
  create: async (data: InsertPayment): Promise<Payment> => {
    const response = await apiRequest("POST", "/api/payments", data);
    return response.json();
  }
};

// Reminders API functions
export const remindersApi = {
  getAll: () => "/api/reminders",
  getUpcoming: () => "/api/reminders/upcoming",
  
  create: async (data: InsertReminder): Promise<Reminder> => {
    const response = await apiRequest("POST", "/api/reminders", data);
    return response.json();
  },
  
  complete: async (id: number): Promise<Reminder> => {
    const response = await apiRequest("PUT", `/api/reminders/${id}/complete`);
    return response.json();
  }
};

// Documents API functions
export const documentsApi = {
  getAll: (clientId?: number, saleId?: number) => {
    const params = new URLSearchParams();
    if (clientId) params.append("clientId", clientId.toString());
    if (saleId) params.append("saleId", saleId.toString());
    return `/api/documents?${params.toString()}`;
  },
  
  upload: async (file: File, metadata: {
    documentType?: string;
    clientId?: number;
    saleId?: number;
    uploadedBy?: number;
  }): Promise<Document> => {
    const formData = new FormData();
    formData.append("file", file);
    if (metadata.documentType) formData.append("documentType", metadata.documentType);
    if (metadata.clientId) formData.append("clientId", metadata.clientId.toString());
    if (metadata.saleId) formData.append("saleId", metadata.saleId.toString());
    if (metadata.uploadedBy) formData.append("uploadedBy", metadata.uploadedBy.toString());
    
    const response = await fetch("/api/documents/upload", {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    
    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }
    
    return response.json();
  },
  
  delete: async (id: number): Promise<void> => {
    await apiRequest("DELETE", `/api/documents/${id}`);
  }
};

// Products API functions
export const productsApi = {
  getAll: () => "/api/products"
};

// Dashboard API functions
export const dashboardApi = {
  getStats: () => "/api/dashboard/stats"
};

// AI Assistant API functions
export const aiApi = {
  query: async (query: string): Promise<{ response: string }> => {
    const response = await apiRequest("POST", "/api/ai/query", { query });
    return response.json();
  }
};
