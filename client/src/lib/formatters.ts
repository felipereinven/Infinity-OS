// Date formatting utilities
export const formatDate = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const formatDateTime = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatRelativeDate = (date: string | Date): string => {
  const d = new Date(date);
  const now = new Date();
  const diffTime = d.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Hoy";
  if (diffDays === 1) return "Mañana";
  if (diffDays === -1) return "Ayer";
  if (diffDays < 0) return `Hace ${Math.abs(diffDays)} días`;
  if (diffDays < 7) return `En ${diffDays} días`;
  
  return formatDate(date);
};

// Currency formatting
export const formatCurrency = (amount: string | number): string => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true,
  }).format(num);
};

// Status formatting
export const getStatusColor = (status: string): string => {
  switch (status.toLowerCase()) {
    case "paid":
    case "pagado":
      return "bg-success-100 text-success-800";
    case "pending":
    case "pendiente":
      return "bg-warning-100 text-warning-800";
    case "in_process":
    case "en proceso":
      return "bg-blue-100 text-blue-800";
    case "cancelled":
    case "cancelado":
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const getStatusText = (status: string): string => {
  switch (status.toLowerCase()) {
    case "paid":
      return "Pagado";
    case "pending":
      return "Pendiente";
    case "in_process":
      return "En proceso";
    case "cancelled":
      return "Cancelado";
    default:
      return status;
  }
};

// File size formatting
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

// Phone number formatting
export const formatPhoneNumber = (phone: string): string => {
  if (!phone) return "";
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
};

// Name formatting
export const formatFullName = (firstName: string, lastName: string): string => {
  return `${firstName || ""} ${lastName || ""}`.trim();
};
