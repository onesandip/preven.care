import fs from 'fs';

interface ReportResult {
  testName: string;
  parameterName: string;
  value: string;
  unit: string;
  normalMin: number | null;
  normalMax: number | null;
  flag: string;
}

interface Patient {
  name: string;
  age: number;
  gender: string;
  phone: string;
  email: string | null;
}

interface ReportData {
  id: string;
  sampleId: string | null;
  collectionDate: Date;
  patient: Patient;
  results: ReportResult[];
  aiSummary?: string | null;
}

export async function generateReportPDF(report: ReportData): Promise<Buffer> {
  const collectionDateStr = new Date(report.collectionDate).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const reportDateStr = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // Dynamic test name header compiled from all unique tests in the report results
  const uniqueTestNames = Array.from(new Set(report.results.map(r => r.testName)));
  const testTitle = uniqueTestNames.length > 0 
    ? uniqueTestNames.join(' & ').toUpperCase()
    : 'DIAGNOSTIC REPORT';

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Pathology Report - Vijaya Clinical Laboratory</title>
      <style>
        @page {
          size: A4;
          margin: 20mm;
        }
        body {
          font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
          color: #1e293b;
          font-size: 11.5px;
          line-height: 1.4;
          margin: 0;
          padding: 0;
          background: #ffffff;
        }
        
        /* 1. Letterhead Header */
        .header {
          border-bottom: 2px solid #0f172a;
          padding-bottom: 12px;
          margin-bottom: 20px;
        }
        .header-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .lab-logo {
          color: #0f172a;
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        .lab-tagline {
          font-size: 8.5px;
          font-weight: 700;
          color: #0d9488;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          margin-top: 1px;
        }
        .lab-contact {
          text-align: right;
          font-size: 9px;
          color: #475569;
          font-weight: 500;
        }

        /* 2. Patient Demographics */
        .patient-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 12px 16px;
          margin-bottom: 20px;
        }
        .patient-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px 20px;
        }
        .info-item {
          display: flex;
          flex-direction: column;
        }
        .info-label {
          font-size: 8px;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .info-value {
          font-size: 11px;
          font-weight: 700;
          color: #0f172a;
          margin-top: 2px;
        }

        /* 3. Test Title */
        .test-header {
          text-align: center;
          margin-bottom: 15px;
          padding: 4px;
          background: #0f172a;
          color: #ffffff;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 1px;
          text-transform: uppercase;
        }

        /* 4. Results Grid Table */
        .results-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
        }
        .results-table th {
          background: #f1f5f9;
          border-bottom: 1.5px solid #cbd5e1;
          color: #475569;
          font-size: 8.5px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          padding: 8px 12px;
          text-align: left;
        }
        .results-table td {
          padding: 8px 12px;
          border-bottom: 1px solid #e2e8f0;
          font-size: 11px;
        }
        .results-table tr:hover {
          background: #f8fafc;
        }

        /* Flags styling */
        .flag-normal {
          font-weight: 600;
          color: #475569;
        }
        .flag-low {
          font-weight: 700;
          color: #d97706; /* Orange */
        }
        .flag-high {
          font-weight: 700;
          color: #dc2626; /* Red */
        }

        /* 5. Pathologist Sign-off */
        .footer-sig-block {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-top: 50px;
          padding-top: 15px;
          border-top: 1px solid #f1f5f9;
        }
        .qr-placeholder-box {
          border: 1px dashed #cbd5e1;
          border-radius: 6px;
          width: 60px;
          height: 60px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          font-size: 7px;
          color: #64748b;
          text-align: center;
        }
        .qr-icon {
          font-size: 14px;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 2px;
        }
        .doctor-signature {
          text-align: right;
          font-size: 10px;
        }
        .signature-line {
          border-top: 1px solid #94a3b8;
          width: 150px;
          margin-bottom: 4px;
          margin-left: auto;
        }
        .doctor-name {
          font-weight: 800;
          color: #0f172a;
        }
        .doctor-degree {
          color: #475569;
          font-weight: 600;
          font-size: 9px;
        }

        /* 6. Page Footer Disclaimer */
        .disclaimer-block {
          margin-top: 60px;
          border-top: 1px solid #e2e8f0;
          padding-top: 8px;
          text-align: center;
          font-size: 7.5px;
          color: #94a3b8;
          font-weight: 500;
          line-height: 1.3;
        }
      </style>
    </head>
    <body>

      <!-- Letterhead Header -->
      <div class="header">
        <div class="header-top">
          <div>
            <div class="lab-logo">VIJAYA CLINICAL LABORATORY</div>
            <div class="lab-tagline">Precision Pathology & Diagnostic Services</div>
          </div>
          <div class="lab-contact">
            123 Main Medical Row, Bangalore - 560001<br>
            Phone: +91 80 2345 6789 | Email: contact@vijayalab.com<br>
            Govt. Approved Laboratory Node
          </div>
        </div>
      </div>

      <!-- Patient Information -->
      <div class="patient-card">
        <div className="patient-grid" style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 8px;">
          <div class="info-item">
            <span class="info-label">Patient Full Name</span>
            <span class="info-value" style="font-size: 12px; color: #000;">${report.patient.name}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Age / Gender</span>
            <span class="info-value">${report.patient.age} Yrs / ${report.patient.gender}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Sample ID / Barcode</span>
            <span class="info-value">${report.sampleId || 'N/A'}</span>
          </div>
        </div>
        <div className="patient-grid" style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 8px; margin-top: 8px;">
          <div class="info-item">
            <span class="info-label">Contact Phone</span>
            <span class="info-value">${report.patient.phone}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Sample Collected At</span>
            <span class="info-value">${collectionDateStr}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Report Generated At</span>
            <span class="info-value">${reportDateStr}</span>
          </div>
        </div>
      </div>

      <!-- AI Clinical Summary -->
      ${report.aiSummary ? `
      <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 6px; padding: 10px 14px; margin-bottom: 20px; font-size: 10.5px;">
        <span style="display: block; font-weight: 800; color: #0369a1; text-transform: uppercase; font-size: 8.5px; letter-spacing: 0.5px; margin-bottom: 3px;">AI Clinical Summary</span>
        <span style="color: #0c4a6e; font-weight: 600; line-height: 1.4;">${report.aiSummary}</span>
      </div>
      ` : ''}
 
      <!-- Test Title Header Banner -->
      <div class="test-header">
        ${testTitle}
      </div>

      <!-- Results Grid Table -->
      <table class="results-table">
        <thead>
          <tr>
            <th>Parameter Name</th>
            <th>Observed Value</th>
            <th>Unit</th>
            <th>Reference Interval</th>
            <th>Flag Status</th>
          </tr>
        </thead>
        <tbody>
          ${report.results.map((res) => {
            const val = res.value;
            const flag = res.flag;
            const refStr = res.normalMin !== null && res.normalMax !== null
              ? `${res.normalMin} - ${res.normalMax}`
              : 'Qualitative';

            let cellClass = '';
            let flagText = 'NORMAL';
            let flagClass = 'flag-normal';

            if (flag === 'LOW') {
              cellClass = 'flag-low';
              flagText = 'LOW';
              flagClass = 'flag-low';
            } else if (flag === 'HIGH') {
              cellClass = 'flag-high';
              flagText = 'HIGH';
              flagClass = 'flag-high';
            }

            return `
              <tr>
                <td style="font-weight: 700; color: #334155;">${res.parameterName}</td>
                <td class="${cellClass}" style="font-size: 11.5px;">${val}</td>
                <td style="color: #64748b; font-weight: 600;">${res.unit}</td>
                <td style="color: #64748b;">${refStr}</td>
                <td class="${flagClass}" style="font-size: 9.5px; letter-spacing: 0.5px;">[ ${flagText} ]</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <!-- Pathologist Sign-off and Stamp -->
      <div class="footer-sig-block">
        <!-- Verification QR Placeholder -->
        <div class="qr-placeholder-box">
          <div class="qr-icon">QR</div>
          <span>Report ID:<br>${report.id.substring(0, 8).toUpperCase()}</span>
        </div>

        <!-- Doctor Signature Block -->
        <div class="doctor-signature">
          <div class="signature-line"></div>
          <div class="doctor-name">Dr. Anand K. Sharma, MD</div>
          <div class="doctor-degree">Consultant Pathologist</div>
          <div class="doctor-degree" style="font-size: 8px; color: #94a3b8; margin-top: 1px;">Reg No. MC-129482-B</div>
        </div>
      </div>

      <!-- Medical Disclaimer Footer -->
      <div class="disclaimer-block">
        <b>Medical Disclaimer:</b> This report is generated programmatically on behalf of Vijaya Clinical Laboratory.
        Please correlate observed results clinically with patient presentation. The reference intervals are provided as general benchmarks.
        For diagnostic verification, scan the adjacent QR code verification placeholder.
      </div>

    </body>
    </html>
  `;

  let browser;

  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    // Dynamic import to avoid packing heavy binaries into standard bundles
    const puppeteerCore = await import('puppeteer-core');
    const chromium = await import('@sparticuz/chromium-min');

    const chrom = chromium.default as any;
    const executablePath = await chrom.executablePath();

    browser = await puppeteerCore.launch({
      args: chrom.args,
      defaultViewport: chrom.defaultViewport,
      executablePath,
      headless: chrom.headless,
    });
  } else {
    // Fallback to local puppeteer setup
    const localPuppeteer = await import('puppeteer');

    console.log('=== Puppeteer Launch Environment Check ===');
    console.log('SystemRoot:', process.env.SystemRoot);
    console.log('windir:', process.env.windir);
    console.log('USERPROFILE:', process.env.USERPROFILE);
    console.log('LOCALAPPDATA:', process.env.LOCALAPPDATA);

    // Next.js strips crucial Windows env variables, causing ICU/browser launch failures.
    // We reconstruct the basic required environment.
    const env = {
      ...process.env,
      SystemRoot: process.env.SystemRoot || 'C:\\Windows',
      windir: process.env.windir || 'C:\\Windows',
      USERPROFILE: process.env.USERPROFILE || 'C:\\Users\\SANDIP',
      LOCALAPPDATA: process.env.LOCALAPPDATA || 'C:\\Users\\SANDIP\\AppData\\Local',
      APPDATA: process.env.APPDATA || 'C:\\Users\\SANDIP\\AppData\\Roaming',
      TEMP: process.env.TEMP || 'C:\\Users\\SANDIP\\AppData\\Local\\Temp',
      TMP: process.env.TMP || 'C:\\Users\\SANDIP\\AppData\\Local\\Temp',
    };

    // Determine browser executable path: try Google Chrome first, fallback to Edge
    let executablePath = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';
    if (!fs.existsSync(executablePath)) {
      executablePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
    }
    console.log('Selected browser path:', executablePath);

    browser = await localPuppeteer.default.launch({
      headless: true,
      executablePath,
      env,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
      ],
    });
  }

  try {
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });
    
    // Generates a professional print-quality PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
    });

    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}
