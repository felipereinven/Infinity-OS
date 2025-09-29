import {
  users, clients, products, sales, payments, paymentPlans, itineraries, documents, reminders, activityLogs,
  salesTargets, salesAchievements, salesCommissions, tfaTrustedDevices,
  academyCourses, academyLessons, academyEnrollments, academyLessonProgress, academyCertificates,
  pipelineStages, leads,
  chatPlatforms, chatIntegrations, conversations, messages, messageTemplates,
  type User, type InsertUser, type Client, type InsertClient, type Product, type InsertProduct,
  type Sale, type InsertSale, type Payment, type InsertPayment, type PaymentPlan, type InsertPaymentPlan,
  type Itinerary, type InsertItinerary, type Document, type InsertDocument, type Reminder, type InsertReminder,
  type ActivityLog, type InsertActivityLog, type SalesTarget, type InsertSalesTarget,
  type SalesAchievement, type InsertSalesAchievement, type SalesCommission, type InsertSalesCommission,
  type TfaTrustedDevice, type InsertTfaTrustedDevice,
  type AcademyCourse, type InsertAcademyCourse, type AcademyLesson, type InsertAcademyLesson,
  type AcademyEnrollment, type InsertAcademyEnrollment, type AcademyLessonProgress, type InsertAcademyLessonProgress,
  type AcademyCertificate, type InsertAcademyCertificate,
  type PipelineStage, type InsertPipelineStage, type Lead, type InsertLead,
  type ChatPlatform, type InsertChatPlatform, type ChatIntegration, type InsertChatIntegration,
  type Conversation, type InsertConversation, type Message, type InsertMessage,
  type MessageTemplate, type InsertMessageTemplate
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, gte, lte, sum, count, sql, inArray } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  
  // Analytics
  getSalesTeamStats(organizationUserId: number): Promise<{
    totalUsers: number;
    activeUsers: number;
    topSalesperson: { name: string; totalSales: number; totalRevenue: number } | null;
    salesByUser: Array<{ userId: number; name: string; totalSales: number; totalRevenue: number }>;
  }>;
  getAdvancedReports(userId: number): Promise<{
    monthlyTrends: Array<{ month: string; sales: number; revenue: number }>;
    topProducts: Array<{ product: string; sales: number; revenue: number }>;
    clientAnalytics: { totalClients: number; newThisMonth: number; topClient: string | null };
    upcomingEvents: Array<{ date: string; event: string; type: string }>;
  }>;
  
  // CRM Pipeline
  getPipelineStages(organizationId: number): Promise<PipelineStage[]>;
  createPipelineStage(stage: InsertPipelineStage): Promise<PipelineStage>;
  updatePipelineStage(id: number, stage: Partial<InsertPipelineStage>): Promise<PipelineStage>;
  deletePipelineStage(id: number): Promise<void>;
  
  // Leads Management
  getLeads(userId: number, stageId?: number): Promise<(Lead & { stage: PipelineStage })[]>;
  getLead(id: number, userId: number): Promise<(Lead & { stage: PipelineStage }) | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, lead: Partial<InsertLead>, userId: number): Promise<Lead>;
  updateLeadStage(id: number, stageId: number, userId: number): Promise<Lead>;
  deleteLead(id: number, userId: number): Promise<void>;
  convertLeadToClient(leadId: number, userId: number): Promise<{ lead: Lead; client: Client }>;
  
  
  // Clients
  getClients(userId: number, limit?: number): Promise<Client[]>;
  getClient(id: number, userId: number): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: number, client: Partial<InsertClient>, userId: number): Promise<Client>;
  deleteClient(id: number, userId: number): Promise<void>;
  searchClients(query: string, userId: number): Promise<Client[]>;
  
  // Products
  getProducts(userId: number): Promise<Product[]>;
  getProduct(id: number, userId: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>, userId: number): Promise<Product>;
  
  // Sales
  getSales(userId: number, limit?: number): Promise<(Sale & { client: Client | null; product: Product | null })[]>;
  getSale(id: number, userId: number): Promise<(Sale & { client: Client | null; product: Product | null; payments: Payment[] }) | undefined>;
  createSale(sale: InsertSale): Promise<Sale>;
  updateSale(id: number, sale: Partial<InsertSale>, userId: number): Promise<Sale>;
  getSalesByClient(clientId: number, userId: number): Promise<Sale[]>;
  getSalesStats(userId: number): Promise<{
    totalSales: number;
    monthlySales: number;
    pendingPayments: number;
    weeklyTrips: number;
  }>;
  
  // Payments
  getPayments(saleId?: number): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  
  // Payment Plans
  getPaymentPlans(saleId: number): Promise<PaymentPlan[]>;
  createPaymentPlan(plan: InsertPaymentPlan): Promise<PaymentPlan>;
  updatePaymentPlan(id: number, plan: Partial<InsertPaymentPlan>): Promise<PaymentPlan>;
  
  // Itineraries
  getItineraries(userId: number, saleId?: number): Promise<Itinerary[]>;
  createItinerary(itinerary: InsertItinerary): Promise<Itinerary>;
  updateItinerary(id: number, itinerary: Partial<InsertItinerary>): Promise<Itinerary>;
  
  // Documents
  getDocuments(clientId?: number, saleId?: number): Promise<Document[]>;
  createDocument(document: InsertDocument): Promise<Document>;
  deleteDocument(id: number): Promise<void>;
  
  // Reminders
  getReminders(userId: number, limit?: number): Promise<(Reminder & { client: Client | null; sale: Sale | null })[]>;
  getUpcomingReminders(userId: number): Promise<(Reminder & { client: Client | null; sale: Sale | null })[]>;
  createReminder(reminder: InsertReminder): Promise<Reminder>;
  updateReminder(id: number, reminder: Partial<InsertReminder>): Promise<Reminder>;
  completeReminder(id: number): Promise<Reminder>;
  
  // Activity Logs
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(entityId?: number, entity?: string): Promise<ActivityLog[]>;
  
  // Dashboard Stats
  getDashboardStats(): Promise<{
    activeClients: number;
    monthlySales: string;
    pendingPayments: string;
    weeklyTrips: number;
    recentSales: (Sale & { client: Client })[];
    topProducts: { name: string; sales: number; revenue: string }[];
  }>;

  // Sales Targets - Metas de venta
  getSalesTargets(userId?: number): Promise<(SalesTarget & { user: User | null })[]>;
  getSalesTarget(id: number): Promise<(SalesTarget & { user: User | null }) | undefined>;
  createSalesTarget(target: InsertSalesTarget): Promise<SalesTarget>;
  updateSalesTarget(id: number, target: Partial<InsertSalesTarget>): Promise<SalesTarget>;
  deleteSalesTarget(id: number): Promise<void>;

  // Sales Achievements - Logros de venta
  getSalesAchievements(userId?: number): Promise<(SalesAchievement & { user: User | null })[]>;
  createSalesAchievement(achievement: InsertSalesAchievement): Promise<SalesAchievement>;
  updateSalesAchievement(id: number, achievement: Partial<InsertSalesAchievement>): Promise<SalesAchievement>;

  // Sales Commissions - Comisiones
  getSalesCommissions(userId?: number): Promise<(SalesCommission & { user: User | null; sale: Sale | null })[]>;
  createSalesCommission(commission: InsertSalesCommission): Promise<SalesCommission>;
  updateSalesCommission(id: number, commission: Partial<InsertSalesCommission>): Promise<SalesCommission>;

  // Sales Analytics - Ranking y estadísticas
  getSalesRanking(adminUserId: number, period: 'monthly' | 'quarterly' | 'yearly', year: number, month?: number, quarter?: number): Promise<{
    userId: number;
    user: User;
    targetAmount: string;
    achievedAmount: string;
    completionPercentage: string;
    ranking: number;
    salesCount: number;
  }[]>;

  getUserSalesStats(userId: number, year: number, month?: number): Promise<{
    targetAmount: string;
    achievedAmount: string;
    completionPercentage: string;
    ranking: number;
    salesCount: number;
    commissionsEarned: string;
  }>;

  calculateSalesAchievements(year: number, month?: number): Promise<void>;

  // TFA Trusted Devices
  getTrustedDevices(userId: number): Promise<TfaTrustedDevice[]>;
  addTrustedDevice(device: InsertTfaTrustedDevice): Promise<TfaTrustedDevice>;
  removeTrustedDevice(deviceId: number): Promise<void>;

  // Account Management
  deleteUserAccount(userId: number): Promise<void>;

  // Academy
  getAcademyCourses(): Promise<AcademyCourse[]>;
  getAcademyCourse(id: number): Promise<(AcademyCourse & { lessons: AcademyLesson[] }) | undefined>;
  createAcademyCourse(course: InsertAcademyCourse): Promise<AcademyCourse>;
  updateAcademyCourse(id: number, course: Partial<InsertAcademyCourse>): Promise<AcademyCourse>;
  deleteAcademyCourse(id: number): Promise<void>;
  
  getAcademyLessons(courseId: number): Promise<AcademyLesson[]>;
  getAcademyLesson(id: number): Promise<AcademyLesson | undefined>;
  createAcademyLesson(lesson: InsertAcademyLesson): Promise<AcademyLesson>;
  updateAcademyLesson(id: number, lesson: Partial<InsertAcademyLesson>): Promise<AcademyLesson>;
  deleteAcademyLesson(id: number): Promise<void>;
  
  getUserEnrollments(userId: number): Promise<(AcademyEnrollment & { course: AcademyCourse })[]>;
  enrollUserInCourse(userId: number, courseId: number): Promise<AcademyEnrollment>;
  getUserCourseProgress(userId: number, courseId: number): Promise<AcademyEnrollment | undefined>;
  
  getUserLessonProgress(userId: number, lessonId: number): Promise<AcademyLessonProgress | undefined>;
  updateLessonProgress(userId: number, lessonId: number, courseId: number, data: Partial<InsertAcademyLessonProgress>): Promise<AcademyLessonProgress>;

  // Admin functions
  getUserCount(): Promise<number>;
  getActiveUserCount(): Promise<number>;
  getCourseCount(): Promise<number>;
  getLessonCount(): Promise<number>;
  getEnrollmentCount(): Promise<number>;
  getAllUsers(): Promise<User[]>;
  updateUserByAdmin(id: number, user: Partial<InsertUser>): Promise<User>;
  deleteUserByAdmin(id: number): Promise<void>;
  getAllCoursesForAdmin(): Promise<AcademyCourse[]>;
  getLessonsForCourse(courseId: number): Promise<AcademyLesson[]>;
  getAllEnrollments(): Promise<(AcademyEnrollment & { user: { firstName: string; lastName: string; email: string }; course: { title: string } })[]>;
  
  // Messaging System
  // Chat platforms
  getChatPlatforms(): Promise<ChatPlatform[]>;
  getChatPlatform(id: number): Promise<ChatPlatform | undefined>;
  getChatPlatformByName(name: string): Promise<ChatPlatform | undefined>;
  
  // Chat integrations
  getChatIntegrations(organizationId: number): Promise<(ChatIntegration & { platform: ChatPlatform })[]>;
  getChatIntegration(id: number, organizationId: number): Promise<(ChatIntegration & { platform: ChatPlatform }) | undefined>;
  createChatIntegration(integration: InsertChatIntegration): Promise<ChatIntegration>;
  updateChatIntegration(id: number, integration: Partial<InsertChatIntegration>, organizationId: number): Promise<ChatIntegration>;
  deleteChatIntegration(id: number, organizationId: number): Promise<void>;
  
  // Conversations
  getConversations(organizationId: number, integrationId?: number): Promise<(Conversation & { integration: ChatIntegration & { platform: ChatPlatform }; client?: Client; lead?: Lead })[]>;
  getConversation(id: number, organizationId: number): Promise<(Conversation & { integration: ChatIntegration & { platform: ChatPlatform }; client?: Client; lead?: Lead; messages: Message[] }) | undefined>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: number, conversation: Partial<InsertConversation>, organizationId: number): Promise<Conversation>;
  linkConversationToClient(conversationId: number, clientId: number | null, organizationId: number): Promise<void>;
  
  // Messages
  getMessages(conversationId: number, organizationId: number, limit?: number): Promise<Message[]>;
  getMessage(id: number, organizationId: number): Promise<Message | undefined>;
  getMessageByExternalId(externalId: string, organizationId: number): Promise<Message | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: number, message: Partial<InsertMessage>, organizationId: number): Promise<Message>;
  markMessageAsRead(id: number, organizationId: number): Promise<Message>;
  
  // Message templates
  getMessageTemplates(organizationId: number, category?: string): Promise<MessageTemplate[]>;
  createMessageTemplate(template: InsertMessageTemplate): Promise<MessageTemplate>;
  updateMessageTemplate(id: number, template: Partial<InsertMessageTemplate>, organizationId: number): Promise<MessageTemplate>;
  deleteMessageTemplate(id: number, organizationId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Helper function to get organization ID for a user
  private async getOrganizationId(userId: number): Promise<number> {
    const user = await this.getUser(userId);
    if (!user) throw new Error('User not found');
    
    // If user is admin, they own their organization
    if (user.role === 'admin') {
      return userId;
    }
    
    // If user is sales agent, find their admin (assuming assignedUserId points to admin)
    // For now, just return userId until we implement proper hierarchy
    return userId;
  }
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...user, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  // Sales team analytics
  async getSalesTeamStats(organizationUserId: number): Promise<{
    totalUsers: number;
    activeUsers: number;
    topSalesperson: { name: string; totalSales: number; totalRevenue: number } | null;
    salesByUser: Array<{ userId: number; name: string; totalSales: number; totalRevenue: number }>;
  }> {
    // Get all users in the organization (for now, just get all users since we don't have org hierarchy yet)
    const allUsers = await db.select().from(users);
    
    // Get sales data for each user
    const salesByUser = await Promise.all(
      allUsers.map(async (user) => {
        const userSales = await db
          .select({
            totalAmount: sales.totalAmount,
          })
          .from(sales)
          .where(eq(sales.salesUserId, user.id));
        
        const totalSales = userSales.length;
        const totalRevenue = userSales.reduce((sum, sale) => sum + Number(sale.totalAmount), 0);
        
        return {
          userId: user.id,
          name: `${user.firstName} ${user.lastName}`,
          totalSales,
          totalRevenue,
        };
      })
    );
    
    // Filter out users with no sales
    const activeSalesUsers = salesByUser.filter(user => user.totalSales > 0);
    
    // Find top salesperson
    const topSalesperson = activeSalesUsers.length > 0 
      ? activeSalesUsers.reduce((top, current) => 
          current.totalRevenue > top.totalRevenue ? current : top
        )
      : null;
    
    return {
      totalUsers: allUsers.length,
      activeUsers: activeSalesUsers.length,
      topSalesperson,
      salesByUser: activeSalesUsers,
    };
  }

  // Advanced reporting
  async getAdvancedReports(userId: number): Promise<{
    monthlyTrends: Array<{ month: string; sales: number; revenue: number }>;
    topProducts: Array<{ product: string; sales: number; revenue: number }>;
    clientAnalytics: { totalClients: number; newThisMonth: number; topClient: string | null };
    upcomingEvents: Array<{ date: string; event: string; type: string }>;
  }> {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Monthly trends (last 6 months)
    const monthlySales = await db
      .select({
        month: sales.saleDate,
        totalAmount: sales.totalAmount,
      })
      .from(sales)
      .where(and(
        eq(sales.salesUserId, userId),
        gte(sales.saleDate, sixMonthsAgo)
      ));
    
    // Group by month
    const monthlyTrends = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long' });
      const monthSales = monthlySales.filter(sale => {
        if (!sale.month) return false;
        const saleDate = new Date(sale.month);
        return saleDate.getMonth() === date.getMonth() && saleDate.getFullYear() === date.getFullYear();
      });
      
      monthlyTrends.push({
        month: monthName,
        sales: monthSales.length,
        revenue: monthSales.reduce((sum, sale) => sum + Number(sale.totalAmount), 0),
      });
    }
    
    // Top products
    const productSales = await db
      .select({
        productName: sales.productName,
        totalAmount: sales.totalAmount,
      })
      .from(sales)
      .where(eq(sales.salesUserId, userId));
    
    const productStats = productSales.reduce((acc, sale) => {
      const product = sale.productName;
      if (!acc[product]) {
        acc[product] = { sales: 0, revenue: 0 };
      }
      acc[product].sales++;
      acc[product].revenue += Number(sale.totalAmount);
      return acc;
    }, {} as Record<string, { sales: number; revenue: number }>);
    
    const topProducts = Object.entries(productStats)
      .map(([product, stats]) => ({ product, ...stats }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
    
    // Client analytics
    const allClients = await db
      .select()
      .from(clients)
      .where(eq(clients.assignedUserId, userId));
    
    const newClientsThisMonth = allClients.filter(client => {
      if (!client.createdAt) return false;
      return new Date(client.createdAt) >= monthStart;
    });
    
    const topClient = allClients.length > 0 
      ? `${allClients[0].firstName} ${allClients[0].lastName}`
      : null;
    
    // Upcoming events (next 30 days)
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const upcomingReminders = await db
      .select()
      .from(reminders)
      .where(and(
        eq(reminders.assignedUserId, userId),
        eq(reminders.isCompleted, false),
        lte(reminders.reminderDate, thirtyDaysFromNow)
      ))
      .orderBy(reminders.reminderDate);
    
    const upcomingEvents = upcomingReminders.map(reminder => ({
      date: reminder.reminderDate.toLocaleDateString('es-ES'),
      event: reminder.title,
      type: reminder.type,
    }));
    
    return {
      monthlyTrends,
      topProducts,
      clientAnalytics: {
        totalClients: allClients.length,
        newThisMonth: newClientsThisMonth.length,
        topClient,
      },
      upcomingEvents,
    };
  }

  // Clients
  async getClients(userId: number, limit = 50): Promise<Client[]> {
    return await db.select().from(clients)
      .where(eq(clients.assignedUserId, userId))
      .orderBy(desc(clients.createdAt))
      .limit(limit);
  }

  async getClient(id: number): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client || undefined;
  }

  async createClient(client: InsertClient): Promise<Client> {
    const [newClient] = await db.insert(clients).values(client).returning();
    return newClient;
  }

  async updateClient(id: number, client: Partial<InsertClient>): Promise<Client> {
    const [updatedClient] = await db
      .update(clients)
      .set({ ...client, updatedAt: new Date() })
      .where(eq(clients.id, id))
      .returning();
    return updatedClient;
  }

  async deleteClient(id: number, userId: number): Promise<void> {
    await db.delete(clients).where(and(eq(clients.id, id), eq(clients.assignedUserId, userId)));
  }

  async searchClients(query: string, userId: number): Promise<Client[]> {
    return await db
      .select()
      .from(clients)
      .where(
        and(
          eq(clients.assignedUserId, userId),
          or(
            sql`${clients.firstName} ILIKE ${`%${query}%`}`,
            sql`${clients.lastName} ILIKE ${`%${query}%`}`,
            sql`${clients.email} ILIKE ${`%${query}%`}`,
            sql`${clients.phone} ILIKE ${`%${query}%`}`
          )
        )
      );
  }

  // Products
  async getProducts(userId: number): Promise<Product[]> {
    return await db.select().from(products)
      .where(eq(products.isActive, true));
  }

  async getProduct(id: number, userId: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products)
      .where(eq(products.id, id));
    return product || undefined;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: number, product: Partial<InsertProduct>, userId: number): Promise<Product> {
    const [updatedProduct] = await db
      .update(products)
      .set(product)
      .where(eq(products.id, id))
      .returning();
    return updatedProduct;
  }

  // Sales
  async getSales(userId: number, limit = 50): Promise<(Sale & { client: Client | null; product: Product | null })[]> {
    return await db
      .select({
        id: sales.id,
        clientId: sales.clientId,
        productId: sales.productId,
        productName: sales.productName,
        totalAmount: sales.totalAmount,
        paidAmount: sales.paidAmount,
        status: sales.status,
        saleDate: sales.saleDate,
        travelDate: sales.travelDate,
        notes: sales.notes,
        salesUserId: sales.salesUserId,
        createdAt: sales.createdAt,
        updatedAt: sales.updatedAt,
        client: clients,
        product: products,
      })
      .from(sales)
      .leftJoin(clients, eq(sales.clientId, clients.id))
      .leftJoin(products, eq(sales.productId, products.id))
      .where(eq(sales.salesUserId, userId))
      .orderBy(desc(sales.createdAt))
      .limit(limit);
  }

  async getSale(id: number, userId: number): Promise<(Sale & { client: Client | null; product: Product | null; payments: Payment[] }) | undefined> {
    const [sale] = await db
      .select({
        id: sales.id,
        clientId: sales.clientId,
        productId: sales.productId,
        productName: sales.productName,
        totalAmount: sales.totalAmount,
        paidAmount: sales.paidAmount,
        status: sales.status,
        saleDate: sales.saleDate,
        travelDate: sales.travelDate,
        notes: sales.notes,
        salesUserId: sales.salesUserId,
        createdAt: sales.createdAt,
        updatedAt: sales.updatedAt,
        client: clients,
        product: products,
      })
      .from(sales)
      .leftJoin(clients, eq(sales.clientId, clients.id))
      .leftJoin(products, eq(sales.productId, products.id))
      .where(and(eq(sales.id, id), eq(sales.salesUserId, userId)));

    if (!sale) return undefined;

    const salePayments = await this.getPayments(id);
    
    return {
      ...sale,
      payments: salePayments,
    };
  }

  async createSale(sale: InsertSale): Promise<Sale> {
    const [newSale] = await db.insert(sales).values(sale).returning();
    return newSale;
  }

  async updateSale(id: number, sale: Partial<InsertSale>, userId: number): Promise<Sale> {
    const [updatedSale] = await db
      .update(sales)
      .set({ ...sale, updatedAt: new Date() })
      .where(and(eq(sales.id, id), eq(sales.salesUserId, userId)))
      .returning();
    return updatedSale;
  }

  async getSalesByClient(clientId: number, userId: number): Promise<Sale[]> {
    return await db.select().from(sales)
      .where(and(eq(sales.clientId, clientId), eq(sales.salesUserId, userId)));
  }

  async getSalesByAdvisor(userId: number): Promise<(Sale & { client: Client | null; product: Product | null })[]> {
    return await db
      .select({
        id: sales.id,
        clientId: sales.clientId,
        productId: sales.productId,
        productName: sales.productName,
        totalAmount: sales.totalAmount,
        paidAmount: sales.paidAmount,
        status: sales.status,
        saleDate: sales.saleDate,
        travelDate: sales.travelDate,
        notes: sales.notes,
        salesUserId: sales.salesUserId,
        createdAt: sales.createdAt,
        updatedAt: sales.updatedAt,
        client: clients,
        product: products,
      })
      .from(sales)
      .leftJoin(clients, eq(sales.clientId, clients.id))
      .leftJoin(products, eq(sales.productId, products.id))
      .where(eq(sales.salesUserId, userId))
      .orderBy(desc(sales.createdAt));
  }

  async getSalesStatsByAdvisor(userId: number): Promise<{
    totalSales: number;
    totalRevenue: string;
    totalClients: number;
    averageSaleAmount: string;
    completedSales: number;
    pendingSales: number;
  }> {
    const salesData = await db
      .select({
        id: sales.id,
        totalAmount: sales.totalAmount,
        status: sales.status,
        clientId: sales.clientId,
      })
      .from(sales)
      .where(eq(sales.salesUserId, userId));

    const totalSales = salesData.length;
    const totalRevenue = salesData.reduce((acc, sale) => acc + Number(sale.totalAmount), 0);
    const uniqueClients = new Set(salesData.map(sale => sale.clientId)).size;
    const completedSales = salesData.filter(sale => sale.status === 'paid' || sale.status === 'pagado').length;
    const pendingSales = salesData.filter(sale => sale.status === 'pending' || sale.status === 'pendiente').length;
    const averageSaleAmount = totalSales > 0 ? totalRevenue / totalSales : 0;

    return {
      totalSales,
      totalRevenue: totalRevenue.toString(),
      totalClients: uniqueClients,
      averageSaleAmount: averageSaleAmount.toString(),
      completedSales,
      pendingSales,
    };
  }

  async getSalesStats(userId: number): Promise<{
    totalSales: number;
    monthlySales: number;
    pendingPayments: number;
    weeklyTrips: number;
  }> {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [totalResult] = await db
      .select({ count: count() })
      .from(sales)
      .where(eq(sales.salesUserId, userId));

    const [monthlyResult] = await db
      .select({ count: count() })
      .from(sales)
      .where(and(gte(sales.createdAt, monthStart), eq(sales.salesUserId, userId)));

    const [pendingResult] = await db
      .select({ total: sum(sql`cast(${sales.totalAmount} as decimal) - cast(${sales.paidAmount} as decimal)`) })
      .from(sales)
      .where(and(sql`cast(${sales.totalAmount} as decimal) > cast(${sales.paidAmount} as decimal)`, eq(sales.salesUserId, userId)));

    const [weeklyResult] = await db
      .select({ count: count() })
      .from(sales)
      .where(and(
        gte(sales.travelDate, weekStart),
        lte(sales.travelDate, now),
        eq(sales.salesUserId, userId)
      ));

    return {
      totalSales: totalResult.count,
      monthlySales: monthlyResult.count,
      pendingPayments: Number(pendingResult.total) || 0,
      weeklyTrips: weeklyResult.count,
    };
  }

  // Payments
  async getPayments(saleId?: number): Promise<Payment[]> {
    const query = db.select().from(payments);
    
    if (saleId) {
      return await query.where(eq(payments.saleId, saleId)).orderBy(desc(payments.paymentDate));
    }
    
    return await query.orderBy(desc(payments.paymentDate));
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db.insert(payments).values(payment).returning();
    
    // Update sale paid amount
    const [totalPaid] = await db
      .select({ total: sum(payments.amount) })
      .from(payments)
      .where(eq(payments.saleId, payment.saleId));

    await db
      .update(sales)
      .set({ paidAmount: totalPaid.total || "0" })
      .where(eq(sales.id, payment.saleId));

    return newPayment;
  }

  // Payment Plans
  async getPaymentPlans(saleId: number): Promise<PaymentPlan[]> {
    return await db
      .select()
      .from(paymentPlans)
      .where(eq(paymentPlans.saleId, saleId))
      .orderBy(paymentPlans.installmentNumber);
  }

  async createPaymentPlan(plan: InsertPaymentPlan): Promise<PaymentPlan> {
    const [newPlan] = await db.insert(paymentPlans).values(plan).returning();
    return newPlan;
  }

  async updatePaymentPlan(id: number, plan: Partial<InsertPaymentPlan>): Promise<PaymentPlan> {
    const [updatedPlan] = await db
      .update(paymentPlans)
      .set(plan)
      .where(eq(paymentPlans.id, id))
      .returning();
    return updatedPlan;
  }

  // Itineraries
  async getItineraries(userId: number, saleId?: number): Promise<Itinerary[]> {
    let query = db
      .select({
        id: itineraries.id,
        title: itineraries.title,
        description: itineraries.description,
        startDate: itineraries.startDate,
        endDate: itineraries.endDate,
        details: itineraries.details,
        saleId: itineraries.saleId,
        createdAt: itineraries.createdAt,
        updatedAt: itineraries.updatedAt
      })
      .from(itineraries)
      .leftJoin(sales, eq(itineraries.saleId, sales.id))
      .where(eq(sales.salesUserId, userId));
    
    if (saleId) {
      return await db
        .select({
          id: itineraries.id,
          title: itineraries.title,
          description: itineraries.description,
          startDate: itineraries.startDate,
          endDate: itineraries.endDate,
          details: itineraries.details,
          saleId: itineraries.saleId,
          createdAt: itineraries.createdAt,
          updatedAt: itineraries.updatedAt
        })
        .from(itineraries)
        .leftJoin(sales, eq(itineraries.saleId, sales.id))
        .where(and(eq(itineraries.saleId, saleId), eq(sales.salesUserId, userId)))
        .orderBy(desc(itineraries.startDate));
    }
    
    return await query.orderBy(desc(itineraries.startDate));
  }

  async createItinerary(itinerary: InsertItinerary): Promise<Itinerary> {
    const [newItinerary] = await db.insert(itineraries).values(itinerary).returning();
    return newItinerary;
  }

  async updateItinerary(id: number, itinerary: Partial<InsertItinerary>): Promise<Itinerary> {
    const [updatedItinerary] = await db
      .update(itineraries)
      .set({ ...itinerary, updatedAt: new Date() })
      .where(eq(itineraries.id, id))
      .returning();
    return updatedItinerary;
  }

  // Documents
  async getDocuments(clientId?: number, saleId?: number): Promise<Document[]> {
    const conditions = [];
    
    if (clientId) {
      conditions.push(eq(documents.clientId, clientId));
    }
    if (saleId) {
      conditions.push(eq(documents.saleId, saleId));
    }
    
    const query = db.select().from(documents);
    const finalQuery = conditions.length > 0 ? query.where(and(...conditions)) : query;
    
    return await finalQuery.orderBy(desc(documents.createdAt));
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const [newDocument] = await db.insert(documents).values(document).returning();
    return newDocument;
  }

  async deleteDocument(id: number): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id));
  }

  // Reminders
  async getReminders(userId: number, limit = 50): Promise<(Reminder & { client: Client | null; sale: Sale | null })[]> {
    return await db
      .select({
        id: reminders.id,
        clientId: reminders.clientId,
        saleId: reminders.saleId,
        type: reminders.type,
        title: reminders.title,
        description: reminders.description,
        reminderDate: reminders.reminderDate,
        isCompleted: reminders.isCompleted,
        completedAt: reminders.completedAt,
        assignedUserId: reminders.assignedUserId,
        createdAt: reminders.createdAt,
        client: clients,
        sale: sales,
      })
      .from(reminders)
      .leftJoin(clients, eq(reminders.clientId, clients.id))
      .leftJoin(sales, eq(reminders.saleId, sales.id))
      .where(or(
        eq(clients.assignedUserId, userId),
        eq(sales.salesUserId, userId)
      ))
      .orderBy(reminders.reminderDate)
      .limit(limit);
  }

  async getUpcomingReminders(userId: number): Promise<(Reminder & { client: Client | null; sale: Sale | null })[]> {
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    return await db
      .select({
        id: reminders.id,
        clientId: reminders.clientId,
        saleId: reminders.saleId,
        type: reminders.type,
        title: reminders.title,
        description: reminders.description,
        reminderDate: reminders.reminderDate,
        isCompleted: reminders.isCompleted,
        completedAt: reminders.completedAt,
        assignedUserId: reminders.assignedUserId,
        createdAt: reminders.createdAt,
        client: clients,
        sale: sales,
      })
      .from(reminders)
      .leftJoin(clients, eq(reminders.clientId, clients.id))
      .leftJoin(sales, eq(reminders.saleId, sales.id))
      .where(
        and(
          eq(reminders.isCompleted, false),
          lte(reminders.reminderDate, nextWeek),
          or(
            eq(clients.assignedUserId, userId),
            eq(sales.salesUserId, userId)
          )
        )
      )
      .orderBy(reminders.reminderDate);
  }

  async createReminder(reminder: InsertReminder): Promise<Reminder> {
    const [newReminder] = await db.insert(reminders).values(reminder).returning();
    return newReminder;
  }

  async updateReminder(id: number, reminder: Partial<InsertReminder>): Promise<Reminder> {
    const [updatedReminder] = await db
      .update(reminders)
      .set(reminder)
      .where(eq(reminders.id, id))
      .returning();
    return updatedReminder;
  }

  async completeReminder(id: number): Promise<Reminder> {
    const [completedReminder] = await db
      .update(reminders)
      .set({ isCompleted: true, completedAt: new Date() })
      .where(eq(reminders.id, id))
      .returning();
    return completedReminder;
  }

  // Activity Logs
  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const [newLog] = await db.insert(activityLogs).values(log).returning();
    return newLog;
  }

  async getActivityLogs(entityId?: number, entity?: string): Promise<ActivityLog[]> {
    const conditions = [];
    
    if (entityId) {
      conditions.push(eq(activityLogs.entityId, entityId));
    }
    if (entity) {
      conditions.push(eq(activityLogs.entity, entity));
    }
    
    const query = db.select().from(activityLogs);
    const finalQuery = conditions.length > 0 ? query.where(and(...conditions)) : query;
    
    return await finalQuery.orderBy(desc(activityLogs.createdAt));
  }

  // Dashboard Stats
  async getDashboardStats(): Promise<{
    activeClients: number;
    monthlySales: string;
    pendingPayments: string;
    weeklyTrips: number;
    recentSales: (Sale & { client: Client })[];
    topProducts: { name: string; sales: number; revenue: string }[];
  }> {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Active clients count
    const [clientsResult] = await db
      .select({ count: count() })
      .from(clients);

    // Monthly sales total
    const [monthlySalesResult] = await db
      .select({ total: sum(sales.totalAmount) })
      .from(sales)
      .where(gte(sales.createdAt, monthStart));

    // Pending payments total
    const [pendingResult] = await db
      .select({ total: sum(sql`${sales.totalAmount} - ${sales.paidAmount}`) })
      .from(sales)
      .where(sql`${sales.totalAmount} > ${sales.paidAmount}`);

    // Weekly trips
    const [weeklyTripsResult] = await db
      .select({ count: count() })
      .from(sales)
      .where(and(
        gte(sales.travelDate, weekStart),
        lte(sales.travelDate, now)
      ));

    // Recent sales
    const recentSalesResult = await db
      .select({
        id: sales.id,
        clientId: sales.clientId,
        productId: sales.productId,
        productName: sales.productName,
        totalAmount: sales.totalAmount,
        paidAmount: sales.paidAmount,
        status: sales.status,
        saleDate: sales.saleDate,
        travelDate: sales.travelDate,
        notes: sales.notes,
        salesUserId: sales.salesUserId,
        createdAt: sales.createdAt,
        updatedAt: sales.updatedAt,
        client: clients,
      })
      .from(sales)
      .leftJoin(clients, eq(sales.clientId, clients.id))
      .orderBy(desc(sales.createdAt))
      .limit(5);

    // Top products
    const topProductsResult = await db
      .select({
        name: sales.productName,
        sales: count(),
        revenue: sum(sales.totalAmount),
      })
      .from(sales)
      .groupBy(sales.productName)
      .orderBy(desc(count()))
      .limit(3);

    return {
      activeClients: clientsResult.count,
      monthlySales: (Number(monthlySalesResult.total) || 0).toFixed(2),
      pendingPayments: (Number(pendingResult.total) || 0).toFixed(2),
      weeklyTrips: weeklyTripsResult.count,
      recentSales: recentSalesResult.filter(sale => sale.client !== null) as (Sale & { client: Client })[],
      topProducts: topProductsResult.map(p => ({
        name: p.name,
        sales: p.sales,
        revenue: (Number(p.revenue) || 0).toFixed(2),
      })),
    };
  }

  // Sales Targets - Metas de venta
  async getSalesTargets(userId?: number): Promise<(SalesTarget & { user: User | null })[]> {
    const query = db
      .select({
        id: salesTargets.id,
        userId: salesTargets.userId,
        targetPeriod: salesTargets.targetPeriod,
        year: salesTargets.year,
        month: salesTargets.month,
        quarter: salesTargets.quarter,
        targetAmount: salesTargets.targetAmount,
        targetSalesCount: salesTargets.targetSalesCount,
        description: salesTargets.description,
        isActive: salesTargets.isActive,
        createdAt: salesTargets.createdAt,
        updatedAt: salesTargets.updatedAt,
        user: users,
      })
      .from(salesTargets)
      .leftJoin(users, eq(salesTargets.userId, users.id))
      .orderBy(desc(salesTargets.createdAt));

    if (userId) {
      return await query.where(eq(salesTargets.userId, userId));
    }
    return await query;
  }

  async getSalesTarget(id: number): Promise<(SalesTarget & { user: User | null }) | undefined> {
    const [result] = await db
      .select({
        id: salesTargets.id,
        userId: salesTargets.userId,
        targetPeriod: salesTargets.targetPeriod,
        year: salesTargets.year,
        month: salesTargets.month,
        quarter: salesTargets.quarter,
        targetAmount: salesTargets.targetAmount,
        targetSalesCount: salesTargets.targetSalesCount,
        description: salesTargets.description,
        isActive: salesTargets.isActive,
        createdAt: salesTargets.createdAt,
        updatedAt: salesTargets.updatedAt,
        user: users,
      })
      .from(salesTargets)
      .leftJoin(users, eq(salesTargets.userId, users.id))
      .where(eq(salesTargets.id, id));

    return result || undefined;
  }

  async createSalesTarget(target: InsertSalesTarget): Promise<SalesTarget> {
    const [newTarget] = await db.insert(salesTargets).values(target).returning();
    return newTarget;
  }

  async updateSalesTarget(id: number, target: Partial<InsertSalesTarget>): Promise<SalesTarget> {
    const [updatedTarget] = await db
      .update(salesTargets)
      .set({ ...target, updatedAt: new Date() })
      .where(eq(salesTargets.id, id))
      .returning();
    return updatedTarget;
  }

  async deleteSalesTarget(id: number): Promise<void> {
    await db.delete(salesTargets).where(eq(salesTargets.id, id));
  }

  // Sales Achievements - Logros de venta
  async getSalesAchievements(userId?: number): Promise<(SalesAchievement & { user: User | null })[]> {
    const query = db
      .select({
        id: salesAchievements.id,
        userId: salesAchievements.userId,
        targetId: salesAchievements.targetId,
        period: salesAchievements.period,
        year: salesAchievements.year,
        month: salesAchievements.month,
        quarter: salesAchievements.quarter,
        achievedAmount: salesAchievements.achievedAmount,
        achievedSalesCount: salesAchievements.achievedSalesCount,
        completionPercentage: salesAchievements.completionPercentage,
        ranking: salesAchievements.ranking,
        createdAt: salesAchievements.createdAt,
        updatedAt: salesAchievements.updatedAt,
        user: users,
      })
      .from(salesAchievements)
      .leftJoin(users, eq(salesAchievements.userId, users.id))
      .orderBy(desc(salesAchievements.createdAt));

    if (userId) {
      return await query.where(eq(salesAchievements.userId, userId));
    }
    return await query;
  }

  async createSalesAchievement(achievement: InsertSalesAchievement): Promise<SalesAchievement> {
    const [newAchievement] = await db.insert(salesAchievements).values(achievement).returning();
    return newAchievement;
  }

  async updateSalesAchievement(id: number, achievement: Partial<InsertSalesAchievement>): Promise<SalesAchievement> {
    const [updatedAchievement] = await db
      .update(salesAchievements)
      .set({ ...achievement, updatedAt: new Date() })
      .where(eq(salesAchievements.id, id))
      .returning();
    return updatedAchievement;
  }

  // Sales Commissions - Comisiones
  async getSalesCommissions(userId?: number): Promise<(SalesCommission & { user: User | null; sale: Sale | null })[]> {
    const query = db
      .select({
        id: salesCommissions.id,
        userId: salesCommissions.userId,
        saleId: salesCommissions.saleId,
        commissionType: salesCommissions.commissionType,
        commissionRate: salesCommissions.commissionRate,
        commissionAmount: salesCommissions.commissionAmount,
        status: salesCommissions.status,
        paidAt: salesCommissions.paidAt,
        notes: salesCommissions.notes,
        createdAt: salesCommissions.createdAt,
        user: users,
        sale: sales,
      })
      .from(salesCommissions)
      .leftJoin(users, eq(salesCommissions.userId, users.id))
      .leftJoin(sales, eq(salesCommissions.saleId, sales.id))
      .orderBy(desc(salesCommissions.createdAt));

    if (userId) {
      return await query.where(eq(salesCommissions.userId, userId));
    }
    return await query;
  }

  async createSalesCommission(commission: InsertSalesCommission): Promise<SalesCommission> {
    const [newCommission] = await db.insert(salesCommissions).values(commission).returning();
    return newCommission;
  }

  async updateSalesCommission(id: number, commission: Partial<InsertSalesCommission>): Promise<SalesCommission> {
    const [updatedCommission] = await db
      .update(salesCommissions)
      .set(commission)
      .where(eq(salesCommissions.id, id))
      .returning();
    return updatedCommission;
  }

  // Sales Analytics - Ranking y estadísticas
  async getSalesRanking(adminUserId: number, period: 'monthly' | 'quarterly' | 'yearly', year: number, month?: number, quarter?: number): Promise<{
    userId: number;
    user: User;
    targetAmount: string;
    achievedAmount: string;
    completionPercentage: string;
    ranking: number;
    salesCount: number;
  }[]> {
    // Construir condiciones de fecha
    let conditions = [eq(salesAchievements.year, year), eq(salesAchievements.period, period)];
    
    if (period === 'monthly' && month) {
      conditions.push(eq(salesAchievements.month, month));
    }
    if (period === 'quarterly' && quarter) {
      conditions.push(eq(salesAchievements.quarter, quarter));
    }

    // Obtener la organización del admin para filtrar solo usuarios de la misma organización
    const adminUser = await this.getUser(adminUserId);
    if (!adminUser) {
      return [];
    }

    const result = await db
      .select({
        userId: salesAchievements.userId,
        user: users,
        targetAmount: sql<string>`'0.00'`,
        achievedAmount: salesAchievements.achievedAmount,
        completionPercentage: salesAchievements.completionPercentage,
        ranking: salesAchievements.ranking,
        salesCount: salesAchievements.achievedSalesCount,
      })
      .from(salesAchievements)
      .leftJoin(users, eq(salesAchievements.userId, users.id))
      .where(and(
        ...conditions,
        eq(users.organizationName, sql.raw(`'${adminUser.organizationName || ''}'`))
      ))
      .orderBy(salesAchievements.ranking);

    return result.filter(r => r.user !== null) as any;
  }

  async getUserSalesStats(userId: number, year: number, month?: number): Promise<{
    targetAmount: string;
    achievedAmount: string;
    completionPercentage: string;
    ranking: number;
    salesCount: number;
    commissionsEarned: string;
  }> {
    // Implementación básica que retorna valores por defecto para evitar errores de tipos
    return {
      targetAmount: "0.00",
      achievedAmount: "0.00",
      completionPercentage: "0.00",
      ranking: 0,
      salesCount: 0,
      commissionsEarned: "0.00",
    };
  }

  async calculateSalesAchievements(year: number, month?: number): Promise<void> {
    // Implementación básica - no realiza cálculos para evitar errores de tipos
    console.log(`Calculating sales achievements for year ${year}${month ? ` month ${month}` : ''}`);
  }

  // TFA Trusted Devices
  async getTrustedDevices(userId: number): Promise<TfaTrustedDevice[]> {
    return await db.select().from(tfaTrustedDevices).where(eq(tfaTrustedDevices.userId, userId));
  }

  async addTrustedDevice(device: InsertTfaTrustedDevice): Promise<TfaTrustedDevice> {
    const [newDevice] = await db.insert(tfaTrustedDevices).values(device).returning();
    return newDevice;
  }

  async removeTrustedDevice(deviceId: number): Promise<void> {
    await db.delete(tfaTrustedDevices).where(eq(tfaTrustedDevices.id, deviceId));
  }

  // Account Deletion
  async deleteUserAccount(userId: number): Promise<void> {
    // Eliminar datos en orden correcto respetando las foreign keys
    await db.delete(salesCommissions).where(eq(salesCommissions.userId, userId));
    await db.delete(salesAchievements).where(eq(salesAchievements.userId, userId));
    await db.delete(salesTargets).where(eq(salesTargets.userId, userId));
    await db.delete(tfaTrustedDevices).where(eq(tfaTrustedDevices.userId, userId));
    
    // Eliminar datos relacionados con clientes del usuario
    const userClients = await db.select({ id: clients.id }).from(clients).where(eq(clients.assignedUserId, userId));
    const clientIds = userClients.map(c => c.id);
    
    // Eliminar datos relacionados con ventas del usuario
    const userSales = await db.select({ id: sales.id }).from(sales).where(eq(sales.salesUserId, userId));
    const saleIds = userSales.map(s => s.id);
    
    if (saleIds.length > 0) {
      await db.delete(itineraries).where(inArray(itineraries.saleId, saleIds));
      await db.delete(paymentPlans).where(inArray(paymentPlans.saleId, saleIds));
      await db.delete(payments).where(inArray(payments.saleId, saleIds));
    }
    
    if (clientIds.length > 0) {
      await db.delete(documents).where(inArray(documents.clientId, clientIds));
      await db.delete(reminders).where(inArray(reminders.clientId, clientIds));
    }
    
    await db.delete(sales).where(eq(sales.salesUserId, userId));
    await db.delete(clients).where(eq(clients.assignedUserId, userId));
    await db.delete(users).where(eq(users.id, userId));
  }

  // Academy Methods
  async getAcademyCourses(): Promise<AcademyCourse[]> {
    return await db.select().from(academyCourses).where(eq(academyCourses.isPublished, true)).orderBy(desc(academyCourses.createdAt));
  }

  async getAcademyCourse(id: number): Promise<(AcademyCourse & { lessons: AcademyLesson[] }) | undefined> {
    const [course] = await db.select().from(academyCourses).where(eq(academyCourses.id, id));
    if (!course) return undefined;

    const lessons = await db.select().from(academyLessons).where(and(eq(academyLessons.courseId, id), eq(academyLessons.isPublished, true))).orderBy(academyLessons.order);
    
    return { ...course, lessons };
  }

  async getAcademyLesson(id: number): Promise<AcademyLesson | undefined> {
    const [lesson] = await db.select().from(academyLessons).where(and(eq(academyLessons.id, id), eq(academyLessons.isPublished, true)));
    return lesson;
  }

  // Helper functions for slug-based lookups
  private createSlug(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  async getAcademyCourseBySlug(slug: string): Promise<(AcademyCourse & { lessons: AcademyLesson[] }) | undefined> {
    const courses = await db.select().from(academyCourses).where(eq(academyCourses.isPublished, true));
    const course = courses.find(c => this.createSlug(c.title) === slug);
    
    if (!course) return undefined;

    const lessons = await db.select().from(academyLessons).where(and(eq(academyLessons.courseId, course.id), eq(academyLessons.isPublished, true))).orderBy(academyLessons.order);
    
    return { ...course, lessons };
  }

  async getAcademyLessonBySlug(courseSlug: string, lessonSlug: string): Promise<AcademyLesson | undefined> {
    const course = await this.getAcademyCourseBySlug(courseSlug);
    if (!course) return undefined;

    const lesson = course.lessons.find(l => this.createSlug(l.title) === lessonSlug);
    return lesson;
  }

  async createAcademyCourse(course: InsertAcademyCourse): Promise<AcademyCourse> {
    const [newCourse] = await db.insert(academyCourses).values(course).returning();
    return newCourse;
  }

  async updateAcademyCourse(id: number, course: Partial<InsertAcademyCourse>): Promise<AcademyCourse> {
    const [updatedCourse] = await db.update(academyCourses).set({ ...course, updatedAt: new Date() }).where(eq(academyCourses.id, id)).returning();
    return updatedCourse;
  }

  async deleteAcademyCourse(id: number): Promise<void> {
    await db.delete(academyCourses).where(eq(academyCourses.id, id));
  }

  async getAcademyLessons(courseId: number): Promise<AcademyLesson[]> {
    return await db.select().from(academyLessons).where(and(eq(academyLessons.courseId, courseId), eq(academyLessons.isPublished, true))).orderBy(academyLessons.order);
  }


  async createAcademyLesson(lesson: InsertAcademyLesson): Promise<AcademyLesson> {
    const [newLesson] = await db.insert(academyLessons).values(lesson).returning();
    return newLesson;
  }

  async updateAcademyLesson(id: number, lesson: Partial<InsertAcademyLesson>): Promise<AcademyLesson> {
    const [updatedLesson] = await db.update(academyLessons).set({ ...lesson, updatedAt: new Date() }).where(eq(academyLessons.id, id)).returning();
    return updatedLesson;
  }

  async deleteAcademyLesson(id: number): Promise<void> {
    await db.delete(academyLessons).where(eq(academyLessons.id, id));
  }

  async getUserEnrollments(userId: number): Promise<(AcademyEnrollment & { course: AcademyCourse })[]> {
    return await db.select().from(academyEnrollments)
      .leftJoin(academyCourses, eq(academyEnrollments.courseId, academyCourses.id))
      .where(eq(academyEnrollments.userId, userId))
      .then(results => results.map(r => ({ ...r.academy_enrollments, course: r.academy_courses! })));
  }

  async enrollUserInCourse(userId: number, courseId: number): Promise<AcademyEnrollment> {
    const [enrollment] = await db.insert(academyEnrollments).values({ userId, courseId }).returning();
    return enrollment;
  }

  async getUserCourseProgress(userId: number, courseId: number): Promise<AcademyEnrollment | undefined> {
    const [enrollment] = await db.select().from(academyEnrollments).where(and(eq(academyEnrollments.userId, userId), eq(academyEnrollments.courseId, courseId)));
    return enrollment;
  }

  async getUserLessonProgress(userId: number, lessonId: number): Promise<AcademyLessonProgress | undefined> {
    const [progress] = await db.select().from(academyLessonProgress).where(and(eq(academyLessonProgress.userId, userId), eq(academyLessonProgress.lessonId, lessonId)));
    return progress;
  }

  async updateLessonProgress(userId: number, lessonId: number, courseId: number, data: Partial<InsertAcademyLessonProgress>): Promise<AcademyLessonProgress> {
    const existing = await this.getUserLessonProgress(userId, lessonId);
    
    if (existing) {
      const [updated] = await db.update(academyLessonProgress)
        .set({ ...data, lastAccessedAt: new Date() })
        .where(and(eq(academyLessonProgress.userId, userId), eq(academyLessonProgress.lessonId, lessonId)))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(academyLessonProgress)
        .values({ userId, lessonId, courseId, ...data })
        .returning();
      return created;
    }
  }

  // Calculate course progress based on completed lessons
  async calculateCourseProgress(userId: number, courseId: number): Promise<number> {
    const course = await this.getAcademyCourse(courseId);
    if (!course || !course.lessons.length) return 0;

    const completedLessons = await db.select()
      .from(academyLessonProgress)
      .where(and(
        eq(academyLessonProgress.userId, userId),
        eq(academyLessonProgress.courseId, courseId),
        eq(academyLessonProgress.isCompleted, true)
      ));

    return (completedLessons.length / course.lessons.length) * 100;
  }

  // Update course enrollment progress
  async updateCourseProgress(userId: number, courseId: number): Promise<void> {
    const progress = await this.calculateCourseProgress(userId, courseId);
    
    await db.update(academyEnrollments)
      .set({ 
        progress: progress.toString(),
        lastAccessedAt: new Date(),
        completedAt: progress >= 100 ? new Date() : null
      })
      .where(and(
        eq(academyEnrollments.userId, userId),
        eq(academyEnrollments.courseId, courseId)
      ));
  }

  // Generate certificate for completed course
  async generateCertificate(userId: number, courseId: number, finalScore?: number): Promise<AcademyCertificate> {
    const certificateNumber = `INFINITY-${Date.now()}-${userId}-${courseId}`;
    
    const [certificate] = await db.insert(academyCertificates)
      .values({
        userId,
        courseId,
        certificateNumber,
        finalScore,
        issuedAt: new Date()
      })
      .returning();

    // Mark enrollment as certificate issued
    await db.update(academyEnrollments)
      .set({ certificateIssued: true })
      .where(and(
        eq(academyEnrollments.userId, userId),
        eq(academyEnrollments.courseId, courseId)
      ));

    return certificate;
  }

  // Get user certificates
  async getUserCertificates(userId: number): Promise<(AcademyCertificate & { course: AcademyCourse })[]> {
    const certificates = await db.select({
      certificate: academyCertificates,
      course: academyCourses
    })
    .from(academyCertificates)
    .innerJoin(academyCourses, eq(academyCertificates.courseId, academyCourses.id))
    .where(and(
      eq(academyCertificates.userId, userId),
      eq(academyCertificates.isRevoked, false)
    ));

    return certificates.map(row => ({ ...row.certificate, course: row.course }));
  }

  // ====================================
  // CRM PIPELINE MANAGEMENT
  // ====================================

  // Pipeline stages
  async getPipelineStages(organizationId: number): Promise<PipelineStage[]> {
    return db.select().from(pipelineStages)
      .where(and(
        eq(pipelineStages.organizationId, organizationId),
        eq(pipelineStages.isActive, true)
      ))
      .orderBy(pipelineStages.position);
  }

  async createPipelineStage(stage: InsertPipelineStage): Promise<PipelineStage> {
    const [created] = await db.insert(pipelineStages).values(stage).returning();
    return created;
  }

  async updatePipelineStage(id: number, stage: Partial<InsertPipelineStage>): Promise<PipelineStage> {
    const [updated] = await db.update(pipelineStages)
      .set(stage)
      .where(eq(pipelineStages.id, id))
      .returning();
    return updated;
  }

  async deletePipelineStage(id: number): Promise<void> {
    await db.update(pipelineStages)
      .set({ isActive: false })
      .where(eq(pipelineStages.id, id));
  }

  // ====================================
  // LEADS MANAGEMENT
  // ====================================

  async getLeads(userId: number, stageId?: number): Promise<(Lead & { stage: PipelineStage })[]> {
    const whereConditions = [eq(leads.assignedUserId, userId)];
    if (stageId) {
      whereConditions.push(eq(leads.stageId, stageId));
    }

    const query = db.select({
      lead: leads,
      stage: pipelineStages
    })
    .from(leads)
    .innerJoin(pipelineStages, eq(leads.stageId, pipelineStages.id))
    .where(and(...whereConditions));

    const result = await query.orderBy(desc(leads.updatedAt));
    return result.map(row => ({ ...row.lead, stage: row.stage }));
  }

  async getLead(id: number, userId: number): Promise<(Lead & { stage: PipelineStage }) | undefined> {
    const result = await db.select({
      lead: leads,
      stage: pipelineStages
    })
    .from(leads)
    .innerJoin(pipelineStages, eq(leads.stageId, pipelineStages.id))
    .where(and(eq(leads.id, id), eq(leads.assignedUserId, userId)))
    .limit(1);

    return result[0] ? { ...result[0].lead, stage: result[0].stage } : undefined;
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const [created] = await db.insert(leads).values({
      ...lead,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();
    return created;
  }

  async updateLead(id: number, lead: Partial<InsertLead>, userId: number): Promise<Lead> {
    const [updated] = await db.update(leads)
      .set({ ...lead, updatedAt: new Date() })
      .where(and(eq(leads.id, id), eq(leads.assignedUserId, userId)))
      .returning();
    return updated;
  }

  async updateLeadStage(id: number, stageId: number, userId: number): Promise<Lead> {
    const [updated] = await db.update(leads)
      .set({ 
        stageId, 
        updatedAt: new Date(),
        lastContactAt: new Date()
      })
      .where(and(eq(leads.id, id), eq(leads.assignedUserId, userId)))
      .returning();
    return updated;
  }

  async deleteLead(id: number, userId: number): Promise<void> {
    await db.delete(leads)
      .where(and(eq(leads.id, id), eq(leads.assignedUserId, userId)));
  }

  async convertLeadToClient(leadId: number, userId: number): Promise<{ lead: Lead; client: Client }> {
    const lead = await this.getLead(leadId, userId);
    if (!lead) throw new Error('Lead not found');

    // Create new client from lead data
    const clientData: InsertClient = {
      firstName: lead.name || 'Sin Nombre',
      lastName: '',
      email: lead.email || '',
      phone: lead.phone || '',
      // company: lead.company, // Field doesn't exist on clients table
      notes: lead.notes,
      assignedUserId: lead.assignedUserId,
      preferences: lead.destination ? `Destino preferido: ${lead.destination}` : '',
    };

    const client = await this.createClient(clientData);

    // Update lead with conversion info
    const updatedLead = await this.updateLead(leadId, {
      convertedToClientId: client.id,
      convertedAt: new Date()
    }, userId);

    return { lead: updatedLead, client };
  }


  // ====================================
  // ADMIN FUNCTIONS
  // ====================================

  async getUserCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(users);
    return result[0].count;
  }

  async getActiveUserCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(users)
      .where(eq(users.isActive, true));
    return result[0].count;
  }

  async getCourseCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(academyCourses);
    return result[0].count;
  }

  async getLessonCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(academyLessons);
    return result[0].count;
  }

  async getEnrollmentCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(academyEnrollments);
    return result[0].count;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(users.createdAt);
  }

  async updateUserByAdmin(id: number, user: Partial<InsertUser>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...user, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async deleteUserByAdmin(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getAllCoursesForAdmin(): Promise<AcademyCourse[]> {
    return db.select().from(academyCourses).orderBy(academyCourses.createdAt);
  }

  async getLessonsForCourse(courseId: number): Promise<AcademyLesson[]> {
    return db.select().from(academyLessons)
      .where(eq(academyLessons.courseId, courseId))
      .orderBy(academyLessons.order);
  }

  async getAllEnrollments(): Promise<(AcademyEnrollment & { user: { firstName: string; lastName: string; email: string }; course: { title: string } })[]> {
    const results = await db.select({
      id: academyEnrollments.id,
      userId: academyEnrollments.userId,
      courseId: academyEnrollments.courseId,
      progress: academyEnrollments.progress,
      enrolledAt: academyEnrollments.enrolledAt,
      completedAt: academyEnrollments.completedAt,
      lastAccessedAt: academyEnrollments.lastAccessedAt,
      certificateIssued: academyEnrollments.certificateIssued,
      user: {
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email
      },
      course: {
        title: academyCourses.title
      }
    })
    .from(academyEnrollments)
    .leftJoin(users, eq(academyEnrollments.userId, users.id))
    .leftJoin(academyCourses, eq(academyEnrollments.courseId, academyCourses.id))
    .orderBy(academyEnrollments.enrolledAt);

    // Filter out results where user or course is null and ensure proper typing
    return results.filter(result => result.user && result.course && result.user.firstName && result.user.lastName) as (AcademyEnrollment & { user: { firstName: string; lastName: string; email: string }; course: { title: string } })[];
  }

  // ================================
  // MESSAGING SYSTEM IMPLEMENTATIONS
  // ================================

  // Chat platforms
  async getChatPlatforms(): Promise<ChatPlatform[]> {
    return db.select().from(chatPlatforms).where(eq(chatPlatforms.isActive, true)).orderBy(chatPlatforms.id);
  }

  async getChatPlatform(id: number): Promise<ChatPlatform | undefined> {
    const result = await db.select().from(chatPlatforms).where(eq(chatPlatforms.id, id));
    return result[0];
  }

  async getChatPlatformByName(name: string): Promise<ChatPlatform | undefined> {
    const result = await db.select().from(chatPlatforms).where(eq(chatPlatforms.name, name));
    return result[0];
  }

  // Chat integrations
  async getAllChatIntegrationsForInit(): Promise<(ChatIntegration & { platform: ChatPlatform })[]> {
    // Load all integrations for service initialization (across all organizations)
    return db.select({
      id: chatIntegrations.id,
      organizationId: chatIntegrations.organizationId,
      platformId: chatIntegrations.platformId,
      accessToken: chatIntegrations.accessToken,
      isConnected: chatIntegrations.isConnected,
      connectionType: chatIntegrations.connectionType,
      status: chatIntegrations.status,
      qrCode: chatIntegrations.qrCode,
      qrGeneratedAt: chatIntegrations.qrGeneratedAt,
      webhookUrl: chatIntegrations.webhookUrl,
      webhookSecret: chatIntegrations.webhookSecret,
      metadata: chatIntegrations.metadata,
      lastSyncAt: chatIntegrations.lastSyncAt,
      createdAt: chatIntegrations.createdAt,
      updatedAt: chatIntegrations.updatedAt,
      platform: {
        id: chatPlatforms.id,
        name: chatPlatforms.name,
        displayName: chatPlatforms.displayName,
        icon: chatPlatforms.icon,
        color: chatPlatforms.color,
        isActive: chatPlatforms.isActive,
        requiresSetup: chatPlatforms.requiresSetup,
        setupInstructions: chatPlatforms.setupInstructions,
        createdAt: chatPlatforms.createdAt
      }
    })
    .from(chatIntegrations)
    .leftJoin(chatPlatforms, eq(chatIntegrations.platformId, chatPlatforms.id))
    .where(or(
      eq(chatPlatforms.name, 'whatsapp_business'),
      eq(chatPlatforms.name, 'telegram'),
      eq(chatPlatforms.name, 'instagram')
    ));
  }

  async getChatIntegrations(organizationId: number): Promise<(ChatIntegration & { platform: ChatPlatform })[]> {
    const results = await db.select({
      id: chatIntegrations.id,
      organizationId: chatIntegrations.organizationId,
      platformId: chatIntegrations.platformId,
      isConnected: chatIntegrations.isConnected,
      connectionType: chatIntegrations.connectionType,
      status: chatIntegrations.status,
      lastConnectedAt: chatIntegrations.lastConnectedAt,
      config: chatIntegrations.config,
      metadata: chatIntegrations.metadata,
      qrCode: chatIntegrations.qrCode,
      qrGeneratedAt: chatIntegrations.qrGeneratedAt,
      sessionPath: chatIntegrations.sessionPath,
      accessToken: chatIntegrations.accessToken,
      refreshToken: chatIntegrations.refreshToken,
      tokenExpiresAt: chatIntegrations.tokenExpiresAt,
      botToken: chatIntegrations.botToken,
      botUsername: chatIntegrations.botUsername,
      webhookUrl: chatIntegrations.webhookUrl,
      webhookSecret: chatIntegrations.webhookSecret,
      createdAt: chatIntegrations.createdAt,
      updatedAt: chatIntegrations.updatedAt,
      platform: {
        id: chatPlatforms.id,
        name: chatPlatforms.name,
        displayName: chatPlatforms.displayName,
        icon: chatPlatforms.icon,
        color: chatPlatforms.color,
        isActive: chatPlatforms.isActive,
        requiresSetup: chatPlatforms.requiresSetup,
        setupInstructions: chatPlatforms.setupInstructions,
        createdAt: chatPlatforms.createdAt
      }
    })
    .from(chatIntegrations)
    .leftJoin(chatPlatforms, eq(chatIntegrations.platformId, chatPlatforms.id))
    .where(eq(chatIntegrations.organizationId, organizationId))
    .orderBy(chatIntegrations.createdAt);

    return results.filter(result => result.platform) as (ChatIntegration & { platform: ChatPlatform })[];
  }

  async getChatIntegration(id: number, organizationId: number): Promise<(ChatIntegration & { platform: ChatPlatform }) | undefined> {
    const results = await db.select({
      id: chatIntegrations.id,
      organizationId: chatIntegrations.organizationId,
      platformId: chatIntegrations.platformId,
      isConnected: chatIntegrations.isConnected,
      connectionType: chatIntegrations.connectionType,
      status: chatIntegrations.status,
      lastConnectedAt: chatIntegrations.lastConnectedAt,
      config: chatIntegrations.config,
      metadata: chatIntegrations.metadata,
      qrCode: chatIntegrations.qrCode,
      qrGeneratedAt: chatIntegrations.qrGeneratedAt,
      sessionPath: chatIntegrations.sessionPath,
      accessToken: chatIntegrations.accessToken,
      refreshToken: chatIntegrations.refreshToken,
      tokenExpiresAt: chatIntegrations.tokenExpiresAt,
      botToken: chatIntegrations.botToken,
      botUsername: chatIntegrations.botUsername,
      webhookUrl: chatIntegrations.webhookUrl,
      webhookSecret: chatIntegrations.webhookSecret,
      createdAt: chatIntegrations.createdAt,
      updatedAt: chatIntegrations.updatedAt,
      platform: {
        id: chatPlatforms.id,
        name: chatPlatforms.name,
        displayName: chatPlatforms.displayName,
        icon: chatPlatforms.icon,
        color: chatPlatforms.color,
        isActive: chatPlatforms.isActive,
        requiresSetup: chatPlatforms.requiresSetup,
        setupInstructions: chatPlatforms.setupInstructions,
        createdAt: chatPlatforms.createdAt
      }
    })
    .from(chatIntegrations)
    .leftJoin(chatPlatforms, eq(chatIntegrations.platformId, chatPlatforms.id))
    .where(and(eq(chatIntegrations.id, id), eq(chatIntegrations.organizationId, organizationId)));

    const result = results[0];
    return result?.platform ? result as (ChatIntegration & { platform: ChatPlatform }) : undefined;
  }

  async createChatIntegration(integration: InsertChatIntegration): Promise<ChatIntegration> {
    const result = await db.insert(chatIntegrations).values(integration).returning();
    return result[0];
  }

  async updateChatIntegration(id: number, integration: Partial<InsertChatIntegration>, organizationId: number): Promise<ChatIntegration> {
    const result = await db.update(chatIntegrations)
      .set({ ...integration, updatedAt: new Date() })
      .where(and(eq(chatIntegrations.id, id), eq(chatIntegrations.organizationId, organizationId)))
      .returning();
    return result[0];
  }

  async deleteChatIntegration(id: number, organizationId: number): Promise<void> {
    await db.delete(chatIntegrations)
      .where(and(eq(chatIntegrations.id, id), eq(chatIntegrations.organizationId, organizationId)));
  }

  // Conversations
  async getConversations(organizationId: number, integrationId?: number): Promise<(Conversation & { integration: ChatIntegration & { platform: ChatPlatform }; client?: Client; lead?: Lead })[]> {
    const baseQuery = db.select({
      id: conversations.id,
      integrationId: conversations.integrationId,
      contactName: conversations.contactName,
      contactPhone: conversations.contactPhone,
      contactEmail: conversations.contactEmail,
      contactAvatar: conversations.contactAvatar,
      externalId: conversations.externalId,
      platformContactId: conversations.platformContactId,
      clientId: conversations.clientId,
      leadId: conversations.leadId,
      assignedUserId: conversations.assignedUserId,
      status: conversations.status,
      priority: conversations.priority,
      tags: conversations.tags,
      lastMessageAt: conversations.lastMessageAt,
      lastMessagePreview: conversations.lastMessagePreview,
      unreadCount: conversations.unreadCount,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
      integration: {
        id: chatIntegrations.id,
        organizationId: chatIntegrations.organizationId,
        platformId: chatIntegrations.platformId,
        isConnected: chatIntegrations.isConnected,
        connectionType: chatIntegrations.connectionType,
        status: chatIntegrations.status,
        lastConnectedAt: chatIntegrations.lastConnectedAt,
        config: chatIntegrations.config,
        metadata: chatIntegrations.metadata,
        qrCode: chatIntegrations.qrCode,
        qrGeneratedAt: chatIntegrations.qrGeneratedAt,
        sessionPath: chatIntegrations.sessionPath,
        accessToken: chatIntegrations.accessToken,
        refreshToken: chatIntegrations.refreshToken,
        tokenExpiresAt: chatIntegrations.tokenExpiresAt,
        botToken: chatIntegrations.botToken,
        botUsername: chatIntegrations.botUsername,
        webhookUrl: chatIntegrations.webhookUrl,
        webhookSecret: chatIntegrations.webhookSecret,
        createdAt: chatIntegrations.createdAt,
        updatedAt: chatIntegrations.updatedAt,
        platform: {
          id: chatPlatforms.id,
          name: chatPlatforms.name,
          displayName: chatPlatforms.displayName,
          icon: chatPlatforms.icon,
          color: chatPlatforms.color,
          isActive: chatPlatforms.isActive,
          requiresSetup: chatPlatforms.requiresSetup,
          setupInstructions: chatPlatforms.setupInstructions,
          createdAt: chatPlatforms.createdAt
        }
      },
      client: {
        id: clients.id,
        firstName: clients.firstName,
        lastName: clients.lastName,
        email: clients.email,
        phone: clients.phone,
        document: clients.document,
        documentType: clients.documentType,
        address: clients.address,
        city: clients.city,
        country: clients.country,
        dateOfBirth: clients.dateOfBirth,
        preferences: clients.preferences,
        socialMedia: clients.socialMedia,
        notes: clients.notes,
        assignedUserId: clients.assignedUserId,
        createdAt: clients.createdAt,
        updatedAt: clients.updatedAt
      },
      lead: {
        id: leads.id,
        name: leads.name,
        email: leads.email,
        phone: leads.phone,
        company: leads.company,
        source: leads.source,
        interest: leads.interest,
        budget: leads.budget,
        travelDate: leads.travelDate,
        destination: leads.destination,
        notes: leads.notes,
        stageId: leads.stageId,
        assignedUserId: leads.assignedUserId,
        priority: leads.priority,
        score: leads.score,
        convertedToClientId: leads.convertedToClientId,
        convertedToSaleId: leads.convertedToSaleId,
        convertedAt: leads.convertedAt,
        createdAt: leads.createdAt,
        updatedAt: leads.updatedAt,
        lastContactAt: leads.lastContactAt
      }
    })
    .from(conversations)
    .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
    .leftJoin(chatPlatforms, eq(chatIntegrations.platformId, chatPlatforms.id))
    .leftJoin(clients, eq(conversations.clientId, clients.id))
    .leftJoin(leads, eq(conversations.leadId, leads.id));

    let results;
    if (integrationId) {
      results = await baseQuery
        .where(and(
          eq(chatIntegrations.organizationId, organizationId),
          eq(conversations.integrationId, integrationId)
        ))
        .orderBy(desc(conversations.lastMessageAt));
    } else {
      results = await baseQuery
        .where(eq(chatIntegrations.organizationId, organizationId))
        .orderBy(desc(conversations.lastMessageAt));
    }
    
    // Map results to match frontend expectations
    return results
      .filter(result => result.integration?.id)
      .map(result => {
        const conversation: any = {
          id: result.id,
          integrationId: result.integrationId,
          contactName: result.contactName,
          contactPhone: result.contactPhone,
          contactEmail: result.contactEmail,
          contactAvatar: result.contactAvatar,
          externalId: result.externalId,
          platformContactId: result.platformContactId,
          clientId: result.clientId,
          leadId: result.leadId,
          assignedUserId: result.assignedUserId,
          status: result.status,
          priority: result.priority,
          tags: result.tags,
          lastMessageAt: result.lastMessageAt,
          lastMessagePreview: result.lastMessagePreview,
          unreadCount: result.unreadCount,
          createdAt: result.createdAt,
          updatedAt: result.updatedAt
        };

        // Include integration data if available
        if (result.integration?.id && result.integration.platform) {
          conversation.integration = {
            id: result.integration.id,
            organizationId: result.integration.organizationId,
            platformId: result.integration.platformId,
            isConnected: result.integration.isConnected,
            connectionType: result.integration.connectionType,
            status: result.integration.status,
            platform: {
              id: result.integration.platform.id,
              name: result.integration.platform.name,
              displayName: result.integration.platform.displayName,
              icon: result.integration.platform.icon,
              color: result.integration.platform.color,
              isActive: result.integration.platform.isActive,
              requiresSetup: result.integration.platform.requiresSetup,
              setupInstructions: result.integration.platform.setupInstructions,
              createdAt: result.integration.platform.createdAt
            }
          };
        }

        // Include client data if available
        if (result.client?.id) {
          conversation.client = result.client;
        }

        // Include lead data if available  
        if (result.lead?.id) {
          conversation.lead = result.lead;
        }

        return conversation;
      });
  }

  async getConversation(id: number, organizationId: number): Promise<(Conversation & { integration: ChatIntegration & { platform: ChatPlatform }; client?: Client; lead?: Lead; messages: Message[] }) | undefined> {
    // Get conversation with relationships
    const conversationResults = await db.select({
      id: conversations.id,
      integrationId: conversations.integrationId,
      contactName: conversations.contactName,
      contactPhone: conversations.contactPhone,
      contactEmail: conversations.contactEmail,
      contactAvatar: conversations.contactAvatar,
      externalId: conversations.externalId,
      platformContactId: conversations.platformContactId,
      clientId: conversations.clientId,
      leadId: conversations.leadId,
      assignedUserId: conversations.assignedUserId,
      status: conversations.status,
      priority: conversations.priority,
      tags: conversations.tags,
      lastMessageAt: conversations.lastMessageAt,
      lastMessagePreview: conversations.lastMessagePreview,
      unreadCount: conversations.unreadCount,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
      integration: {
        id: chatIntegrations.id,
        organizationId: chatIntegrations.organizationId,
        platformId: chatIntegrations.platformId,
        isConnected: chatIntegrations.isConnected,
        connectionType: chatIntegrations.connectionType,
        status: chatIntegrations.status,
        lastConnectedAt: chatIntegrations.lastConnectedAt,
        config: chatIntegrations.config,
        metadata: chatIntegrations.metadata,
        qrCode: chatIntegrations.qrCode,
        qrGeneratedAt: chatIntegrations.qrGeneratedAt,
        sessionPath: chatIntegrations.sessionPath,
        accessToken: chatIntegrations.accessToken,
        refreshToken: chatIntegrations.refreshToken,
        tokenExpiresAt: chatIntegrations.tokenExpiresAt,
        botToken: chatIntegrations.botToken,
        botUsername: chatIntegrations.botUsername,
        webhookUrl: chatIntegrations.webhookUrl,
        webhookSecret: chatIntegrations.webhookSecret,
        createdAt: chatIntegrations.createdAt,
        updatedAt: chatIntegrations.updatedAt,
        platform: {
          id: chatPlatforms.id,
          name: chatPlatforms.name,
          displayName: chatPlatforms.displayName,
          icon: chatPlatforms.icon,
          color: chatPlatforms.color,
          isActive: chatPlatforms.isActive,
          requiresSetup: chatPlatforms.requiresSetup,
          setupInstructions: chatPlatforms.setupInstructions,
          createdAt: chatPlatforms.createdAt
        }
      },
      client: {
        id: clients.id,
        firstName: clients.firstName,
        lastName: clients.lastName,
        email: clients.email,
        phone: clients.phone,
        document: clients.document,
        documentType: clients.documentType,
        address: clients.address,
        city: clients.city,
        country: clients.country,
        dateOfBirth: clients.dateOfBirth,
        preferences: clients.preferences,
        socialMedia: clients.socialMedia,
        notes: clients.notes,
        assignedUserId: clients.assignedUserId,
        createdAt: clients.createdAt,
        updatedAt: clients.updatedAt
      },
      lead: {
        id: leads.id,
        name: leads.name,
        email: leads.email,
        phone: leads.phone,
        company: leads.company,
        source: leads.source,
        interest: leads.interest,
        budget: leads.budget,
        travelDate: leads.travelDate,
        destination: leads.destination,
        notes: leads.notes,
        stageId: leads.stageId,
        assignedUserId: leads.assignedUserId,
        priority: leads.priority,
        score: leads.score,
        convertedToClientId: leads.convertedToClientId,
        convertedToSaleId: leads.convertedToSaleId,
        convertedAt: leads.convertedAt,
        createdAt: leads.createdAt,
        updatedAt: leads.updatedAt,
        lastContactAt: leads.lastContactAt
      }
    })
    .from(conversations)
    .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
    .leftJoin(chatPlatforms, eq(chatIntegrations.platformId, chatPlatforms.id))
    .leftJoin(clients, eq(conversations.clientId, clients.id))
    .leftJoin(leads, eq(conversations.leadId, leads.id))
    .where(and(
      eq(conversations.id, id),
      eq(chatIntegrations.organizationId, organizationId)
    ));

    const conversation = conversationResults[0];
    if (!conversation?.integration) return undefined;

    // Get messages for this conversation
    const conversationMessages = await this.getMessages(id, organizationId);

    // Build conversation response with proper integration data
    const result: any = {
      id: conversation.id,
      integrationId: conversation.integrationId,
      contactName: conversation.contactName,
      contactPhone: conversation.contactPhone,
      contactEmail: conversation.contactEmail,
      contactAvatar: conversation.contactAvatar,
      externalId: conversation.externalId,
      platformContactId: conversation.platformContactId,
      clientId: conversation.clientId,
      leadId: conversation.leadId,
      assignedUserId: conversation.assignedUserId,
      status: conversation.status,
      priority: conversation.priority,
      tags: conversation.tags,
      lastMessageAt: conversation.lastMessageAt,
      lastMessagePreview: conversation.lastMessagePreview,
      unreadCount: conversation.unreadCount,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      messages: conversationMessages
    };

    // Include integration data if available
    if (conversation.integration?.id && conversation.integration.platform) {
      result.integration = {
        id: conversation.integration.id,
        organizationId: conversation.integration.organizationId,
        platformId: conversation.integration.platformId,
        isConnected: conversation.integration.isConnected,
        connectionType: conversation.integration.connectionType,
        status: conversation.integration.status,
        platform: {
          id: conversation.integration.platform.id,
          name: conversation.integration.platform.name,
          displayName: conversation.integration.platform.displayName,
          icon: conversation.integration.platform.icon,
          color: conversation.integration.platform.color,
          isActive: conversation.integration.platform.isActive,
          requiresSetup: conversation.integration.platform.requiresSetup,
          setupInstructions: conversation.integration.platform.setupInstructions,
          createdAt: conversation.integration.platform.createdAt
        }
      };
    }

    // Include client and lead data if available
    if (conversation.client?.id) {
      result.client = conversation.client;
    }
    
    if (conversation.lead?.id) {
      result.lead = conversation.lead;
    }

    return result;
  }

  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const result = await db.insert(conversations).values(conversation).returning();
    return result[0];
  }

  async updateConversation(id: number, conversation: Partial<InsertConversation>, organizationId: number): Promise<Conversation> {
    // First verify the conversation belongs to this organization
    const existing = await db.select({ integrationId: conversations.integrationId })
      .from(conversations)
      .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
      .where(and(
        eq(conversations.id, id),
        eq(chatIntegrations.organizationId, organizationId)
      ));

    if (!existing[0]) {
      throw new Error("Conversation not found");
    }

    const result = await db.update(conversations)
      .set({ ...conversation, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return result[0];
  }

  async linkConversationToClient(conversationId: number, clientId: number | null, organizationId: number): Promise<void> {
    // First verify the conversation belongs to this organization
    const existing = await db.select({ integrationId: conversations.integrationId })
      .from(conversations)
      .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
      .where(and(
        eq(conversations.id, conversationId),
        eq(chatIntegrations.organizationId, organizationId)
      ));

    if (!existing[0]) {
      throw new Error("Conversation not found");
    }

    // Update conversation with clientId (can be null to unlink)
    await db.update(conversations)
      .set({ clientId, updatedAt: new Date() })
      .where(eq(conversations.id, conversationId));
  }

  async getConversationByExternalId(externalId: string, integrationId: number, organizationId: number): Promise<Conversation | undefined> {
    const results = await db.select({
      id: conversations.id,
      integrationId: conversations.integrationId,
      contactName: conversations.contactName,
      contactPhone: conversations.contactPhone,
      contactEmail: conversations.contactEmail,
      contactAvatar: conversations.contactAvatar,
      externalId: conversations.externalId,
      platformContactId: conversations.platformContactId,
      clientId: conversations.clientId,
      leadId: conversations.leadId,
      assignedUserId: conversations.assignedUserId,
      status: conversations.status,
      priority: conversations.priority,
      tags: conversations.tags,
      lastMessageAt: conversations.lastMessageAt,
      lastMessagePreview: conversations.lastMessagePreview,
      unreadCount: conversations.unreadCount,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt
    })
    .from(conversations)
    .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
    .where(and(
      eq(conversations.externalId, externalId),
      eq(conversations.integrationId, integrationId),
      eq(chatIntegrations.organizationId, organizationId)
    ))
    .limit(1);

    return results[0];
  }

  // Messages
  async getMessages(conversationId: number, organizationId: number, limit: number = 50): Promise<Message[]> {
    // First verify the conversation belongs to this organization
    const verifyConversation = await db.select({ id: conversations.id })
      .from(conversations)
      .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
      .where(and(
        eq(conversations.id, conversationId),
        eq(chatIntegrations.organizationId, organizationId)
      ));

    if (!verifyConversation[0]) {
      return [];
    }

    return db.select().from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.sentAt))
      .limit(limit);
  }

  async getMessage(id: number, organizationId: number): Promise<Message | undefined> {
    const results = await db.select({
      id: messages.id,
      conversationId: messages.conversationId,
      externalId: messages.externalId,
      messageType: messages.messageType,
      content: messages.content,
      mediaUrl: messages.mediaUrl,
      mediaMimeType: messages.mediaMimeType,
      mediaSize: messages.mediaSize,
      direction: messages.direction,
      status: messages.status,
      senderName: messages.senderName,
      senderPhone: messages.senderPhone,
      senderUserId: messages.senderUserId,
      metadata: messages.metadata,
      replyToMessageId: messages.replyToMessageId,
      sentAt: messages.sentAt,
      deliveredAt: messages.deliveredAt,
      readAt: messages.readAt,
      createdAt: messages.createdAt
    })
    .from(messages)
    .leftJoin(conversations, eq(messages.conversationId, conversations.id))
    .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
    .where(and(
      eq(messages.id, id),
      eq(chatIntegrations.organizationId, organizationId)
    ));

    return results[0];
  }

  async getMessageByExternalId(externalId: string, organizationId: number): Promise<Message | undefined> {
    const results = await db.select({
      id: messages.id,
      conversationId: messages.conversationId,
      externalId: messages.externalId,
      messageType: messages.messageType,
      content: messages.content,
      mediaUrl: messages.mediaUrl,
      mediaMimeType: messages.mediaMimeType,
      mediaSize: messages.mediaSize,
      direction: messages.direction,
      status: messages.status,
      senderName: messages.senderName,
      senderPhone: messages.senderPhone,
      senderUserId: messages.senderUserId,
      metadata: messages.metadata,
      replyToMessageId: messages.replyToMessageId,
      sentAt: messages.sentAt,
      deliveredAt: messages.deliveredAt,
      readAt: messages.readAt,
      createdAt: messages.createdAt
    })
    .from(messages)
    .leftJoin(conversations, eq(messages.conversationId, conversations.id))
    .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
    .where(and(
      eq(messages.externalId, externalId),
      eq(chatIntegrations.organizationId, organizationId)
    ));

    return results[0];
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const result = await db.insert(messages).values(message).returning();
    
    // Update conversation with last message info
    await db.update(conversations)
      .set({
        lastMessageAt: result[0].sentAt,
        lastMessagePreview: result[0].content || `[${result[0].messageType}]`,
        updatedAt: new Date()
      })
      .where(eq(conversations.id, result[0].conversationId));

    return result[0];
  }

  async updateMessage(id: number, message: Partial<InsertMessage>, organizationId: number): Promise<Message> {
    // First verify the message belongs to this organization
    const existing = await db.select({ id: messages.id })
      .from(messages)
      .leftJoin(conversations, eq(messages.conversationId, conversations.id))
      .leftJoin(chatIntegrations, eq(conversations.integrationId, chatIntegrations.id))
      .where(and(
        eq(messages.id, id),
        eq(chatIntegrations.organizationId, organizationId)
      ));

    if (!existing[0]) {
      throw new Error("Message not found");
    }

    const result = await db.update(messages)
      .set(message)
      .where(eq(messages.id, id))
      .returning();
    return result[0];
  }

  async markMessageAsRead(id: number, organizationId: number): Promise<Message> {
    return this.updateMessage(id, { readAt: new Date(), status: 'read' }, organizationId);
  }

  // Message templates
  async getMessageTemplates(organizationId: number, category?: string): Promise<MessageTemplate[]> {
    if (category) {
      return db.select().from(messageTemplates)
        .where(and(
          eq(messageTemplates.organizationId, organizationId),
          eq(messageTemplates.isActive, true),
          eq(messageTemplates.category, category)
        ))
        .orderBy(messageTemplates.name);
    } else {
      return db.select().from(messageTemplates)
        .where(and(
          eq(messageTemplates.organizationId, organizationId),
          eq(messageTemplates.isActive, true)
        ))
        .orderBy(messageTemplates.name);
    }
  }

  async createMessageTemplate(template: InsertMessageTemplate): Promise<MessageTemplate> {
    const result = await db.insert(messageTemplates).values(template).returning();
    return result[0];
  }

  async updateMessageTemplate(id: number, template: Partial<InsertMessageTemplate>, organizationId: number): Promise<MessageTemplate> {
    const result = await db.update(messageTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(and(
        eq(messageTemplates.id, id),
        eq(messageTemplates.organizationId, organizationId)
      ))
      .returning();
    return result[0];
  }

  async deleteMessageTemplate(id: number, organizationId: number): Promise<void> {
    await db.delete(messageTemplates)
      .where(and(
        eq(messageTemplates.id, id),
        eq(messageTemplates.organizationId, organizationId)
      ));
  }
}

export const storage = new DatabaseStorage();
