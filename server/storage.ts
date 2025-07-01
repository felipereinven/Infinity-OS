import {
  users, clients, products, sales, payments, paymentPlans, itineraries, documents, reminders, activityLogs,
  salesTargets, salesAchievements, salesCommissions,
  type User, type InsertUser, type Client, type InsertClient, type Product, type InsertProduct,
  type Sale, type InsertSale, type Payment, type InsertPayment, type PaymentPlan, type InsertPaymentPlan,
  type Itinerary, type InsertItinerary, type Document, type InsertDocument, type Reminder, type InsertReminder,
  type ActivityLog, type InsertActivityLog, type SalesTarget, type InsertSalesTarget,
  type SalesAchievement, type InsertSalesAchievement, type SalesCommission, type InsertSalesCommission
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, gte, lte, sum, count, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  
  // Clients
  getClients(limit?: number): Promise<Client[]>;
  getClient(id: number): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: number, client: Partial<InsertClient>): Promise<Client>;
  deleteClient(id: number): Promise<void>;
  searchClients(query: string): Promise<Client[]>;
  
  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;
  
  // Sales
  getSales(limit?: number): Promise<(Sale & { client: Client; product?: Product })[]>;
  getSale(id: number): Promise<(Sale & { client: Client; product?: Product; payments: Payment[] }) | undefined>;
  createSale(sale: InsertSale): Promise<Sale>;
  updateSale(id: number, sale: Partial<InsertSale>): Promise<Sale>;
  getSalesByClient(clientId: number): Promise<Sale[]>;
  getSalesStats(): Promise<{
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
  getItineraries(saleId?: number): Promise<Itinerary[]>;
  createItinerary(itinerary: InsertItinerary): Promise<Itinerary>;
  updateItinerary(id: number, itinerary: Partial<InsertItinerary>): Promise<Itinerary>;
  
  // Documents
  getDocuments(clientId?: number, saleId?: number): Promise<Document[]>;
  createDocument(document: InsertDocument): Promise<Document>;
  deleteDocument(id: number): Promise<void>;
  
  // Reminders
  getReminders(limit?: number): Promise<(Reminder & { client?: Client; sale?: Sale })[]>;
  getUpcomingReminders(): Promise<(Reminder & { client?: Client; sale?: Sale })[]>;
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
  getSalesTargets(userId?: number): Promise<(SalesTarget & { user: User })[]>;
  getSalesTarget(id: number): Promise<(SalesTarget & { user: User }) | undefined>;
  createSalesTarget(target: InsertSalesTarget): Promise<SalesTarget>;
  updateSalesTarget(id: number, target: Partial<InsertSalesTarget>): Promise<SalesTarget>;
  deleteSalesTarget(id: number): Promise<void>;

  // Sales Achievements - Logros de venta
  getSalesAchievements(userId?: number): Promise<(SalesAchievement & { user: User })[]>;
  createSalesAchievement(achievement: InsertSalesAchievement): Promise<SalesAchievement>;
  updateSalesAchievement(id: number, achievement: Partial<InsertSalesAchievement>): Promise<SalesAchievement>;

  // Sales Commissions - Comisiones
  getSalesCommissions(userId?: number): Promise<(SalesCommission & { user: User; sale: Sale })[]>;
  createSalesCommission(commission: InsertSalesCommission): Promise<SalesCommission>;
  updateSalesCommission(id: number, commission: Partial<InsertSalesCommission>): Promise<SalesCommission>;

  // Sales Analytics - Ranking y estadísticas
  getSalesRanking(period: 'monthly' | 'quarterly' | 'yearly', year: number, month?: number, quarter?: number): Promise<{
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
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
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

  // Clients
  async getClients(limit = 50): Promise<Client[]> {
    return await db.select().from(clients).orderBy(desc(clients.createdAt)).limit(limit);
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

  async deleteClient(id: number): Promise<void> {
    await db.delete(clients).where(eq(clients.id, id));
  }

  async searchClients(query: string): Promise<Client[]> {
    return await db
      .select()
      .from(clients)
      .where(
        or(
          sql`${clients.firstName} ILIKE ${`%${query}%`}`,
          sql`${clients.lastName} ILIKE ${`%${query}%`}`,
          sql`${clients.email} ILIKE ${`%${query}%`}`,
          sql`${clients.phone} ILIKE ${`%${query}%`}`
        )
      );
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.isActive, true));
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product> {
    const [updatedProduct] = await db
      .update(products)
      .set(product)
      .where(eq(products.id, id))
      .returning();
    return updatedProduct;
  }

  // Sales
  async getSales(limit = 50): Promise<(Sale & { client: Client; product?: Product })[]> {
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
      .orderBy(desc(sales.createdAt))
      .limit(limit);
  }

  async getSale(id: number): Promise<(Sale & { client: Client; product?: Product; payments: Payment[] }) | undefined> {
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
      .where(eq(sales.id, id));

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

  async updateSale(id: number, sale: Partial<InsertSale>): Promise<Sale> {
    const [updatedSale] = await db
      .update(sales)
      .set({ ...sale, updatedAt: new Date() })
      .where(eq(sales.id, id))
      .returning();
    return updatedSale;
  }

  async getSalesByClient(clientId: number): Promise<Sale[]> {
    return await db.select().from(sales).where(eq(sales.clientId, clientId));
  }

  async getSalesStats(): Promise<{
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
      .from(sales);

    const [monthlyResult] = await db
      .select({ count: count() })
      .from(sales)
      .where(gte(sales.createdAt, monthStart));

    const [pendingResult] = await db
      .select({ total: sum(sql`${sales.totalAmount} - ${sales.paidAmount}`) })
      .from(sales)
      .where(sql`${sales.totalAmount} > ${sales.paidAmount}`);

    const [weeklyResult] = await db
      .select({ count: count() })
      .from(sales)
      .where(and(
        gte(sales.travelDate, weekStart),
        lte(sales.travelDate, now)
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
      .set({ paidAmount: totalPaid.total })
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
  async getItineraries(saleId?: number): Promise<Itinerary[]> {
    const query = db.select().from(itineraries);
    
    if (saleId) {
      return await query.where(eq(itineraries.saleId, saleId));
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
    let query = db.select().from(documents);
    
    if (clientId && saleId) {
      query = query.where(and(eq(documents.clientId, clientId), eq(documents.saleId, saleId)));
    } else if (clientId) {
      query = query.where(eq(documents.clientId, clientId));
    } else if (saleId) {
      query = query.where(eq(documents.saleId, saleId));
    }
    
    return await query.orderBy(desc(documents.createdAt));
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const [newDocument] = await db.insert(documents).values(document).returning();
    return newDocument;
  }

  async deleteDocument(id: number): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id));
  }

  // Reminders
  async getReminders(limit = 50): Promise<(Reminder & { client?: Client; sale?: Sale })[]> {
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
      .orderBy(reminders.reminderDate)
      .limit(limit);
  }

  async getUpcomingReminders(): Promise<(Reminder & { client?: Client; sale?: Sale })[]> {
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
          lte(reminders.reminderDate, nextWeek)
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
    let query = db.select().from(activityLogs);
    
    if (entityId && entity) {
      query = query.where(and(eq(activityLogs.entityId, entityId), eq(activityLogs.entity, entity)));
    }
    
    return await query.orderBy(desc(activityLogs.createdAt));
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
      recentSales: recentSalesResult,
      topProducts: topProductsResult.map(p => ({
        name: p.name,
        sales: p.sales,
        revenue: (Number(p.revenue) || 0).toFixed(2),
      })),
    };
  }

  // Sales Targets - Metas de venta
  async getSalesTargets(userId?: number): Promise<(SalesTarget & { user: User })[]> {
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

  async getSalesTarget(id: number): Promise<(SalesTarget & { user: User }) | undefined> {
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
  async getSalesAchievements(userId?: number): Promise<(SalesAchievement & { user: User })[]> {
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
  async getSalesCommissions(userId?: number): Promise<(SalesCommission & { user: User; sale: Sale })[]> {
    const query = db
      .select({
        id: salesCommissions.id,
        userId: salesCommissions.userId,
        saleId: salesCommissions.saleId,
        commissionRate: salesCommissions.commissionRate,
        commissionAmount: salesCommissions.commissionAmount,
        isPaid: salesCommissions.isPaid,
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
  async getSalesRanking(period: 'monthly' | 'quarterly' | 'yearly', year: number, month?: number, quarter?: number): Promise<{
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

    const result = await db
      .select({
        userId: salesAchievements.userId,
        user: users,
        targetAmount: salesAchievements.targetAmount,
        achievedAmount: salesAchievements.achievedAmount,
        completionPercentage: salesAchievements.completionPercentage,
        ranking: salesAchievements.ranking,
        salesCount: salesAchievements.salesCount,
      })
      .from(salesAchievements)
      .leftJoin(users, eq(salesAchievements.userId, users.id))
      .where(and(...conditions))
      .orderBy(salesAchievements.ranking);

    return result;
  }

  async getUserSalesStats(userId: number, year: number, month?: number): Promise<{
    targetAmount: string;
    achievedAmount: string;
    completionPercentage: string;
    ranking: number;
    salesCount: number;
    commissionsEarned: string;
  }> {
    // Obtener logros del usuario
    let achievementConditions = [eq(salesAchievements.userId, userId), eq(salesAchievements.year, year)];
    
    if (month) {
      achievementConditions.push(eq(salesAchievements.month, month));
      achievementConditions.push(eq(salesAchievements.period, 'monthly'));
    } else {
      achievementConditions.push(eq(salesAchievements.period, 'yearly'));
    }

    const [achievement] = await db
      .select()
      .from(salesAchievements)
      .where(and(...achievementConditions))
      .limit(1);

    // Obtener comisiones ganadas
    const commissionsResult = await db
      .select({
        total: sum(salesCommissions.commissionAmount),
      })
      .from(salesCommissions)
      .where(eq(salesCommissions.userId, userId));

    return {
      targetAmount: achievement?.targetAmount || "0.00",
      achievedAmount: achievement?.achievedAmount || "0.00", 
      completionPercentage: achievement?.completionPercentage || "0.00",
      ranking: achievement?.ranking || 0,
      salesCount: achievement?.salesCount || 0,
      commissionsEarned: (Number(commissionsResult[0]?.total) || 0).toFixed(2),
    };
  }

  async calculateSalesAchievements(year: number, month?: number): Promise<void> {
    // Obtener todos los usuarios
    const allUsers = await db.select().from(users);
    
    for (const user of allUsers) {
      // Calcular ventas del período
      let salesConditions = [eq(sales.salesUserId, user.id)];
      
      if (month) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);
        salesConditions.push(gte(sales.saleDate, startDate));
        salesConditions.push(lte(sales.saleDate, endDate));
      } else {
        const startDate = new Date(year, 0, 1);
        const endDate = new Date(year, 11, 31, 23, 59, 59);
        salesConditions.push(gte(sales.saleDate, startDate));
        salesConditions.push(lte(sales.saleDate, endDate));
      }

      const salesResult = await db
        .select({
          total: sum(sales.totalAmount),
          count: count(),
        })
        .from(sales)
        .where(and(...salesConditions));

      const achievedAmount = Number(salesResult[0]?.total) || 0;
      const salesCount = salesResult[0]?.count || 0;

      // Obtener meta del usuario para el período
      let targetConditions = [eq(salesTargets.userId, user.id), eq(salesTargets.year, year)];
      
      if (month) {
        targetConditions.push(eq(salesTargets.month, month));
        targetConditions.push(eq(salesTargets.period, 'monthly'));
      } else {
        targetConditions.push(eq(salesTargets.period, 'yearly'));
      }

      const [target] = await db
        .select()
        .from(salesTargets)
        .where(and(...targetConditions))
        .limit(1);

      const targetAmount = Number(target?.targetAmount) || 0;
      const completionPercentage = targetAmount > 0 ? (achievedAmount / targetAmount) * 100 : 0;

      // Crear o actualizar logro
      const existingAchievement = await db
        .select()
        .from(salesAchievements)
        .where(and(
          eq(salesAchievements.userId, user.id),
          eq(salesAchievements.year, year),
          month ? eq(salesAchievements.month, month) : eq(salesAchievements.period, 'yearly')
        ))
        .limit(1);

      const achievementData = {
        userId: user.id,
        period: month ? 'monthly' as const : 'yearly' as const,
        year,
        month,
        targetAmount: targetAmount.toFixed(2),
        achievedAmount: achievedAmount.toFixed(2),
        completionPercentage: completionPercentage.toFixed(2),
        salesCount,
        ranking: 0, // Se calculará después
      };

      if (existingAchievement.length > 0) {
        await db
          .update(salesAchievements)
          .set({ ...achievementData, updatedAt: new Date() })
          .where(eq(salesAchievements.id, existingAchievement[0].id));
      } else {
        await db.insert(salesAchievements).values(achievementData);
      }
    }

    // Calcular rankings ordenando por porcentaje de cumplimiento 
    let rankingConditions = [eq(salesAchievements.year, year)];
    
    if (month) {
      rankingConditions.push(eq(salesAchievements.month, month));
      rankingConditions.push(eq(salesAchievements.period, 'monthly'));
    } else {
      rankingConditions.push(eq(salesAchievements.period, 'yearly'));
    }

    const achievements = await db
      .select()
      .from(salesAchievements)
      .where(and(...rankingConditions))
      .orderBy(desc(sql`CAST(${salesAchievements.completionPercentage} AS DECIMAL)`));

    // Actualizar rankings
    for (let i = 0; i < achievements.length; i++) {
      await db
        .update(salesAchievements)
        .set({ ranking: i + 1, updatedAt: new Date() })
        .where(eq(salesAchievements.id, achievements[i].id));
    }
  }
}

export const storage = new DatabaseStorage();
