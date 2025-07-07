import { db } from "../db";
import fs from "fs";
import path from "path";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

/**
 * Automated backup system for data protection
 */

// Create backups directory
const backupsDir = path.join(process.cwd(), "backups");
if (!fs.existsSync(backupsDir)) {
  fs.mkdirSync(backupsDir, { recursive: true });
}

export async function createDatabaseBackup(): Promise<string> {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(backupsDir, `infinity_travelOS_backup_${timestamp}.sql`);
    
    console.log("Creating database backup...");
    
    // Use pg_dump to create backup
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL not found");
    }
    
    const command = `pg_dump "${databaseUrl}" > "${backupFile}"`;
    await execAsync(command);
    
    console.log(`✓ Database backup created: ${backupFile}`);
    return backupFile;
  } catch (error) {
    console.error("Error creating database backup:", error);
    throw error;
  }
}

export async function cleanupOldBackups(keepDays: number = 7): Promise<void> {
  try {
    console.log(`Cleaning up backups older than ${keepDays} days...`);
    
    const files = fs.readdirSync(backupsDir);
    const now = new Date();
    
    let deletedCount = 0;
    
    for (const file of files) {
      if (file.endsWith('.sql')) {
        const filePath = path.join(backupsDir, file);
        const stats = fs.statSync(filePath);
        const daysDiff = (now.getTime() - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);
        
        if (daysDiff > keepDays) {
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      }
    }
    
    console.log(`✓ Cleaned up ${deletedCount} old backup files`);
  } catch (error) {
    console.error("Error cleaning up old backups:", error);
  }
}

export async function scheduleAutomaticBackups(): Promise<void> {
  // Create backup every 6 hours
  setInterval(async () => {
    try {
      await createDatabaseBackup();
      await cleanupOldBackups();
    } catch (error) {
      console.error("Scheduled backup failed:", error);
    }
  }, 6 * 60 * 60 * 1000); // 6 hours in milliseconds
  
  console.log("✓ Automatic backup scheduling initialized (every 6 hours)");
}

export async function exportTableData(tableName: string): Promise<any[]> {
  try {
    const result = await db.execute(`SELECT * FROM ${tableName};`);
    return result.rows;
  } catch (error) {
    console.error(`Error exporting table ${tableName}:`, error);
    return [];
  }
}

export async function createDataExport(): Promise<string> {
  try {
    console.log("Creating data export...");
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const exportFile = path.join(backupsDir, `infinity_travelOS_export_${timestamp}.json`);
    
    const exportData = {
      exportDate: new Date().toISOString(),
      version: "1.0",
      data: {
        users: await exportTableData('users'),
        clients: await exportTableData('clients'),
        products: await exportTableData('products'),
        sales: await exportTableData('sales'),
        payments: await exportTableData('payments'),
        documents: await exportTableData('documents'),
        reminders: await exportTableData('reminders'),
        sales_targets: await exportTableData('sales_targets'),
        sales_achievements: await exportTableData('sales_achievements'),
        sales_commissions: await exportTableData('sales_commissions'),
      }
    };
    
    fs.writeFileSync(exportFile, JSON.stringify(exportData, null, 2));
    
    console.log(`✓ Data export created: ${exportFile}`);
    return exportFile;
  } catch (error) {
    console.error("Error creating data export:", error);
    throw error;
  }
}