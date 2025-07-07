import nodemailer from "nodemailer";

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.SMTP_USER || process.env.EMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.EMAIL_PASS,
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.EMAIL_FROM || "noreply@infinity-travelos.com",
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });
      return true;
    } catch (error) {
      console.error("Email sending error:", error);
      return false;
    }
  }

  async sendPaymentReminder(clientEmail: string, clientName: string, amount: string, dueDate: string): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Recordatorio de Pago</h2>
        <p>Estimado/a ${clientName},</p>
        <p>Le recordamos que tiene un pago pendiente por <strong>$${amount}</strong> con vencimiento el <strong>${dueDate}</strong>.</p>
        <p>Por favor, póngase en contacto con nosotros para coordinar el pago.</p>
        <p>Gracias por confiar en nuestros servicios.</p>
        <p>Atentamente,<br>Equipo de Infinity TravelOS</p>
      </div>
    `;

    return await this.sendEmail({
      to: clientEmail,
      subject: "Recordatorio de Pago - Infinity TravelOS",
      html,
      text: `Estimado/a ${clientName}, le recordamos que tiene un pago pendiente por $${amount} con vencimiento el ${dueDate}.`,
    });
  }

  async sendTravelReminder(clientEmail: string, clientName: string, destination: string, travelDate: string): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">¡Su viaje se acerca!</h2>
        <p>Estimado/a ${clientName},</p>
        <p>Le recordamos que su viaje a <strong>${destination}</strong> está programado para el <strong>${travelDate}</strong>.</p>
        <p>No olvide:</p>
        <ul>
          <li>Verificar la documentación requerida</li>
          <li>Realizar el check-in con anticipación</li>
          <li>Llevar los documentos de viaje</li>
        </ul>
        <p>¡Que tengan un excelente viaje!</p>
        <p>Atentamente,<br>Equipo de Infinity TravelOS</p>
      </div>
    `;

    return await this.sendEmail({
      to: clientEmail,
      subject: "Recordatorio de Viaje - Infinity TravelOS",
      html,
      text: `Estimado/a ${clientName}, le recordamos que su viaje a ${destination} está programado para el ${travelDate}.`,
    });
  }
}

export const emailService = new EmailService();
