import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const BUCKET_NAME = process.env.SUPABASE_BUCKET_NAME || 'pathology-reports';

// Initialize Supabase only if credentials are set
const supabase = SUPABASE_URL !== '' && SUPABASE_ROLE_KEY !== ''
  ? createClient(SUPABASE_URL, SUPABASE_ROLE_KEY)
  : null;

export async function uploadReportPDF(
  reportId: string,
  pdfBuffer: Buffer,
  filename: string
): Promise<string> {
  const storagePath = `reports/${reportId}.pdf`;

  // 1. Upload to Supabase Storage if configured
  if (supabase) {
    try {
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, pdfBuffer, {
          contentType: 'application/pdf',
          upsert: true,
        });

      if (error) {
        console.warn('Supabase upload error, falling back to local storage:', error.message);
      } else {
        const { data: publicUrlData } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(storagePath);
        
        console.log(`✅ PDF successfully uploaded to Supabase Storage: ${publicUrlData.publicUrl}`);
        return publicUrlData.publicUrl;
      }
    } catch (e) {
      console.warn('Supabase upload exception, falling back to local storage:', e);
    }
  }

  // 2. Fallback to Local Public Directory
  try {
    const publicReportsDir = path.join(process.cwd(), 'public', 'reports');
    
    // Ensure 'public/reports' directory exists
    if (!fs.existsSync(publicReportsDir)) {
      fs.mkdirSync(publicReportsDir, { recursive: true });
    }

    const localFilePath = path.join(publicReportsDir, `${reportId}.pdf`);
    fs.writeFileSync(localFilePath, pdfBuffer);

    const localUrl = `/reports/${reportId}.pdf`;
    console.log(`✅ [LOCAL FALLBACK] PDF successfully saved to disk: ${localFilePath}`);
    return localUrl;
  } catch (err) {
    console.error('Failed to save PDF locally:', err);
    throw new Error('Could not persist compiled PDF report file.');
  }
}
