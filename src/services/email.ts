import { Resend } from 'resend';

const RESEND_API_KEY = process.env.RESEND_API_KEY || 'MOCK';
const resend = RESEND_API_KEY !== 'MOCK' && RESEND_API_KEY !== '' 
  ? new Resend(RESEND_API_KEY) 
  : null;

const GOOGLE_SCRIPT_URL = process.env.GOOGLE_SCRIPT_URL || '';

interface EmailPayload {
  to: string;
  patientName: string;
  pdfBuffer: Buffer;
  pdfFilename: string;
}

export async function sendReportEmail({
  to,
  patientName,
  pdfBuffer,
  pdfFilename,
}: EmailPayload): Promise<{ success: boolean; message: string }> {
  const subject = 'Your Diagnostic Report is Ready';
  
  // High-fidelity responsive HTML email template
  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Diagnostic Report Ready</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background-color: #f8fafc;
          margin: 0;
          padding: 0;
          color: #1e293b;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background-color: #ffffff;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
          border: 1px solid #e2e8f0;
        }
        .header {
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          padding: 32px;
          text-align: center;
        }
        .header h1 {
          color: #ffffff;
          margin: 0;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        .header p {
          color: #0d9488;
          margin: 4px 0 0 0;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1.5px;
        }
        .content {
          padding: 40px 32px;
        }
        .content h2 {
          font-size: 18px;
          color: #0f172a;
          margin-top: 0;
          font-weight: 700;
        }
        .content p {
          font-size: 14px;
          line-height: 1.6;
          color: #475569;
          margin-bottom: 20px;
        }
        .highlight-box {
          background-color: #f1f5f9;
          border-left: 4px solid #0d9488;
          padding: 16px;
          border-radius: 8px;
          margin: 24px 0;
        }
        .highlight-box p {
          margin: 0;
          font-size: 13px;
          color: #334155;
          font-weight: 600;
        }
        .footer {
          background-color: #f8fafc;
          padding: 24px 32px;
          text-align: center;
          border-top: 1px solid #e2e8f0;
        }
        .footer p {
          font-size: 11px;
          color: #94a3b8;
          margin: 4px 0;
          font-weight: 500;
        }
      </style>
    </head>
    <body>
      <div class="container">
        
        <!-- Header Branding -->
        <div class="header">
          <h1>VIJAYA CLINICAL LABORATORY</h1>
          <p>Verified Pathology Diagnostics</p>
        </div>

        <!-- Body Content -->
        <div class="content">
          <h2>Dear ${patientName},</h2>
          <p>Your diagnostic laboratory report from Vijaya Clinical Laboratory is ready.</p>
          <p>We have successfully compiled and verified your results. For your convenience, the official branded pathology report has been compiled as a secure PDF and is attached directly to this email.</p>
          
          <div class="highlight-box">
            <p>📎 Attached File: ${pdfFilename}</p>
          </div>

          <p>Please open the attached PDF report using any PDF reader to view detailed values, biological reference intervals, and certified pathologist signatures.</p>
          <p>If you have any clinical queries regarding these findings, please consult your referring doctor.</p>
          
          <p style="margin-top: 32px;">We wish you good health!</p>
          <p style="margin: 0; font-weight: 700; color: #0f172a;">Vijaya Clinical Laboratory Team</p>
          <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 500;">Associated LIS System Nodes</p>
        </div>

        <!-- Footer Branding -->
        <div class="footer">
          <p>This is an automated notification. Please do not reply directly to this email.</p>
          <p>Vijaya Clinical Lab, Bangalore, India • Powered by preven.care</p>
        </div>

      </div>
    </body>
    </html>
  `;

  // 0. Google Apps Script Web App Mode (Free database sync + Gmail delivery)
  if (GOOGLE_SCRIPT_URL) {
    try {
      console.log('Dispatching report email via Google Apps Script Web App...');
      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'report',
          name: patientName,
          email: to,
          pdfBase64: pdfBuffer.toString('base64'),
          pdfFilename,
          sampleId: pdfFilename.replace('report_', '').replace('.pdf', ''),
        }),
      });

      const data = await response.json();
      if (data.success) {
        return { 
          success: true, 
          message: `Report email successfully sent via Gmail & Google Sheet synced! Row: ${data.row}` 
        };
      } else {
        console.error('Google Script dispatch error:', data.error);
        return { success: false, message: `Google Script failed: ${data.error}` };
      }
    } catch (e: any) {
      console.error('Google Script dispatch exception:', e);
      // Fall through to other modes if Google Script connection fails
    }
  }

  // 1. Live Resend Client Mode
  if (resend) {
    try {
      const { data, error } = await resend.emails.send({
        from: 'Vijaya Lab <onboarding@resend.dev>', // Replace with your verified custom domain in production
        to: [to],
        subject,
        html: htmlBody,
        attachments: [
          {
            content: pdfBuffer,
            filename: pdfFilename,
          },
        ],
      });

      if (error) {
        console.error('Resend dispatch error:', error);
        return { success: false, message: `Resend failed: ${error.message}` };
      }

      return { success: true, message: `Report email successfully sent to ${to}!` };
    } catch (e: any) {
      console.error('Email dispatch exception:', e);
      return { success: false, message: `Email failed: ${e.message || e}` };
    }
  }

  // 2. Fallback Mock Sandbox Mode
  console.log('\n=================== MOCK EMAIL LOGS ===================');
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Attached PDF: ${pdfFilename} (${(pdfBuffer.length / 1024).toFixed(2)} KB)`);
  console.log('HTML Body preview:');
  console.log(htmlBody.substring(0, 500) + '... [truncated for logs]');
  console.log('=======================================================\n');

  return { 
    success: true, 
    message: `[MOCK SUCCESS] Email printed to server logs! Attached PDF: ${pdfFilename} (${(pdfBuffer.length / 1024).toFixed(2)} KB)` 
  };
}

interface WelcomeEmailPayload {
  to: string;
  patientName: string;
  patientPhone: string;
}

export async function sendWelcomeEmail({
  to,
  patientName,
  patientPhone,
}: WelcomeEmailPayload): Promise<{ success: boolean; message: string }> {
  const subject = 'Welcome to Vijaya Clinical Laboratory Portal';
  
  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Welcome to Vijaya Clinical Lab</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background-color: #f8fafc;
          margin: 0;
          padding: 0;
          color: #1e293b;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background-color: #ffffff;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
          border: 1px solid #e2e8f0;
        }
        .header {
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          padding: 32px;
          text-align: center;
        }
        .header h1 {
          color: #ffffff;
          margin: 0;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        .header p {
          color: #0d9488;
          margin: 4px 0 0 0;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1.5px;
        }
        .content {
          padding: 40px 32px;
        }
        .content h2 {
          font-size: 18px;
          color: #0f172a;
          margin-top: 0;
          font-weight: 700;
        }
        .content p {
          font-size: 14px;
          line-height: 1.6;
          color: #475569;
          margin-bottom: 20px;
        }
        .highlight-box {
          background-color: #f1f5f9;
          border-left: 4px solid #0d9488;
          padding: 16px;
          border-radius: 8px;
          margin: 24px 0;
        }
        .highlight-box p {
          margin: 0;
          font-size: 13px;
          color: #334155;
          font-weight: 600;
        }
        .footer {
          background-color: #f8fafc;
          padding: 24px 32px;
          text-align: center;
          border-top: 1px solid #e2e8f0;
        }
        .footer p {
          font-size: 11px;
          color: #94a3b8;
          margin: 4px 0;
          font-weight: 500;
        }
      </style>
    </head>
    <body>
      <div class="container">
        
        <!-- Header Branding -->
        <div class="header">
          <h1>VIJAYA CLINICAL LABORATORY</h1>
          <p>Verified Pathology Diagnostics</p>
        </div>

        <!-- Body Content -->
        <div class="content">
          <h2>Dear ${patientName},</h2>
          <p>Thank you for choosing Vijaya Clinical Laboratory. Your profile has been successfully registered in our pathology database system under your mobile number: <b>${patientPhone}</b>.</p>
          <p>Whenever your diagnostic samples are collected and processed, our lab staff will compile your diagnostic values, and our pathologist will electronically sign and certify your pathology report.</p>
          
          <div class="highlight-box">
            <p>📧 Auto-delivery active: Your pathology reports will automatically be emailed to this address as secure, high-fidelity PDF attachments once ready.</p>
          </div>

          <p>You can also access, print, and track all your historical diagnostic summaries at preven.care utilizing your registered contact phone number.</p>
          
          <p style="margin-top: 32px;">We wish you good health!</p>
          <p style="margin: 0; font-weight: 700; color: #0f172a;">Vijaya Clinical Laboratory Team</p>
          <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 500;">Associated LIS System Nodes</p>
        </div>

        <!-- Footer Branding -->
        <div class="footer">
          <p>This is an automated welcoming notification. Please do not reply directly to this email.</p>
          <p>Vijaya Clinical Lab, Bangalore, India • Powered by preven.care</p>
        </div>

      </div>
    </body>
    </html>
  `;

  // 0. Google Apps Script Web App Mode (Free database sync + Gmail welcome delivery)
  if (GOOGLE_SCRIPT_URL) {
    try {
      console.log('Dispatching welcome email via Google Apps Script Web App...');
      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'welcome',
          name: patientName,
          phone: patientPhone,
          email: to,
        }),
      });

      const data = await response.json();
      if (data.success) {
        return { 
          success: true, 
          message: `Welcome email successfully sent via Gmail & Google Sheet synced! Row: ${data.row}` 
        };
      } else {
        console.error('Google Script welcome dispatch error:', data.error);
        return { success: false, message: `Google Script failed: ${data.error}` };
      }
    } catch (e: any) {
      console.error('Google Script welcome dispatch exception:', e);
      // Fall through to other modes if Google Script connection fails
    }
  }

  // 1. Live Resend Client Mode
  if (resend) {
    try {
      const { data, error } = await resend.emails.send({
        from: 'Vijaya Lab <onboarding@resend.dev>', // Replace with your verified custom domain in production
        to: [to],
        subject,
        html: htmlBody,
      });

      if (error) {
        console.error('Resend welcome dispatch error:', error);
        return { success: false, message: `Resend failed: ${error.message}` };
      }

      return { success: true, message: `Welcome email successfully sent to ${to}!` };
    } catch (e: any) {
      console.error('Welcome email dispatch exception:', e);
      return { success: false, message: `Email failed: ${e.message || e}` };
    }
  }

  // 2. Fallback Mock Sandbox Mode
  console.log('\n=================== MOCK WELCOME EMAIL ===================');
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Patient Phone: ${patientPhone}`);
  console.log('HTML Body preview:');
  console.log(htmlBody.substring(0, 500) + '... [truncated for logs]');
  console.log('==========================================================\n');

  return { 
    success: true, 
    message: `[MOCK SUCCESS] Welcome email printed to server logs! Sent to: ${to}` 
  };
}

