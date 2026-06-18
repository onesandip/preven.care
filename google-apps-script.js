/**
 * Google Apps Script Web App Integration for Vijaya Clinical Laboratory (preven.care)
 * 
 * Instructions:
 * 1. Open Google Sheets (sheets.new)
 * 2. Click "Extensions" > "Apps Script"
 * 3. Delete any default code and paste this entire script.
 * 4. Click "Save" (Floppy disk icon).
 * 5. Click "Deploy" (top right) > "New deployment".
 * 6. Select Type: "Web App" (Gear icon next to Select type).
 * 7. Set configuration:
 *    - Description: "Preven LIS LCL Email/Sheet Sync"
 *    - Execute as: "Me" (your email)
 *    - Who has access: "Anyone" (Critical: must be Anyone so Next.js can POST securely)
 * 8. Click "Deploy". Authorize permissions when prompted.
 * 9. Copy the generated Web App URL (starts with https://script.google.com/macros/s/...)
 * 10. Add this URL to your Next.js `.env` file:
 *     GOOGLE_SCRIPT_URL="https://script.google.com/macros/s/.../exec"
 */

function doPost(e) {
  try {
    // 1. Parse incoming JSON post data
    var requestData;
    if (e.postData && e.postData.contents) {
      requestData = JSON.parse(e.postData.contents);
    } else {
      return ContentService.createTextOutput(JSON.stringify({ 
        success: false, 
        error: "Missing POST request body content." 
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var action = requestData.action;
    var activeSheet = SpreadsheetApp.getActiveSpreadsheet();

    // 2. Handle 'welcome' action (New Patient Registration welcome email & sheet logging)
    if (action === 'welcome') {
      var name = requestData.name || 'Valued Patient';
      var phone = requestData.phone || 'N/A';
      var email = requestData.email || '';

      if (!email) {
        return ContentService.createTextOutput(JSON.stringify({ 
          success: false, 
          error: "Recipient email is required for welcome action." 
        })).setMimeType(ContentService.MimeType.JSON);
      }

      // Find or create 'Patients' Sheet
      var patientSheet = activeSheet.getSheetByName("Patients");
      if (!patientSheet) {
        patientSheet = activeSheet.insertSheet("Patients");
        // Append Header
        patientSheet.appendRow(["Registration Date", "Patient Name", "Phone Number", "Email Address"]);
        // Format Header
        patientSheet.getRange("A1:D1").setFontWeight("bold").setBackground("#e2e8f0").setHorizontalAlignment("left");
      }

      // Log patient row
      var dateStr = new Date().toLocaleString();
      patientSheet.appendRow([dateStr, name, phone, email]);
      var lastRow = patientSheet.getLastRow();

      // Send branded welcome email using GmailApp
      sendWelcomeEmail(email, name, phone);

      return ContentService.createTextOutput(JSON.stringify({ 
        success: true, 
        message: "Welcome email sent and patient registry updated successfully!",
        row: lastRow
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // 3. Handle 'report' action (Pathology report delivery & sheet logging)
    else if (action === 'report') {
      var name = requestData.name || 'Valued Patient';
      var email = requestData.email || '';
      var pdfBase64 = requestData.pdfBase64 || '';
      var pdfFilename = requestData.pdfFilename || 'report.pdf';
      var sampleId = requestData.sampleId || 'N/A';
      var testName = requestData.testName || 'Diagnostic pathology report';

      if (!email || !pdfBase64) {
        return ContentService.createTextOutput(JSON.stringify({ 
          success: false, 
          error: "Recipient email and pdfBase64 buffer are required for report action." 
        })).setMimeType(ContentService.MimeType.JSON);
      }

      // Find or create 'Reports' Sheet
      var reportSheet = activeSheet.getSheetByName("Reports");
      if (!reportSheet) {
        reportSheet = activeSheet.insertSheet("Reports");
        // Append Header
        reportSheet.appendRow(["Delivery Date", "Sample ID", "Patient Name", "Email Address", "Filename"]);
        // Format Header
        reportSheet.getRange("A1:E1").setFontWeight("bold").setBackground("#e2e8f0").setHorizontalAlignment("left");
      }

      // Log report row
      var dateStr = new Date().toLocaleString();
      reportSheet.appendRow([dateStr, sampleId, name, email, pdfFilename]);
      var lastRow = reportSheet.getLastRow();

      // Decode PDF base64 to Blob attachment
      var pdfBlob = Utilities.newBlob(Utilities.base64Decode(pdfBase64), 'application/pdf', pdfFilename);

      // Send report email with attachment using GmailApp
      sendReportEmail(email, name, pdfBlob, pdfFilename, sampleId);

      return ContentService.createTextOutput(JSON.stringify({ 
        success: true, 
        message: "Pathology report PDF attached and emailed successfully!",
        row: lastRow
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // 4. Unknown action parameter
    else {
      return ContentService.createTextOutput(JSON.stringify({ 
        success: false, 
        error: "Invalid or unsupported action: '" + action + "'" 
      })).setMimeType(ContentService.MimeType.JSON);
    }

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ 
      success: false, 
      error: "Apps Script Runtime Error: " + error.toString() 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Sends a warm, premium welcome email to the registered patient.
 */
function sendWelcomeEmail(to, patientName, patientPhone) {
  var subject = "Welcome to Vijaya Clinical Laboratory";
  
  var htmlBody = 
    '<!DOCTYPE html>' +
    '<html>' +
    '<head>' +
    '  <meta charset="utf-8">' +
    '  <style>' +
    '    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 0; color: #1e293b; }' +
    '    .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0; }' +
    '    .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 32px; text-align: center; }' +
    '    .header h1 { color: #ffffff; margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }' +
    '    .header p { color: #0d9488; margin: 4px 0 0 0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; }' +
    '    .content { padding: 40px 32px; }' +
    '    .content h2 { font-size: 18px; color: #0f172a; margin-top: 0; font-weight: 700; }' +
    '    .content p { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 20px; }' +
    '    .highlight-box { background-color: #f1f5f9; border-left: 4px solid #0d9488; padding: 16px; border-radius: 8px; margin: 24px 0; }' +
    '    .highlight-box p { margin: 0; font-size: 13px; color: #334155; font-weight: 600; }' +
    '    .footer { background-color: #f8fafc; padding: 24px 32px; text-align: center; border-top: 1px solid #e2e8f0; }' +
    '    .footer p { font-size: 11px; color: #94a3b8; margin: 4px 0; font-weight: 500; }' +
    '  </style>' +
    '</head>' +
    '<body>' +
    '  <div class="container">' +
    '    <div class="header">' +
    '      <h1>VIJAYA CLINICAL LABORATORY</h1>' +
    '      <p>Your Health, Our Commitment</p>' +
    '    </div>' +
    '    <div class="content">' +
    '      <h2>Dear ' + patientName + ',</h2>' +
    '      <p>Thank you for choosing Vijaya Clinical Laboratory. Your health profile has been successfully registered in our pathology database system under your mobile number: <b>' + patientPhone + '</b>.</p>' +
    '      <p>This is the start of a healthier life! By choosing Vijaya Clinical Laboratory, you are placing your trust in highly precise, verified, and medical-grade pathology metrics. We are dedicated to providing you with standard-setting clinical insights that pave the path for proactive wellness and peace of mind.</p>' +
    '      <div class="highlight-box">' +
    '        <p>📧 Real-time updates active: Your diagnostic laboratory reports will automatically be emailed to this address (' + to + ') as secure, high-fidelity PDF attachments once verified by our pathologists.</p>' +
    '      </div>' +
    '      <p>If you have any questions or require support, please do not hesitate to contact our lab desk at +91 80 2345 6789.</p>' +
    '      <p style="margin-top: 32px;">We wish you excellent health!</p>' +
    '      <p style="margin: 0; font-weight: 700; color: #0f172a;">Vijaya Clinical Laboratory Team</p>' +
    '      <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 500;">Associated LIS Portal • preven.care</p>' +
    '    </div>' +
    '    <div class="footer">' +
    '      <p>This is an automated welcoming notification. Please do not reply directly to this email.</p>' +
    '      <p>Vijaya Clinical Lab, Bangalore, India • Powered by preven.care</p>' +
    '    </div>' +
    '  </div>' +
    '</body>' +
    '</html>';

  GmailApp.sendEmail(to, subject, "", {
    htmlBody: htmlBody,
    name: "Vijaya Clinical Laboratory"
  });
}

/**
 * Sends a verified diagnostic pathology report with PDF attachment to the patient.
 */
function sendReportEmail(to, patientName, pdfBlob, pdfFilename, sampleId) {
  var subject = "Your Diagnostic Report is Ready - Vijaya Clinical Laboratory";
  
  var htmlBody = 
    '<!DOCTYPE html>' +
    '<html>' +
    '<head>' +
    '  <meta charset="utf-8">' +
    '  <style>' +
    '    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 0; color: #1e293b; }' +
    '    .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0; }' +
    '    .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 32px; text-align: center; }' +
    '    .header h1 { color: #ffffff; margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }' +
    '    .header p { color: #0d9488; margin: 4px 0 0 0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; }' +
    '    .content { padding: 40px 32px; }' +
    '    .content h2 { font-size: 18px; color: #0f172a; margin-top: 0; font-weight: 700; }' +
    '    .content p { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 20px; }' +
    '    .highlight-box { background-color: #f1f5f9; border-left: 4px solid #0d9488; padding: 16px; border-radius: 8px; margin: 24px 0; }' +
    '    .highlight-box p { margin: 0; font-size: 13px; color: #334155; font-weight: 600; }' +
    '    .footer { background-color: #f8fafc; padding: 24px 32px; text-align: center; border-top: 1px solid #e2e8f0; }' +
    '    .footer p { font-size: 11px; color: #94a3b8; margin: 4px 0; font-weight: 500; }' +
    '  </style>' +
    '</head>' +
    '<body>' +
    '  <div class="container">' +
    '    <div class="header">' +
    '      <h1>VIJAYA CLINICAL LABORATORY</h1>' +
    '      <p>Verified Pathology Diagnostics</p>' +
    '    </div>' +
    '    <div class="content">' +
    '      <h2>Dear ' + patientName + ',</h2>' +
    '      <p>We are pleased to inform you that your diagnostic laboratory report from Vijaya Clinical Laboratory is ready.</p>' +
    '      <p>Our pathologists have successfully analyzed and verified your diagnostic results. For your convenience, the certified branded pathology report has been generated as a secure PDF and is attached directly to this email.</p>' +
    '      <div class="highlight-box">' +
    '        <p>📎 Attached File: ' + pdfFilename + '</p>' +
    '        <p style="margin-top: 6px; font-size: 11px; color: #64748b;">Sample Tracking ID: ' + sampleId + '</p>' +
    '      </div>' +
    '      <p>Please open the attached PDF report using any PDF reader to view detailed values, biological reference intervals, and certified pathologist signatures.</p>' +
    '      <p>If you have any clinical queries regarding these findings, please consult your referring physician.</p>' +
    '      <p style="margin-top: 32px;">We wish you good health!</p>' +
    '      <p style="margin: 0; font-weight: 700; color: #0f172a;">Vijaya Clinical Laboratory Team</p>' +
    '      <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 500;">Associated LIS Portal • preven.care</p>' +
    '    </div>' +
    '    <div class="footer">' +
    '      <p>This is an automated notification. Please do not reply directly to this email.</p>' +
    '      <p>Vijaya Clinical Lab, Bangalore, India • Powered by preven.care</p>' +
    '    </div>' +
    '  </div>' +
    '</body>' +
    '</html>';

  GmailApp.sendEmail(to, subject, "", {
    htmlBody: htmlBody,
    name: "Vijaya Clinical Laboratory",
    attachments: [pdfBlob]
  });
}
