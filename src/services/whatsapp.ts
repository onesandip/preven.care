/**
 * WhatsApp Notification Service for Vijaya Clinical Laboratory (preven.care)
 * Path: src/services/whatsapp.ts
 */

const WHATSAPP_API_URL = process.env.WHATSAPP_API_URL || '';
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN || '';
const WHATSAPP_PHONE_ID = process.env.WHATSAPP_PHONE_ID || ''; // Required for Meta API

interface WhatsAppAlertPayload {
  phone: string;
  patientName: string;
}

interface WhatsAppReportPayload extends WhatsAppAlertPayload {
  pdfUrl: string;
  sampleId: string;
}

/**
 * Normalizes phone numbers to standard E.164 format (e.g. +91XXXXXXXXXX)
 */
function formatPhoneNumber(phone: string): string {
  let clean = phone.replace(/\D/g, '');
  if (clean.length === 10) {
    clean = '91' + clean; // Default to India country code if 10 digits
  }
  return clean;
}

/**
 * 1. Dispatches a warm welcome WhatsApp message upon patient registration
 */
export async function sendWhatsAppWelcome({
  phone,
  patientName,
}: WhatsAppAlertPayload): Promise<{ success: boolean; message: string }> {
  if (!WHATSAPP_API_URL || !WHATSAPP_TOKEN) {
    console.log('\n=================== MOCK WHATSAPP WELCOME ===================');
    console.log(`To: ${phone}`);
    console.log(`Message: Dear ${patientName}, welcome to Vijaya Clinical Laboratory! Your health profile is registered under this number. Real-time updates active.`);
    console.log('=============================================================\n');
    return { success: true, message: '[MOCK SUCCESS] WhatsApp welcome printed to logs!' };
  }

  const recipient = formatPhoneNumber(phone);

  try {
    // If using Meta Cloud API
    if (WHATSAPP_API_URL.includes('graph.facebook.com')) {
      const response = await fetch(`${WHATSAPP_API_URL}/${WHATSAPP_PHONE_ID}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: recipient,
          type: 'template',
          template: {
            name: 'welcome_patient', // Replace with your approved template name
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: [{ type: 'text', text: patientName }],
              },
            ],
          },
        }),
      });
      const data = await response.json();
      return response.ok 
        ? { success: true, message: 'Official WhatsApp welcome template sent!' }
        : { success: false, message: `Meta API failed: ${JSON.stringify(data)}` };
    } 
    
    // Default: If using a QR-based Gateway (e.g. UltraMsg / Wassenger)
    else {
      const response = await fetch(WHATSAPP_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: WHATSAPP_TOKEN,
          to: recipient,
          body: `Dear *${patientName}*, welcome to *Vijaya Clinical Laboratory*! \n\nYour profile has been successfully registered in our laboratory database under this contact number. Your pathology reports will automatically be sent to you here once verified.\n\nWe wish you a healthy life! 🩺✨`,
        }),
      });
      const data = await response.json();
      return response.ok
        ? { success: true, message: 'WhatsApp welcome sent via QR gateway!' }
        : { success: false, message: `Gateway failed: ${JSON.stringify(data)}` };
    }
  } catch (error: any) {
    console.error('WhatsApp welcome exception:', error);
    return { success: false, message: error.message || 'Connection failed' };
  }
}

/**
 * 2. Dispatches pathology report PDF links and sample metadata to patients
 */
export async function sendWhatsAppReport({
  phone,
  patientName,
  pdfUrl,
  sampleId,
}: WhatsAppReportPayload): Promise<{ success: boolean; message: string }> {
  if (!WHATSAPP_API_URL || !WHATSAPP_TOKEN) {
    console.log('\n=================== MOCK WHATSAPP REPORT ===================');
    console.log(`To: ${phone}`);
    console.log(`Sample ID: ${sampleId}`);
    console.log(`PDF Download Link: ${pdfUrl}`);
    console.log('============================================================\n');
    return { success: true, message: '[MOCK SUCCESS] WhatsApp report printed to logs!' };
  }

  const recipient = formatPhoneNumber(phone);

  try {
    // If using Meta Cloud API
    if (WHATSAPP_API_URL.includes('graph.facebook.com')) {
      const response = await fetch(`${WHATSAPP_API_URL}/${WHATSAPP_PHONE_ID}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: recipient,
          type: 'template',
          template: {
            name: 'report_delivery', // Replace with your approved template name
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: [
                  { type: 'text', text: patientName },
                  { type: 'text', text: sampleId },
                  { type: 'text', text: pdfUrl },
                ],
              },
            ],
          },
        }),
      });
      const data = await response.json();
      return response.ok 
        ? { success: true, message: 'Official WhatsApp report template sent!' }
        : { success: false, message: `Meta API failed: ${JSON.stringify(data)}` };
    } 
    
    // Default: If using a QR-based Gateway (e.g. UltraMsg / Wassenger)
    else {
      const response = await fetch(WHATSAPP_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: WHATSAPP_TOKEN,
          to: recipient,
          body: `Dear *${patientName}*, your diagnostic pathology report is ready!\n\n*Sample Tracking ID*: ${sampleId}\n*Status*: Verified & Certified\n\nDownload secure A4 PDF Pathology Report:\n🔗 ${pdfUrl}\n\nPlease clinically correlate these findings with your physician. Thank you for choosing *Vijaya Clinical Laboratory*!`,
        }),
      });
      const data = await response.json();
      return response.ok
        ? { success: true, message: 'Pathology PDF report link sent via WhatsApp!' }
        : { success: false, message: `Gateway failed: ${JSON.stringify(data)}` };
    }
  } catch (error: any) {
    console.error('WhatsApp report exception:', error);
    return { success: false, message: error.message || 'Connection failed' };
  }
}
