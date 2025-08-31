import { db } from "./db";
import { 
  users, clients, products, sales, payments, paymentPlans, 
  itineraries, documents, reminders, activityLogs,
  salesTargets, salesAchievements, salesCommissions
} from "../shared/schema";

export async function seedDatabase() {
  console.log("🌱 Seed deshabilitado para producción - cada usuario tendrá datos privados");
  return; // Deshabilitar seed para que cada usuario tenga datos limpios

  // CÓDIGO COMENTADO - Solo para desarrollo inicial
  /*
  console.log("🌱 Empezando a poblar la base de datos...");

  try {
    // Limpiar datos existentes (opcional)
    console.log("🧹 Limpiando datos existentes...");
    await db.delete(salesCommissions);
    await db.delete(salesAchievements);
    await db.delete(salesTargets);
    await db.delete(activityLogs);
    await db.delete(reminders);
    await db.delete(documents);
    await db.delete(itineraries);
    await db.delete(paymentPlans);
    await db.delete(payments);
    await db.delete(sales);
    await db.delete(products);
    await db.delete(clients);
    await db.delete(users);

    // 1. Usuarios
    console.log("👥 Creando usuarios...");
    const userData = [
      {
        username: "tomas",
        email: "tomas@viajesmundo.com",
        password: "admin123",
        firstName: "Tomás",
        lastName: "García",
        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=150&h=150",
        role: "admin",
        isActive: true
      },
      {
        username: "maria",
        email: "maria@viajesmundo.com",
        password: "maria123", 
        firstName: "María",
        lastName: "López",
        role: "sales",
        isActive: true
      },
      {
        username: "carlos",
        email: "carlos@viajesmundo.com",
        password: "carlos123",
        firstName: "Carlos",
        lastName: "Mendoza", 
        role: "sales",
        isActive: true
      },
      {
        username: "laura",
        email: "laura@viajesmundo.com",
        password: "laura123",
        firstName: "Laura",
        lastName: "Silva",
        role: "sales",
        isActive: true
      },
      {
        username: "ana",
        email: "ana@viajesmundo.com",
        password: "ana123",
        firstName: "Ana",
        lastName: "Torres",
        role: "sales",
        isActive: true
      },
      {
        username: "diego",
        email: "diego@viajesmundo.com",
        password: "diego123",
        firstName: "Diego",
        lastName: "Morales",
        role: "sales",
        isActive: true
      }
    ];

    const createdUsers = await db.insert(users).values(userData).returning();
    console.log(`✅ ${createdUsers.length} usuarios creados`);

    // 2. Productos/Servicios
    console.log("🎯 Creando productos y servicios...");
    const productData = [
      {
        name: "Paquete Europa Clásica",
        type: "package",
        basePrice: "2500.00",
        description: "Tour de 15 días por las principales ciudades europeas: París, Roma, Barcelona, Amsterdam",
        isActive: true
      },
      {
        name: "Vuelo Miami-Bogotá",
        type: "flight",
        basePrice: "450.00",
        description: "Vuelo directo Miami-Bogotá con Avianca",
        isActive: true
      },
      {
        name: "Hotel Marriott Cartagena",
        type: "hotel",
        basePrice: "180.00",
        description: "Hotel 5 estrellas en el centro histórico de Cartagena, 3 noches",
        isActive: true
      },
      {
        name: "Crucero Caribe",
        type: "cruise",
        basePrice: "1200.00",
        description: "Crucero de 7 días por el Caribe visitando Jamaica, Cozumel y Bahamas",
        isActive: true
      },
      {
        name: "Safari Kenya",
        type: "tour",
        basePrice: "3500.00",
        description: "Safari de 10 días en Kenya con alojamiento en lodges de lujo",
        isActive: true
      },
      {
        name: "Vuelo Bogotá-Madrid",
        type: "flight", 
        basePrice: "680.00",
        description: "Vuelo directo Bogotá-Madrid con Iberia",
        isActive: true
      }
    ];

    const createdProducts = await db.insert(products).values(productData).returning();
    console.log(`✅ ${createdProducts.length} productos creados`);

    // 3. Clientes
    console.log("👤 Creando clientes...");
    const clientData = [
      {
        firstName: "Ana",
        lastName: "Rodríguez",
        email: "ana.rodriguez@email.com",
        phone: "+57 300 123 4567",
        document: "52.123.456-7",
        documentType: "Cédula",
        address: "Calle 85 #15-20",
        city: "Bogotá",
        country: "Colombia",
        dateOfBirth: new Date("1985-03-15"),
        preferences: { destinos: ["Europa", "Playa"], presupuesto: "medio-alto" },
        socialMedia: "Instagram: @ana_travels",
        assignedUserId: createdUsers[1].id
      },
      {
        firstName: "Roberto",
        lastName: "Martínez",
        email: "roberto.martinez@email.com",
        phone: "+57 301 987 6543",
        document: "98.765.432-1",
        documentType: "Cédula",
        address: "Carrera 11 #93-45",
        city: "Bogotá",
        country: "Colombia", 
        dateOfBirth: new Date("1978-07-22"),
        preferences: { destinos: ["Aventura", "Safari"], presupuesto: "alto" },
        socialMedia: "Facebook: Roberto Martinez",
        assignedUserId: createdUsers[2].id
      },
      {
        firstName: "Carolina",
        lastName: "Vega",
        email: "carolina.vega@email.com",
        phone: "+57 302 555 7890",
        document: "74.852.963-4",
        documentType: "Cédula",
        address: "Avenida 19 #104-50",
        city: "Bogotá",
        country: "Colombia",
        dateOfBirth: new Date("1990-11-08"),
        preferences: { destinos: ["Cruceros", "Caribe"], presupuesto: "medio" },
        socialMedia: "WhatsApp: +57 302 555 7890",
        assignedUserId: createdUsers[1].id
      },
      {
        firstName: "Luis",
        lastName: "Herrera",
        email: "luis.herrera@email.com",
        phone: "+57 304 111 2233",
        document: "36.147.258-9",
        documentType: "Cédula",
        address: "Calle 127 #5-67",  
        city: "Bogotá",
        country: "Colombia",
        dateOfBirth: new Date("1982-05-30"),
        preferences: { destinos: ["Europa", "Cultura"], presupuesto: "alto" },
        socialMedia: "LinkedIn: Luis Herrera",
        assignedUserId: createdUsers[2].id
      },
      {
        firstName: "Isabella",
        lastName: "Jiménez",
        email: "isabella.jimenez@email.com",
        phone: "+57 305 444 5566",
        document: "15.975.384-2",
        documentType: "Cédula",
        address: "Carrera 15 #85-12",
        city: "Medellín",
        country: "Colombia",
        dateOfBirth: new Date("1987-12-03"),
        preferences: { destinos: ["Playa", "Romance"], presupuesto: "medio" },
        socialMedia: "Instagram: @isa_wanderlust",
        assignedUserId: createdUsers[1].id
      },
      {
        firstName: "Miguel",
        lastName: "Torres",
        email: "miguel.torres@email.com",
        phone: "+57 306 777 8899",
        document: "63.258.147-5",
        documentType: "Cédula", 
        address: "Calle 72 #10-25",
        city: "Cali",
        country: "Colombia",
        dateOfBirth: new Date("1975-09-18"),
        preferences: { destinos: ["Negocios", "Urbano"], presupuesto: "alto" },
        socialMedia: "Twitter: @miguel_biz",
        assignedUserId: createdUsers[2].id
      }
    ];

    const createdClients = await db.insert(clients).values(clientData).returning();
    console.log(`✅ ${createdClients.length} clientes creados`);

    // 4. Ventas
    console.log("💰 Creando ventas...");
    const salesData = [
      {
        clientId: createdClients[0].id,
        productId: createdProducts[0].id,
        productName: "Paquete Europa Clásica",
        totalAmount: "2500000.00",
        paidAmount: "1500000.00",
        status: "En Proceso",
        saleDate: new Date("2024-12-15"),
        travelDate: new Date("2025-02-20"),
        salesUserId: createdUsers[1].id,
        notes: "Cliente muy entusiasmada, primera vez en Europa",
        assignedUserId: createdUsers[1].id
      },
      {
        clientId: createdClients[1].id,
        productId: createdProducts[4].id,
        productName: "Safari Kenya",
        totalAmount: "3500000.00", 
        paidAmount: "3500000.00",
        status: "pagado",
        saleDate: new Date("2024-11-20"),
        travelDate: new Date("2025-01-15"),
        salesUserId: createdUsers[1].id,
        notes: "Viaje de aniversario, muy exigente con los detalles",
        assignedUserId: createdUsers[1].id
      },
      {
        clientId: createdClients[2].id,
        productId: createdProducts[3].id,
        productName: "Crucero Caribe",
        totalAmount: "1200000.00",
        paidAmount: "600000.00",
        status: "pendiente",
        saleDate: new Date("2024-12-01"),
        travelDate: new Date("2025-03-10"),
        salesUserId: createdUsers[2].id,
        notes: "Esperando confirmación de fechas exactas",
        assignedUserId: createdUsers[2].id
      },
      {
        clientId: createdClients[3].id,
        productId: createdProducts[0].id,
        productName: "Paquete Europa Clásica",
        totalAmount: "2500000.00",
        paidAmount: "0.00",
        status: "pendiente",
        saleDate: new Date("2024-12-28"),
        travelDate: new Date("2025-04-15"),
        salesUserId: createdUsers[2].id,
        notes: "Interesado pero evaluando presupuesto",
        assignedUserId: createdUsers[2].id
      },
      {
        clientId: createdClients[4].id,
        productId: createdProducts[2].id,
        productName: "Hotel Marriott Cartagena",
        totalAmount: "540000.00",
        paidAmount: "540000.00", 
        status: "pagado",
        saleDate: new Date("2024-12-10"),
        travelDate: new Date("2025-01-05"),
        salesUserId: createdUsers[3].id,
        notes: "Luna de miel, solicita room upgrade",
        assignedUserId: createdUsers[1].id
      },
      {
        clientId: createdClients[5].id,
        productId: createdProducts[1].id,
        productName: "Vuelo Miami-Bogotá",
        totalAmount: "450000.00",
        paidAmount: "225000.00",
        status: "pendiente",
        saleDate: new Date("2024-12-22"),
        travelDate: new Date("2025-02-01"),
        salesUserId: createdUsers[3].id,
        notes: "Viaje de negocios, posible cambio de fechas",
        assignedUserId: createdUsers[3].id
      },
      // Más ventas para María González (userId 17)
      {
        clientId: createdClients[0].id,
        productId: createdProducts[2].id,
        productName: "Hotel Marriott Cartagena",
        totalAmount: "800000.00",
        paidAmount: "800000.00",
        status: "pagado",
        saleDate: new Date("2024-11-10"),
        travelDate: new Date("2024-12-15"),
        salesUserId: createdUsers[1].id,
        notes: "Cliente frecuente, excelente servicio"
      },
      {
        clientId: createdClients[2].id,
        productId: createdProducts[0].id,
        productName: "Paquete Europa Clásica",
        totalAmount: "2800000.00",
        paidAmount: "1400000.00",
        status: "pendiente",
        saleDate: new Date("2024-12-05"),
        travelDate: new Date("2025-03-20"),
        salesUserId: createdUsers[1].id,
        notes: "Segunda venta del año para este cliente"
      },
      // Más ventas para Carlos Rodríguez (userId 18)
      {
        clientId: createdClients[3].id,
        productId: createdProducts[4].id,
        productName: "Safari Kenya",
        totalAmount: "4200000.00",
        paidAmount: "2100000.00",
        status: "pendiente",
        saleDate: new Date("2024-11-25"),
        travelDate: new Date("2025-02-10"),
        salesUserId: createdUsers[2].id,
        notes: "Viaje grupal, 4 personas"
      },
      {
        clientId: createdClients[1].id,
        productId: createdProducts[3].id,
        productName: "Crucero Caribe",
        totalAmount: "1500000.00",
        paidAmount: "1500000.00",
        status: "pagado",
        saleDate: new Date("2024-10-15"),
        travelDate: new Date("2024-12-01"),
        salesUserId: createdUsers[2].id,
        notes: "Crucero familiar exitoso"
      },
      // Más ventas para Ana Martín (userId 19)
      {
        clientId: createdClients[4].id,
        productId: createdProducts[1].id,
        productName: "Vuelo Miami-Bogotá",
        totalAmount: "380000.00",
        paidAmount: "380000.00",
        status: "pagado",
        saleDate: new Date("2024-11-18"),
        travelDate: new Date("2024-12-20"),
        salesUserId: createdUsers[3].id,
        notes: "Vuelo ejecutivo, cliente VIP"
      },
      {
        clientId: createdClients[5].id,
        productId: createdProducts[2].id,
        productName: "Hotel Marriott Cartagena",
        totalAmount: "650000.00",
        paidAmount: "325000.00",
        status: "pendiente",
        saleDate: new Date("2024-12-08"),
        travelDate: new Date("2025-01-25"),
        salesUserId: createdUsers[3].id,
        notes: "Conferencia de negocios"
      }
    ];

    const createdSales = await db.insert(sales).values(salesData).returning();  
    console.log(`✅ ${createdSales.length} ventas creadas`);

    // 5. Pagos
    console.log("💳 Creando pagos...");
    const paymentsData = [
      {
        saleId: createdSales[0].id,
        amount: "1000.00",
        paymentMethod: "Transferencia",
        paymentDate: new Date("2024-12-15"),
        reference: "TRF001234",
        notes: "Primer pago - 40%"
      },
      {
        saleId: createdSales[0].id,
        amount: "500.00", 
        paymentMethod: "Tarjeta de Crédito",
        paymentDate: new Date("2024-12-20"),
        reference: "TC567890",
        notes: "Segundo pago - 20%"
      },
      {
        saleId: createdSales[1].id,
        amount: "2000.00",
        paymentMethod: "Efectivo",
        paymentDate: new Date("2024-11-20"),
        reference: "EF001",
        notes: "Anticipo"
      },
      {
        saleId: createdSales[1].id,
        amount: "1500.00",
        paymentMethod: "Cheque",
        paymentDate: new Date("2024-12-01"),
        reference: "CH123456",
        notes: "Pago final"
      },
      {
        saleId: createdSales[2].id,
        amount: "600.00",
        paymentMethod: "Transferencia",
        paymentDate: new Date("2024-12-01"),
        reference: "TRF002468",
        notes: "Anticipo 50%"
      },
      {
        saleId: createdSales[4].id,
        amount: "540.00",
        paymentMethod: "Tarjeta de Crédito",
        paymentDate: new Date("2024-12-10"),
        reference: "TC111222",
        notes: "Pago completo"
      },
      {
        saleId: createdSales[5].id,
        amount: "225.00",
        paymentMethod: "Transferencia",
        paymentDate: new Date("2024-12-22"),
        reference: "TRF003691",
        notes: "Anticipo 50%"
      }
    ];

    const createdPayments = await db.insert(payments).values(paymentsData).returning();
    console.log(`✅ ${createdPayments.length} pagos creados`);

    // 6. Planes de Pago
    console.log("📅 Creando planes de pago...");
    const paymentPlanData = [
      {
        saleId: createdSales[0].id,
        installmentNumber: 3,
        amount: "1000.00",
        dueDate: new Date("2025-01-15"),
        status: "Pendiente",
        notes: "Pago final antes del viaje"
      },
      {
        saleId: createdSales[2].id,
        installmentNumber: 2,
        amount: "600.00",
        dueDate: new Date("2025-02-01"),
        status: "Pendiente", 
        notes: "Pago final 30 días antes"
      },
      {
        saleId: createdSales[5].id,
        installmentNumber: 2,
        amount: "225.00",
        dueDate: new Date("2025-01-20"),
        status: "Pendiente",
        notes: "Pago final antes de emitir boleto"
      }
    ];

    const createdPaymentPlans = await db.insert(paymentPlans).values(paymentPlanData).returning();
    console.log(`✅ ${createdPaymentPlans.length} planes de pago creados`);

    // 7. Itinerarios
    console.log("🗺️ Creando itinerarios...");
    const itineraryData = [
      {
        saleId: createdSales[0].id,
        title: "París - Día 1",
        startDate: new Date("2025-02-20"),
        endDate: new Date("2025-02-20"),
        details: {
          day: 1,
          city: "París",
          country: "Francia",
          activities: "Llegada, Check-in hotel, Torre Eiffel",
          accommodation: "Hotel Marriott Champs-Élysées",
          meals: "Cena incluida",
          transportation: "Transfer aeropuerto-hotel",
          notes: "Llegada temprano, día libre para explorar"
        }
      },
      {
        saleId: createdSales[0].id,
        title: "París - Día 2",
        startDate: new Date("2025-02-21"),
        endDate: new Date("2025-02-21"),
        details: {
          day: 2,
          city: "París",
          country: "Francia", 
          activities: "Louvre, Crucero por el Sena, Montmartre",
          accommodation: "Hotel Marriott Champs-Élysées",
          meals: "Desayuno y almuerzo incluidos",
          transportation: "Metro París",
          notes: "Día completo de turismo"
        }
      },
      {
        saleId: createdSales[1].id,
        title: "Nairobi - Safari",
        startDate: new Date("2025-01-15"),
        endDate: new Date("2025-01-15"),
        details: {
          day: 1,
          city: "Nairobi",
          country: "Kenya",
          activities: "Llegada, Safari Parque Nacional Nairobi",
          accommodation: "Safari Park Hotel",
          meals: "Todas las comidas incluidas",
          transportation: "Vehículo 4x4 con guía",
          notes: "Primer contacto con la fauna africana"
        }
      },
      {
        saleId: createdSales[2].id,
        title: "Miami - Embarque Crucero",
        startDate: new Date("2025-03-10"),
        endDate: new Date("2025-03-10"),
        details: {
          day: 1,
          city: "Miami",
          country: "Estados Unidos",
          activities: "Embarque en crucero",
          accommodation: "Camarote Balcón - Deck 8",
          meals: "Todas las comidas incluidas",
          transportation: "Transfer aeropuerto-puerto",
          notes: "Embarque a las 4:00 PM"
        }
      }
    ];

    const createdItineraries = await db.insert(itineraries).values(itineraryData).returning();
    console.log(`✅ ${createdItineraries.length} itinerarios creados`);

    // 8. Documentos
    console.log("📄 Creando documentos...");
    const documentsData = [
      {
        clientId: createdClients[0].id,
        saleId: createdSales[0].id,
        fileName: "pasaporte_ana_rodriguez.pdf",
        originalName: "Pasaporte Ana Rodríguez.pdf",
        fileType: "application/pdf",
        fileSize: 2048576,
        filePath: "/uploads/documents/pasaporte_ana_rodriguez.pdf",
        documentType: "Pasaporte",
        uploadedBy: createdUsers[1].id
      },
      {
        clientId: createdClients[0].id,
        saleId: createdSales[0].id,
        fileName: "comprobante_pago_1000.pdf",
        originalName: "Comprobante Transferencia 1000.pdf",
        fileType: "application/pdf", 
        fileSize: 1024000,
        filePath: "/uploads/documents/comprobante_pago_1000.pdf",
        documentType: "Comprobante de Pago",
        uploadedBy: createdUsers[1].id
      },
      {
        clientId: createdClients[1].id,
        saleId: createdSales[1].id,
        fileName: "contrato_safari_kenya.pdf",
        originalName: "Contrato Safari Kenya.pdf",
        fileType: "application/pdf",
        fileSize: 3072000,
        filePath: "/uploads/documents/contrato_safari_kenya.pdf",
        documentType: "Contrato",
        uploadedBy: createdUsers[2].id
      },
      {
        clientId: createdClients[2].id,
        fileName: "cedula_carolina_vega.jpg",
        originalName: "Cédula Carolina Vega.jpg",
        fileType: "image/jpeg",
        fileSize: 512000,
        filePath: "/uploads/documents/cedula_carolina_vega.jpg",
        documentType: "Cédula",
        uploadedBy: createdUsers[1].id
      },
      {
        clientId: createdClients[4].id,
        saleId: createdSales[4].id,
        fileName: "voucher_hotel_cartagena.pdf",
        originalName: "Voucher Hotel Marriott Cartagena.pdf",
        fileType: "application/pdf",
        fileSize: 1536000,
        filePath: "/uploads/documents/voucher_hotel_cartagena.pdf",
        documentType: "Voucher",
        uploadedBy: createdUsers[1].id
      }
    ];

    const createdDocuments = await db.insert(documents).values(documentsData).returning();
    console.log(`✅ ${createdDocuments.length} documentos creados`);

    // 9. Recordatorios
    console.log("⏰ Creando recordatorios...");
    const remindersData = [
      {
        clientId: createdClients[0].id,
        saleId: createdSales[0].id,
        type: "Pago",
        title: "Pago final Europa Clásica",
        description: "Recordar cobrar el pago final de $1,000 USD para el viaje de Ana Rodríguez",
        reminderDate: new Date("2025-01-10"),
        isCompleted: false,
        assignedUserId: createdUsers[1].id
      },
      {
        clientId: createdClients[2].id,
        saleId: createdSales[2].id,
        type: "Pago",
        title: "Pago pendiente crucero",
        description: "Carolina Vega debe $600 USD del crucero por el Caribe",
        reminderDate: new Date("2025-01-25"),
        isCompleted: false,
        assignedUserId: createdUsers[1].id
      },
      {
        clientId: createdClients[1].id,
        saleId: createdSales[1].id,
        type: "Viaje", 
        title: "Salida Safari Kenya",
        description: "Roberto Martínez viaja mañana a Kenya - verificar documentos",
        reminderDate: new Date("2025-01-14"),
        isCompleted: false,
        assignedUserId: createdUsers[2].id
      },
      {
        clientId: createdClients[4].id,
        saleId: createdSales[4].id,
        type: "Viaje",
        title: "Check-in Hotel Cartagena",
        description: "Isabella Jiménez - confirmar room upgrade para luna de miel",
        reminderDate: new Date("2025-01-04"),
        isCompleted: false,
        assignedUserId: createdUsers[1].id
      },
      {
        clientId: createdClients[5].id,
        saleId: createdSales[5].id,
        type: "Pago",
        title: "Pago final vuelo Miami",
        description: "Miguel Torres debe pagar $225 USD restantes del vuelo",
        reminderDate: new Date("2025-01-15"),
        isCompleted: false,
        assignedUserId: createdUsers[2].id
      },
      {
        clientId: createdClients[3].id,
        saleId: createdSales[3].id,
        type: "Seguimiento",
        title: "Seguimiento cotización Europa",
        description: "Luis Herrera está evaluando la cotización del paquete Europa",
        reminderDate: new Date("2025-01-08"),
        isCompleted: false,
        assignedUserId: createdUsers[2].id
      }
    ];

    const createdReminders = await db.insert(reminders).values(remindersData).returning();
    console.log(`✅ ${createdReminders.length} recordatorios creados`);

    // 10. Logs de Actividad
    console.log("📋 Creando logs de actividad...");
    const activityLogData = [
      {
        entity: "sale",
        entityId: createdSales[0].id,
        action: "created",
        description: "Venta creada para Ana Rodríguez - Paquete Europa Clásica",
        userId: createdUsers[1].id
      },
      {
        entity: "payment",
        entityId: createdPayments[0].id,
        action: "created",
        description: "Pago registrado: $1,000 USD por transferencia",
        userId: createdUsers[1].id
      },
      {
        entity: "client",
        entityId: createdClients[1].id,
        action: "updated",
        description: "Información de contacto actualizada para Roberto Martínez",
        userId: createdUsers[2].id
      },
      {
        entity: "document",
        entityId: createdDocuments[0].id,
        action: "uploaded",
        description: "Pasaporte subido para Ana Rodríguez",
        userId: createdUsers[1].id
      },
      {
        entity: "sale",
        entityId: createdSales[1].id,
        action: "completed",
        description: "Venta completada - Safari Kenya totalmente pagado",
        userId: createdUsers[2].id
      }
    ];

    const createdActivityLogs = await db.insert(activityLogs).values(activityLogData).returning();
    console.log(`✅ ${createdActivityLogs.length} logs de actividad creados`);

    // 11. Metas de Ventas
    console.log("🎯 Creando metas de ventas...");
    const salesTargetsData = [
      {
        userId: createdUsers[1].id, // María López
        targetPeriod: "monthly",
        year: 2024,
        month: 12,
        targetAmount: "15000000.00", // 15 millones COP
        targetSalesCount: 8,
        description: "Meta de diciembre 2024"
      },
      {
        userId: createdUsers[2].id, // Carlos Mendoza
        targetPeriod: "monthly", 
        year: 2024,
        month: 12,
        targetAmount: "12000000.00", // 12 millones COP
        targetSalesCount: 6,
        description: "Meta de diciembre 2024"
      },
      {
        userId: createdUsers[3].id, // Laura Silva
        targetPeriod: "monthly",
        year: 2024,
        month: 12,
        targetAmount: "10000000.00", // 10 millones COP
        targetSalesCount: 5,
        description: "Meta de diciembre 2024"
      },
      {
        userId: createdUsers[1].id, // María López - meta anual
        targetPeriod: "yearly",
        year: 2024,
        targetAmount: "180000000.00", // 180 millones COP
        targetSalesCount: 96,
        description: "Meta anual 2024"
      },
      {
        userId: createdUsers[2].id, // Carlos Mendoza - meta anual
        targetPeriod: "yearly",
        year: 2024,
        targetAmount: "144000000.00", // 144 millones COP
        targetSalesCount: 72,
        description: "Meta anual 2024"
      },
      {
        userId: createdUsers[3].id, // Laura Silva - meta anual
        targetPeriod: "yearly",
        year: 2024,
        targetAmount: "120000000.00", // 120 millones COP
        targetSalesCount: 60,
        description: "Meta anual 2024"
      }
    ];

    const createdSalesTargets = await db.insert(salesTargets).values(salesTargetsData).returning();
    console.log(`✅ ${createdSalesTargets.length} metas de ventas creadas`);

    // 12. Logros de Ventas
    console.log("🏆 Creando logros de ventas...");
    const salesAchievementsData = [
      {
        userId: createdUsers[1].id, // María López
        targetId: createdSalesTargets[0].id,
        period: "monthly",
        year: 2024,
        month: 12,
        achievedAmount: "18500000.00", // 18.5 millones - superó la meta
        achievedSalesCount: 10,
        completionPercentage: "123.33",
        ranking: 1
      },
      {
        userId: createdUsers[2].id, // Carlos Mendoza
        targetId: createdSalesTargets[1].id,
        period: "monthly",
        year: 2024,
        month: 12,
        achievedAmount: "11200000.00", // 11.2 millones - casi alcanzó la meta
        achievedSalesCount: 5,
        completionPercentage: "93.33",
        ranking: 2
      },
      {
        userId: createdUsers[3].id, // Laura Silva
        targetId: createdSalesTargets[2].id,
        period: "monthly",
        year: 2024,
        month: 12,
        achievedAmount: "8750000.00", // 8.75 millones - no alcanzó la meta
        achievedSalesCount: 4,
        completionPercentage: "87.50",
        ranking: 3
      },
      {
        userId: createdUsers[1].id, // María López - logro anual
        targetId: createdSalesTargets[3].id,
        period: "yearly",
        year: 2024,
        achievedAmount: "195000000.00", // 195 millones - superó la meta anual
        achievedSalesCount: 105,
        completionPercentage: "108.33",
        ranking: 1
      },
      {
        userId: createdUsers[2].id, // Carlos Mendoza - logro anual
        targetId: createdSalesTargets[4].id,
        period: "yearly",
        year: 2024,
        achievedAmount: "138000000.00", // 138 millones - casi alcanzó la meta anual
        achievedSalesCount: 68,
        completionPercentage: "95.83",
        ranking: 2
      },
      {
        userId: createdUsers[3].id, // Laura Silva - logro anual
        targetId: createdSalesTargets[5].id,
        period: "yearly",
        year: 2024,
        achievedAmount: "112000000.00", // 112 millones - no alcanzó la meta anual
        achievedSalesCount: 58,
        completionPercentage: "93.33",
        ranking: 3
      }
    ];

    const createdSalesAchievements = await db.insert(salesAchievements).values(salesAchievementsData).returning();
    console.log(`✅ ${createdSalesAchievements.length} logros de ventas creados`);

    // 13. Comisiones de Ventas
    console.log("💰 Creando comisiones de ventas...");
    const salesCommissionsData = [
      {
        userId: createdUsers[1].id, // María López
        saleId: createdSales[0].id,
        commissionType: "percentage",
        commissionRate: "5.00", // 5%
        commissionAmount: "250000.00", // 5% de 5 millones
        status: "paid",
        paidAt: new Date('2024-12-15'),
        notes: "Comisión por venta Crucero Mediterráneo"
      },
      {
        userId: createdUsers[2].id, // Carlos Mendoza
        saleId: createdSales[1].id,
        commissionType: "percentage",
        commissionRate: "5.00", // 5%
        commissionAmount: "375000.00", // 5% de 7.5 millones
        status: "paid",
        paidAt: new Date('2024-12-20'),
        notes: "Comisión por venta Safari Kenya"
      },
      {
        userId: createdUsers[3].id, // Laura Silva
        saleId: createdSales[2].id,
        commissionType: "percentage",
        commissionRate: "4.50", // 4.5%
        commissionAmount: "135000.00", // 4.5% de 3 millones
        status: "pending",
        notes: "Comisión por venta Tour Machu Picchu"
      }
    ];

    const createdSalesCommissions = await db.insert(salesCommissions).values(salesCommissionsData).returning();
    console.log(`✅ ${createdSalesCommissions.length} comisiones de ventas creadas`);

    console.log("\n🎉 ¡Base de datos poblada exitosamente!");
    console.log("📊 Resumen:");
    console.log(`   - ${createdUsers.length} usuarios`);
    console.log(`   - ${createdProducts.length} productos`);
    console.log(`   - ${createdClients.length} clientes`);
    console.log(`   - ${createdSales.length} ventas`);
    console.log(`   - ${createdPayments.length} pagos`);
    console.log(`   - ${createdPaymentPlans.length} planes de pago`);
    console.log(`   - ${createdItineraries.length} itinerarios`);
    console.log(`   - ${createdDocuments.length} documentos`);
    console.log(`   - ${createdReminders.length} recordatorios`);
    console.log(`   - ${createdActivityLogs.length} logs de actividad`);
    console.log(`   - ${createdSalesTargets.length} metas de ventas`);
    console.log(`   - ${createdSalesAchievements.length} logros de ventas`);
    console.log(`   - ${createdSalesCommissions.length} comisiones de ventas`);

  } catch (error) {
    console.error("❌ Error poblando la base de datos:", error);
    throw error;
  }
  */
}

// Automatic seeding disabled to prevent blocking deployment health checks
// Use the API endpoint /api/admin/seed-database to seed the database manually
/*
// Ejecutar el seeder si este archivo se ejecuta directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase().then(() => {
    console.log("✅ Seeder ejecutado exitosamente");
    process.exit(0);
  }).catch((error) => {
    console.error("❌ Error ejecutando seeder:", error);
    process.exit(1);
  });
}
*/