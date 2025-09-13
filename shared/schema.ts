import { pgTable, text, serial, integer, boolean, timestamp, decimal, jsonb, varchar, uuid, uniqueIndex, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table for authentication and roles
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  organizationName: text("organization_name"), // Nombre de la agencia/organización
  avatar: text("avatar"), // URL del avatar del usuario
  role: text("role").notNull().default("sales"), // super_admin, admin, sales, accounting, customer_service
  isActive: boolean("is_active").notNull().default(true),
  tfaEnabled: boolean("tfa_enabled").notNull().default(false),
  tfaSecret: text("tfa_secret"),
  tfaBackupCodes: text("tfa_backup_codes").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// TFA Trusted Devices table for "Remember Me" functionality
export const tfaTrustedDevices = pgTable("tfa_trusted_devices", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  deviceFingerprint: text("device_fingerprint").notNull(),
  deviceName: text("device_name").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

// Clients table
export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  document: text("document"),
  documentType: text("document_type"), // passport, id, etc
  address: text("address"),
  city: text("city"),
  country: text("country"),
  dateOfBirth: timestamp("date_of_birth"),
  preferences: jsonb("preferences"), // travel preferences as JSON
  socialMedia: jsonb("social_media"), // social media contacts
  notes: text("notes"),
  assignedUserId: integer("assigned_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Products/Services table
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // tour, flight, hotel, package
  description: text("description"),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }),

  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Sales table
export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clients.id),
  productId: integer("product_id").references(() => products.id),
  productName: text("product_name").notNull(), // in case product is deleted
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  paidAmount: decimal("paid_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  status: text("status").notNull().default("pending"), // pending, paid, cancelled, in_process
  saleDate: timestamp("sale_date").defaultNow(),
  travelDate: timestamp("travel_date"),
  notes: text("notes"),
  salesUserId: integer("sales_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payments table
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull().references(() => sales.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: text("payment_method"), // cash, card, transfer, etc
  paymentDate: timestamp("payment_date").defaultNow(),
  reference: text("reference"), // payment reference number
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Payment plans table
export const paymentPlans = pgTable("payment_plans", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull().references(() => sales.id),
  installmentNumber: integer("installment_number").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  dueDate: timestamp("due_date").notNull(),
  isPaid: boolean("is_paid").notNull().default(false),
  paidDate: timestamp("paid_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Itineraries table
export const itineraries = pgTable("itineraries", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull().references(() => sales.id),
  title: text("title").notNull(),
  description: text("description"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  details: jsonb("details"), // detailed itinerary as JSON
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Documents table
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").references(() => clients.id),
  saleId: integer("sale_id").references(() => sales.id),
  fileName: text("file_name").notNull(),
  originalName: text("original_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  filePath: text("file_path").notNull(),
  documentType: text("document_type"), // receipt, invoice, ticket, passport, etc
  uploadedBy: integer("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Reminders table
export const reminders = pgTable("reminders", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").references(() => clients.id),
  saleId: integer("sale_id").references(() => sales.id),
  type: text("type").notNull(), // payment, travel, follow_up, check_in
  title: text("title").notNull(),
  description: text("description"),
  reminderDate: timestamp("reminder_date").notNull(),
  isCompleted: boolean("is_completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
  assignedUserId: integer("assigned_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Activity logs table
export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(), // client, sale, payment, etc
  entityId: integer("entity_id").notNull(),
  details: jsonb("details"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Sales targets table - metas de venta para asesores
export const salesTargets = pgTable("sales_targets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  targetPeriod: text("target_period").notNull(), // monthly, quarterly, yearly
  year: integer("year").notNull(),
  month: integer("month"), // null for quarterly/yearly targets
  quarter: integer("quarter"), // null for monthly/yearly targets
  targetAmount: decimal("target_amount", { precision: 12, scale: 2 }).notNull(),
  targetSalesCount: integer("target_sales_count"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Sales achievements table - logros reales de ventas
export const salesAchievements = pgTable("sales_achievements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  targetId: integer("target_id").references(() => salesTargets.id),
  period: text("period").notNull(), // monthly, quarterly, yearly
  year: integer("year").notNull(),
  month: integer("month"), // null for quarterly/yearly
  quarter: integer("quarter"), // null for monthly/yearly
  achievedAmount: decimal("achieved_amount", { precision: 12, scale: 2 }).notNull().default('0'),
  achievedSalesCount: integer("achieved_sales_count").notNull().default(0),
  completionPercentage: decimal("completion_percentage", { precision: 5, scale: 2 }),
  ranking: integer("ranking"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Sales commissions table - comisiones de ventas
export const salesCommissions = pgTable("sales_commissions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  saleId: integer("sale_id").references(() => sales.id).notNull(),
  commissionType: text("commission_type").notNull(), // fixed, percentage
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }), // percentage
  commissionAmount: decimal("commission_amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default('pending'), // pending, paid, cancelled
  paidAt: timestamp("paid_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  clients: many(clients),
  sales: many(sales),
  documents: many(documents),
  reminders: many(reminders),
  activityLogs: many(activityLogs),
  salesTargets: many(salesTargets),
  salesAchievements: many(salesAchievements),
  salesCommissions: many(salesCommissions),
  tfaTrustedDevices: many(tfaTrustedDevices),
}));

export const tfaTrustedDevicesRelations = relations(tfaTrustedDevices, ({ one }) => ({
  user: one(users, {
    fields: [tfaTrustedDevices.userId],
    references: [users.id],
  }),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  assignedUser: one(users, {
    fields: [clients.assignedUserId],
    references: [users.id],
  }),
  sales: many(sales),
  documents: many(documents),
  reminders: many(reminders),
}));

export const productsRelations = relations(products, ({ many }) => ({
  sales: many(sales),
}));

export const salesRelations = relations(sales, ({ one, many }) => ({
  client: one(clients, {
    fields: [sales.clientId],
    references: [clients.id],
  }),
  product: one(products, {
    fields: [sales.productId],
    references: [products.id],
  }),
  salesUser: one(users, {
    fields: [sales.salesUserId],
    references: [users.id],
  }),
  payments: many(payments),
  paymentPlans: many(paymentPlans),
  itineraries: many(itineraries),
  documents: many(documents),
  reminders: many(reminders),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  sale: one(sales, {
    fields: [payments.saleId],
    references: [sales.id],
  }),
}));

export const paymentPlansRelations = relations(paymentPlans, ({ one }) => ({
  sale: one(sales, {
    fields: [paymentPlans.saleId],
    references: [sales.id],
  }),
}));

export const itinerariesRelations = relations(itineraries, ({ one }) => ({
  sale: one(sales, {
    fields: [itineraries.saleId],
    references: [sales.id],
  }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  client: one(clients, {
    fields: [documents.clientId],
    references: [clients.id],
  }),
  sale: one(sales, {
    fields: [documents.saleId],
    references: [sales.id],
  }),
  uploadedByUser: one(users, {
    fields: [documents.uploadedBy],
    references: [users.id],
  }),
}));

export const remindersRelations = relations(reminders, ({ one }) => ({
  client: one(clients, {
    fields: [reminders.clientId],
    references: [clients.id],
  }),
  sale: one(sales, {
    fields: [reminders.saleId],
    references: [sales.id],
  }),
  assignedUser: one(users, {
    fields: [reminders.assignedUserId],
    references: [users.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));

export const salesTargetsRelations = relations(salesTargets, ({ one, many }) => ({
  user: one(users, {
    fields: [salesTargets.userId],
    references: [users.id],
  }),
  achievements: many(salesAchievements),
}));

export const salesAchievementsRelations = relations(salesAchievements, ({ one }) => ({
  user: one(users, {
    fields: [salesAchievements.userId],
    references: [users.id],
  }),
  target: one(salesTargets, {
    fields: [salesAchievements.targetId],
    references: [salesTargets.id],
  }),
}));

export const salesCommissionsRelations = relations(salesCommissions, ({ one }) => ({
  user: one(users, {
    fields: [salesCommissions.userId],
    references: [users.id],
  }),
  sale: one(sales, {
    fields: [salesCommissions.saleId],
    references: [sales.id],
  }),
}));

// Academy tables
export const academyCourses = pgTable("academy_courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  thumbnail: text("thumbnail"), // URL of course image
  category: text("category").notNull(), // tourism, sales, management, etc
  level: text("level").notNull().default("beginner"), // beginner, intermediate, advanced
  duration: integer("duration"), // duration in minutes
  price: decimal("price", { precision: 10, scale: 2 }).default("0.00"),
  isFeatured: boolean("is_featured").notNull().default(false),
  isPublished: boolean("is_published").notNull().default(false),
  instructorName: text("instructor_name"),
  instructorAvatar: text("instructor_avatar"),
  totalLessons: integer("total_lessons").default(0),
  totalStudents: integer("total_students").default(0),
  rating: decimal("rating", { precision: 3, scale: 2 }).default("0.00"),
  tags: text("tags").array(), // array of tags
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const academyLessons = pgTable("academy_lessons", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content"), // HTML content of the lesson
  videoUrl: text("video_url"), // URL to video content
  duration: integer("duration"), // duration in minutes
  order: integer("order").notNull().default(0), // lesson order within course
  isPreview: boolean("is_preview").notNull().default(false), // free preview lesson
  isPublished: boolean("is_published").notNull().default(false),
  resources: jsonb("resources"), // additional resources, downloads, etc
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const academyEnrollments = pgTable("academy_enrollments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  courseId: integer("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  enrolledAt: timestamp("enrolled_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  progress: decimal("progress", { precision: 5, scale: 2 }).default("0.00"), // percentage completed
  lastAccessedAt: timestamp("last_accessed_at"),
  certificateIssued: boolean("certificate_issued").notNull().default(false),
});

export const academyLessonProgress = pgTable("academy_lesson_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  lessonId: integer("lesson_id").references(() => academyLessons.id, { onDelete: "cascade" }).notNull(),
  courseId: integer("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  isCompleted: boolean("is_completed").notNull().default(false),
  watchTime: integer("watch_time").default(0), // time watched in seconds
  completedAt: timestamp("completed_at"),
  lastAccessedAt: timestamp("last_accessed_at").defaultNow(),
});

export const academyExams = pgTable("academy_exams", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  questions: jsonb("questions"), // Array of questions with options and correct answers
  passingScore: integer("passing_score").notNull().default(70), // minimum score to pass
  timeLimit: integer("time_limit").default(60), // time limit in minutes
  isPublished: boolean("is_published").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const academyExamAttempts = pgTable("academy_exam_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  examId: integer("exam_id").references(() => academyExams.id, { onDelete: "cascade" }).notNull(),
  courseId: integer("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  score: integer("score").notNull(), // score obtained
  answers: jsonb("answers"), // user's answers
  isPassed: boolean("is_passed").notNull().default(false),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  timeSpent: integer("time_spent"), // time spent in seconds
});

export const academyCertificates = pgTable("academy_certificates", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  courseId: integer("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  certificateNumber: text("certificate_number").notNull().unique(),
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
  validUntil: timestamp("valid_until"), // for certificates with expiration
  finalScore: integer("final_score"), // final course score
  certificateUrl: text("certificate_url"), // URL to generated certificate PDF
  isRevoked: boolean("is_revoked").notNull().default(false),
});

// Academy Relations
export const academyCoursesRelations = relations(academyCourses, ({ many }) => ({
  lessons: many(academyLessons),
  enrollments: many(academyEnrollments),
  exams: many(academyExams),
  certificates: many(academyCertificates),
}));

export const academyLessonsRelations = relations(academyLessons, ({ one, many }) => ({
  course: one(academyCourses, {
    fields: [academyLessons.courseId],
    references: [academyCourses.id],
  }),
  progress: many(academyLessonProgress),
}));

export const academyEnrollmentsRelations = relations(academyEnrollments, ({ one }) => ({
  user: one(users, {
    fields: [academyEnrollments.userId],
    references: [users.id],
  }),
  course: one(academyCourses, {
    fields: [academyEnrollments.courseId],
    references: [academyCourses.id],
  }),
}));

export const academyLessonProgressRelations = relations(academyLessonProgress, ({ one }) => ({
  user: one(users, {
    fields: [academyLessonProgress.userId],
    references: [users.id],
  }),
  lesson: one(academyLessons, {
    fields: [academyLessonProgress.lessonId],
    references: [academyLessons.id],
  }),
  course: one(academyCourses, {
    fields: [academyLessonProgress.courseId],
    references: [academyCourses.id],
  }),
}));

export const academyExamsRelations = relations(academyExams, ({ one, many }) => ({
  course: one(academyCourses, {
    fields: [academyExams.courseId],
    references: [academyCourses.id],
  }),
  attempts: many(academyExamAttempts),
}));

export const academyExamAttemptsRelations = relations(academyExamAttempts, ({ one }) => ({
  user: one(users, {
    fields: [academyExamAttempts.userId],
    references: [users.id],
  }),
  exam: one(academyExams, {
    fields: [academyExamAttempts.examId],
    references: [academyExams.id],
  }),
  course: one(academyCourses, {
    fields: [academyExamAttempts.courseId],
    references: [academyCourses.id],
  }),
}));

export const academyCertificatesRelations = relations(academyCertificates, ({ one }) => ({
  user: one(users, {
    fields: [academyCertificates.userId],
    references: [users.id],
  }),
  course: one(academyCourses, {
    fields: [academyCertificates.courseId],
    references: [academyCourses.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export const insertSaleSchema = createInsertSchema(sales).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
});

export const insertPaymentPlanSchema = createInsertSchema(paymentPlans).omit({
  id: true,
  createdAt: true,
});

export const insertItinerarySchema = createInsertSchema(itineraries).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
});

export const insertReminderSchema = createInsertSchema(reminders).omit({
  id: true,
  createdAt: true,
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  createdAt: true,
});

export const insertSalesTargetSchema = createInsertSchema(salesTargets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSalesAchievementSchema = createInsertSchema(salesAchievements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSalesCommissionSchema = createInsertSchema(salesCommissions).omit({
  id: true,
  createdAt: true,
});

export const insertTfaTrustedDeviceSchema = createInsertSchema(tfaTrustedDevices).omit({
  id: true,
  createdAt: true,
});

// Academy Insert Schemas
export const insertAcademyCourseSchema = createInsertSchema(academyCourses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  totalLessons: true,
  totalStudents: true,
});

export const insertAcademyLessonSchema = createInsertSchema(academyLessons).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAcademyEnrollmentSchema = createInsertSchema(academyEnrollments).omit({
  id: true,
  enrolledAt: true,
});

export const insertAcademyLessonProgressSchema = createInsertSchema(academyLessonProgress).omit({
  id: true,
  lastAccessedAt: true,
});

export const insertAcademyExamSchema = createInsertSchema(academyExams).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAcademyExamAttemptSchema = createInsertSchema(academyExamAttempts).omit({
  id: true,
  startedAt: true,
});

export const insertAcademyCertificateSchema = createInsertSchema(academyCertificates).omit({
  id: true,
  issuedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type TfaTrustedDevice = typeof tfaTrustedDevices.$inferSelect;
export type InsertTfaTrustedDevice = z.infer<typeof insertTfaTrustedDeviceSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Sale = typeof sales.$inferSelect;
export type InsertSale = z.infer<typeof insertSaleSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type PaymentPlan = typeof paymentPlans.$inferSelect;
export type InsertPaymentPlan = z.infer<typeof insertPaymentPlanSchema>;
export type Itinerary = typeof itineraries.$inferSelect;
export type InsertItinerary = z.infer<typeof insertItinerarySchema>;
export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Reminder = typeof reminders.$inferSelect;
export type InsertReminder = z.infer<typeof insertReminderSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type SalesTarget = typeof salesTargets.$inferSelect;
export type InsertSalesTarget = z.infer<typeof insertSalesTargetSchema>;
export type SalesAchievement = typeof salesAchievements.$inferSelect;
export type InsertSalesAchievement = z.infer<typeof insertSalesAchievementSchema>;
export type SalesCommission = typeof salesCommissions.$inferSelect;
export type InsertSalesCommission = z.infer<typeof insertSalesCommissionSchema>;

// Academy Types
export type AcademyCourse = typeof academyCourses.$inferSelect;
export type InsertAcademyCourse = z.infer<typeof insertAcademyCourseSchema>;
export type AcademyLesson = typeof academyLessons.$inferSelect;
export type InsertAcademyLesson = z.infer<typeof insertAcademyLessonSchema>;
export type AcademyEnrollment = typeof academyEnrollments.$inferSelect;
export type InsertAcademyEnrollment = z.infer<typeof insertAcademyEnrollmentSchema>;
export type AcademyLessonProgress = typeof academyLessonProgress.$inferSelect;
export type InsertAcademyLessonProgress = z.infer<typeof insertAcademyLessonProgressSchema>;
export type AcademyExam = typeof academyExams.$inferSelect;
export type InsertAcademyExam = z.infer<typeof insertAcademyExamSchema>;
export type AcademyExamAttempt = typeof academyExamAttempts.$inferSelect;
export type InsertAcademyExamAttempt = z.infer<typeof insertAcademyExamAttemptSchema>;
export type AcademyCertificate = typeof academyCertificates.$inferSelect;
export type InsertAcademyCertificate = z.infer<typeof insertAcademyCertificateSchema>;

// ================================
// CRM & LEAD MANAGEMENT SYSTEM
// ================================

// Pipeline stages/states for lead management
export const pipelineStages = pgTable("pipeline_stages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // prospecto, conversación, cotización, negociación, venta ganada, venta perdida, seguimiento
  position: integer("position").notNull(), // order in pipeline
  color: text("color"), // hex color for UI
  isActive: boolean("is_active").notNull().default(true),
  organizationId: integer("organization_id").references(() => users.id), // admin user who owns this stage
  createdAt: timestamp("created_at").defaultNow(),
});

// Leads table for CRM pipeline
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  company: text("company"),
  
  // Lead details
  source: text("source"), // whatsapp, instagram, facebook, tiktok, website, referral, etc.
  interest: text("interest"), // what they're interested in
  budget: decimal("budget", { precision: 10, scale: 2 }),
  travelDate: timestamp("travel_date"),
  destination: text("destination"),
  notes: text("notes"),
  
  // Pipeline management
  stageId: integer("stage_id").references(() => pipelineStages.id).notNull(),
  assignedUserId: integer("assigned_user_id").references(() => users.id).notNull(),
  priority: text("priority").default("medium"), // high, medium, low
  score: integer("score").default(0), // lead scoring 0-100
  
  // Conversion tracking
  convertedToClientId: integer("converted_to_client_id").references(() => clients.id),
  convertedToSaleId: integer("converted_to_sale_id").references(() => sales.id),
  convertedAt: timestamp("converted_at"),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  lastContactAt: timestamp("last_contact_at"),
});

// Chat platforms integration
export const chatPlatforms = pgTable("chat_platforms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // whatsapp, instagram, facebook, tiktok
  displayName: text("display_name").notNull(),
  icon: text("icon"), // icon identifier
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Agency chat integrations
export const chatIntegrations = pgTable("chat_integrations", {
  id: serial("id").primaryKey(),
  agencyUserId: integer("agency_user_id").references(() => users.id).notNull(), // admin user
  platformId: integer("platform_id").references(() => chatPlatforms.id).notNull(),
  
  // Platform credentials/config
  accessToken: text("access_token"), // encrypted
  refreshToken: text("refresh_token"), // encrypted
  phoneNumber: text("phone_number"), // E.164 format for display/routing
  pageId: text("page_id"), // for Facebook/Instagram
  businessAccountId: text("business_account_id"),
  
  // WhatsApp Cloud API specific fields
  phoneNumberId: text("phone_number_id"), // WhatsApp Cloud API phone number ID
  appId: text("app_id"), // Meta App ID
  appSecret: text("app_secret"), // Meta App Secret (ENCRYPTED)
  verifyToken: text("verify_token"), // Webhook verification token
  tokenExpiresAt: timestamp("token_expires_at"), // When access token expires
  
  // Connection method type
  connectionType: text("connection_type").default("cloud_api"), // cloud_api, web_qr
  
  // WhatsApp Web specific fields
  webSessionData: text("web_session_data"), // Serialized session data for WhatsApp Web
  
  // Integration settings
  isActive: boolean("is_active").notNull().default(true),
  autoAssignTo: integer("auto_assign_to").references(() => users.id), // auto-assign chats to this user
  
  // Status
  lastSyncAt: timestamp("last_sync_at"),
  syncStatus: text("sync_status").default("pending"), // pending, connected, error
  errorMessage: text("error_message"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // CRITICAL: Multi-tenant safety constraint
  // Prevents duplicate WhatsApp phone numbers per organization/platform
  multiTenantSafetyIdx: uniqueIndex("chat_integrations_agency_platform_phone_unique_idx")
    .on(table.agencyUserId, table.platformId, table.phoneNumberId),
  
  // Performance indices for fast lookups
  agencyUserIdIdx: index("chat_integrations_agency_user_id_idx").on(table.agencyUserId),
  platformIdIdx: index("chat_integrations_platform_id_idx").on(table.platformId),
}));

// Unified conversations from all platforms
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id),
  clientId: integer("client_id").references(() => clients.id), // if converted
  
  // Chat details
  platformId: integer("platform_id").references(() => chatPlatforms.id).notNull(),
  integrationId: integer("integration_id").references(() => chatIntegrations.id).notNull(),
  externalId: text("external_id").notNull(), // ID from the platform
  waContactId: text("wa_contact_id"), // WhatsApp contact ID for routing
  
  // Participants
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  customerEmail: text("customer_email"),
  customerAvatarUrl: text("customer_avatar_url"), // Profile picture URL
  assignedUserId: integer("assigned_user_id").references(() => users.id),
  
  // Conversation status
  status: text("status").default("open"), // open, closed, pending
  priority: text("priority").default("normal"), // urgent, high, normal, low
  tags: jsonb("tags"), // array of tags
  
  // Last activity
  lastMessageAt: timestamp("last_message_at"),
  lastMessagePreview: text("last_message_preview"),
  unreadCount: integer("unread_count").default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Messages within conversations
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").references(() => conversations.id).notNull(),
  integrationId: integer("integration_id").references(() => chatIntegrations.id).notNull(), // Direct reference for constraints
  
  // Message details
  externalId: text("external_id"), // ID from the platform
  waMessageId: text("wa_message_id"), // WhatsApp message ID for idempotency
  type: text("type").notNull(), // text, image, video, audio, document, location
  content: text("content"), // message text
  mediaUrl: text("media_url"), // for media messages
  
  // Sender info
  isFromCustomer: boolean("is_from_customer").notNull(),
  senderName: text("sender_name"),
  userId: integer("user_id").references(() => users.id), // if sent by agent
  
  // Message status
  isRead: boolean("is_read").default(false),
  deliveredAt: timestamp("delivered_at"),
  readAt: timestamp("read_at"),
  
  // AI integration
  sentimentScore: decimal("sentiment_score", { precision: 3, scale: 2 }), // -1 to 1
  aiSuggestions: jsonb("ai_suggestions"), // AI-powered reply suggestions
  
  createdAt: timestamp("created_at").defaultNow(),
  
  // Metadata from platform
  metadata: jsonb("metadata"),
}, (table) => ({
  // CRITICAL: WhatsApp Cloud API idempotency constraint
  // Prevents duplicate messages from WhatsApp webhook retries
  whatsappIdempotencyIdx: uniqueIndex("messages_integration_wa_message_unique_idx")
    .on(table.integrationId, table.waMessageId),
  
  // Performance index for fast message routing
  integrationIdIdx: index("messages_integration_id_idx").on(table.integrationId),
}));

// Quick reply templates
export const quickReplies = pgTable("quick_replies", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => users.id).notNull(),
  
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category"), // greeting, pricing, booking, support
  language: text("language").default("es"),
  
  // Usage tracking
  useCount: integer("use_count").default(0),
  
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat automation rules
export const chatAutomationRules = pgTable("chat_automation_rules", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => users.id).notNull(),
  
  name: text("name").notNull(),
  description: text("description"),
  
  // Triggers
  triggerType: text("trigger_type").notNull(), // keyword, first_message, business_hours, etc.
  triggerCondition: jsonb("trigger_condition"), // detailed trigger config
  
  // Actions
  actionType: text("action_type").notNull(), // auto_reply, assign_agent, create_lead, tag
  actionData: jsonb("action_data"), // detailed action config
  
  isActive: boolean("is_active").default(true),
  priority: integer("priority").default(1),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ================================
// CRM SCHEMA VALIDATIONS
// ================================

// Pipeline stages
export const insertPipelineStageSchema = createInsertSchema(pipelineStages).omit({
  id: true,
  createdAt: true,
});

// Leads
export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Chat platforms
export const insertChatPlatformSchema = createInsertSchema(chatPlatforms).omit({
  id: true,
  createdAt: true,
});

// Chat integrations
export const insertChatIntegrationSchema = createInsertSchema(chatIntegrations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).refine((data) => {
  // CRITICAL: Conditional validation for WhatsApp Cloud API
  // When platform is WhatsApp (platformId), these fields are required
  if (data.platformId === 1) { // Assuming WhatsApp platform has ID 1
    if (!data.phoneNumberId) {
      return false;
    }
    if (!data.appId) {
      return false;
    }
    if (!data.appSecret) {
      return false;
    }
    // verifyToken is optional - can be auto-generated if not provided
  }
  return true;
}, {
  message: "WhatsApp integrations require phoneNumberId, appId, and appSecret",
  path: ["platformId"],
});

// Conversations
export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Messages
export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
}).refine((data) => {
  // CRITICAL: WhatsApp idempotency validation
  // For incoming WhatsApp messages, waMessageId should be present for deduplication
  if (data.isFromCustomer && data.type && data.waMessageId) {
    // Ensure waMessageId is not empty for WhatsApp messages
    return data.waMessageId.trim().length > 0;
  }
  return true;
}, {
  message: "WhatsApp messages from customers must have a valid waMessageId for idempotency",
  path: ["waMessageId"],
});

// Quick replies
export const insertQuickReplySchema = createInsertSchema(quickReplies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Automation rules
export const insertChatAutomationRuleSchema = createInsertSchema(chatAutomationRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// ================================
// CRM TYPES
// ================================

export type PipelineStage = typeof pipelineStages.$inferSelect;
export type InsertPipelineStage = z.infer<typeof insertPipelineStageSchema>;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type ChatPlatform = typeof chatPlatforms.$inferSelect;
export type InsertChatPlatform = z.infer<typeof insertChatPlatformSchema>;
export type ChatIntegration = typeof chatIntegrations.$inferSelect;
export type InsertChatIntegration = z.infer<typeof insertChatIntegrationSchema>;
export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type QuickReply = typeof quickReplies.$inferSelect;
export type InsertQuickReply = z.infer<typeof insertQuickReplySchema>;
export type ChatAutomationRule = typeof chatAutomationRules.$inferSelect;
export type InsertChatAutomationRule = z.infer<typeof insertChatAutomationRuleSchema>;
