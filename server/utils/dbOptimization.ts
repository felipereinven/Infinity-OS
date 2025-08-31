import { db } from "../db";

/**
 * Database optimization utilities
 * These functions help optimize database performance and data integrity
 */

// Create indexes for better query performance with timeout
export async function createOptimalIndexes(timeoutMs: number = 30000) {
  return new Promise<void>(async (resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Index creation timeout'));
    }, timeoutMs);

    try {
      console.log("Creating optimal database indexes...");
      
      // Create indexes for frequently queried columns
      await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
        CREATE INDEX IF NOT EXISTS idx_clients_phone ON clients(phone);
        CREATE INDEX IF NOT EXISTS idx_clients_created_at ON clients(created_at);
        
        CREATE INDEX IF NOT EXISTS idx_sales_client_id ON sales(client_id);
        CREATE INDEX IF NOT EXISTS idx_sales_user_id ON sales(sales_user_id);
        CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);
        CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
        
        CREATE INDEX IF NOT EXISTS idx_payments_sale_id ON payments(sale_id);
        CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments(payment_date);
        CREATE INDEX IF NOT EXISTS idx_payments_method ON payments(payment_method);
        
        CREATE INDEX IF NOT EXISTS idx_documents_client_id ON documents(client_id);
        CREATE INDEX IF NOT EXISTS idx_documents_sale_id ON documents(sale_id);
        CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(document_type);
        
        CREATE INDEX IF NOT EXISTS idx_reminders_client_id ON reminders(client_id);
        CREATE INDEX IF NOT EXISTS idx_reminders_sale_id ON reminders(sale_id);
        CREATE INDEX IF NOT EXISTS idx_reminders_due_date ON reminders(reminder_date);
        CREATE INDEX IF NOT EXISTS idx_reminders_completed ON reminders(is_completed);
        
        CREATE INDEX IF NOT EXISTS idx_sales_targets_user_id ON sales_targets(user_id);
        CREATE INDEX IF NOT EXISTS idx_sales_targets_period ON sales_targets(target_period, year, month);
        
        CREATE INDEX IF NOT EXISTS idx_sales_achievements_user_id ON sales_achievements(user_id);
        CREATE INDEX IF NOT EXISTS idx_sales_achievements_period ON sales_achievements(period, year, month);
        
        CREATE INDEX IF NOT EXISTS idx_sales_commissions_user_id ON sales_commissions(user_id);
        CREATE INDEX IF NOT EXISTS idx_sales_commissions_sale_id ON sales_commissions(sale_id);
        
        CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON activity_logs(entity, entity_id);
        CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at);
        
        CREATE INDEX IF NOT EXISTS idx_payment_plans_sale_id ON payment_plans(sale_id);
        CREATE INDEX IF NOT EXISTS idx_payment_plans_due_date ON payment_plans(due_date);
        CREATE INDEX IF NOT EXISTS idx_payment_plans_paid ON payment_plans(is_paid);
        
        CREATE INDEX IF NOT EXISTS idx_itineraries_sale_id ON itineraries(sale_id);
        CREATE INDEX IF NOT EXISTS idx_itineraries_dates ON itineraries(start_date, end_date);
      `);
      
      clearTimeout(timeout);
      console.log("✓ Database indexes created successfully");
      resolve();
    } catch (error) {
      clearTimeout(timeout);
      console.error("Error creating database indexes:", error);
      reject(error);
    }
  });
}

// Optimize database settings with timeout
export async function optimizeDatabaseSettings(timeoutMs: number = 15000) {
  return new Promise<void>(async (resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Database optimization timeout'));
    }, timeoutMs);

    try {
      console.log("Optimizing database settings...");
      
      // Enable query plan optimization
      await db.execute("ANALYZE;");
      
      clearTimeout(timeout);
      console.log("✓ Database optimization completed");
      resolve();
    } catch (error) {
      clearTimeout(timeout);
      console.error("Error optimizing database:", error);
      reject(error);
    }
  });
}

// Clean up old data to improve performance
export async function cleanupOldData() {
  try {
    console.log("Cleaning up old data...");
    
    // Clean up old activity logs (keep last 6 months)
    await db.execute(`
      DELETE FROM activity_logs 
      WHERE created_at < NOW() - INTERVAL '6 months';
    `);
    
    // Clean up completed reminders older than 3 months
    await db.execute(`
      DELETE FROM reminders 
      WHERE completed = true 
      AND created_at < NOW() - INTERVAL '3 months';
    `);
    
    console.log("✓ Old data cleanup completed");
  } catch (error) {
    console.error("Error cleaning up old data:", error);
  }
}

// Validate data integrity with timeout
export async function validateDataIntegrity(timeoutMs: number = 15000) {
  return new Promise<void>(async (resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Data integrity validation timeout'));
    }, timeoutMs);

    try {
      console.log("Validating data integrity...");
      
      // Check for orphaned records
      const orphanedSales = await db.execute(`
        SELECT COUNT(*) as count 
        FROM sales s 
        LEFT JOIN clients c ON s.client_id = c.id 
        WHERE c.id IS NULL;
      `);
      
      const orphanedPayments = await db.execute(`
        SELECT COUNT(*) as count 
        FROM payments p 
        LEFT JOIN sales s ON p.sale_id = s.id 
        WHERE s.id IS NULL;
      `);
      
      const orphanedDocuments = await db.execute(`
        SELECT COUNT(*) as count 
        FROM documents d 
        LEFT JOIN clients c ON d.client_id = c.id 
        LEFT JOIN sales s ON d.sale_id = s.id 
        WHERE d.client_id IS NOT NULL AND c.id IS NULL 
        OR d.sale_id IS NOT NULL AND s.id IS NULL;
      `);
      
      clearTimeout(timeout);
      console.log("✓ Data integrity validation completed");
      console.log(`  - Orphaned sales: ${orphanedSales.rows[0]?.count || 0}`);
      console.log(`  - Orphaned payments: ${orphanedPayments.rows[0]?.count || 0}`);
      console.log(`  - Orphaned documents: ${orphanedDocuments.rows[0]?.count || 0}`);
      
      resolve();
    } catch (error) {
      clearTimeout(timeout);
      console.error("Error validating data integrity:", error);
      reject(error);
    }
  });
}

// Initialize all optimizations with timeout handling
export async function initializeOptimizations(timeoutMs: number = 60000) {
  return new Promise<void>(async (resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Database initialization timeout'));
    }, timeoutMs);

    try {
      await createOptimalIndexes(20000); // 20 second timeout for indexes
      await optimizeDatabaseSettings(10000); // 10 second timeout for settings
      await validateDataIntegrity(15000); // 15 second timeout for validation
      
      clearTimeout(timeout);
      resolve();
    } catch (error) {
      clearTimeout(timeout);
      reject(error);
    }
  });
}