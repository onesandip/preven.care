interface TestResult {
  testName: string;
  parameterName: string;
  value: string;
  unit: string;
  flag: string;
}

/**
 * Generates a concise clinical diagnostic summary of pathology results.
 * Integrates Google Gemini API (2.5 Flash) with a reliable, rule-based clinical fallback.
 */
export async function generateAISummary(
  patientName: string,
  age: number,
  gender: string,
  results: TestResult[]
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey && apiKey.trim() !== '' && apiKey !== 'MOCK') {
    try {
      const prompt = `You are a professional consulting pathologist assistant at Vijaya Clinical Laboratory.
Analyze the following diagnostic pathology results and write a very concise (2 sentences maximum, under 60 words), professional clinical summary of findings for the patient report. 
Highlight any abnormal flags (HIGH/LOW) with their values, explain their general clinical significance briefly, or state that all parameters are normal if there are no abnormal flags.
Do not write placeholders, diagnoses, or prescriptions. Keep it reassuring, formal, and objective.

Patient: ${patientName} (${age} years old, ${gender})
Test Results:
${results.map(r => `- ${r.testName} -> ${r.parameterName}: ${r.value} ${r.unit} [Flag: ${r.flag}]`).join('\n')}

AI Summary (2 sentences max):`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
            generationConfig: {
              maxOutputTokens: 120,
              temperature: 0.2,
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (generatedText && generatedText.trim() !== '') {
          return generatedText.trim().replace(/\n+/g, ' ');
        }
      } else {
        console.error('Gemini API call failed with status:', response.status);
      }
    } catch (e) {
      console.error('Error calling Gemini API for report summary:', e);
    }
  }

  // Clinical Rule-Based Fallback Engine (Runs instantly, guarantees accuracy and zero cost)
  console.log('🤖 Running Clinical Fallback Rules Engine for Report Summary');
  
  const highResults = results.filter(r => r.flag === 'HIGH');
  const lowResults = results.filter(r => r.flag === 'LOW');

  if (highResults.length === 0 && lowResults.length === 0) {
    return 'All analyzed diagnostic parameters are within their respective normal reference intervals. No clinical abnormalities or pathological deviations detected.';
  }

  const uniqueTests = Array.from(new Set(results.map(r => r.testName)));
  const testsListed = uniqueTests.join(' and ');

  let summaryParts: string[] = [];

  if (highResults.length > 0) {
    const highStr = highResults.map(r => `${r.parameterName} (${r.value} ${r.unit})`).join(', ');
    summaryParts.push(`elevated levels of ${highStr}`);
  }

  if (lowResults.length > 0) {
    const lowStr = lowResults.map(r => `${r.parameterName} (${r.value} ${r.unit})`).join(', ');
    summaryParts.push(`reduced levels of ${lowStr}`);
  }

  return `Pathology results for ${testsListed} show ${summaryParts.join(' and ')}. All other checked parameters are within normal reference ranges. Clinical correlation with presenting symptoms is recommended.`;
}
