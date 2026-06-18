'use client';

import React, { useState, useTransition, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createReport, updateReport, deleteReport, completeAndSendReport } from '../actions';
import { 
  User, 
  Activity, 
  FileText, 
  Calendar, 
  AlertCircle, 
  Loader2,
  Save,
  Send,
  Trash2,
  RefreshCw,
  Check,
  TrendingDown,
  TrendingUp,
  CheckCircle,
  HelpCircle
} from 'lucide-react';

interface Parameter {
  id: string;
  name: string;
  type: string; // number, dropdown, text, checkbox, multicolumn
  options: string | null; // JSON array
  columns: string | null; // JSON array
  unit: string;
  normalMin: number | null;
  normalMax: number | null;
  normalRangeStr: string | null;
  rules: string | null; // JSON string
}

interface TestTemplate {
  id: string;
  name: string;
  code: string;
  category: string; // BIOCHEMICAL, HAEMATOLOGY, SEROLOGY, THYROID, URINE, STOOL
  parameters: Parameter[];
}

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
  email: string | null;
  address: string | null;
}

interface ReportFormClientProps {
  patient: Patient;
  testTemplates: TestTemplate[];
  report?: any; // Optional, for editing existing draft reports
}

const CATEGORIES = [
  'BIOCHEMICAL',
  'HAEMATOLOGY',
  'SEROLOGY',
  'THYROID',
  'URINE',
  'STOOL'
];

export default function ReportFormClient({ patient, testTemplates, report }: ReportFormClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Active Category Tab state
  const [activeTab, setActiveTab] = useState('BIOCHEMICAL');

  // Basic Sample Info
  const [sampleId, setSampleId] = useState(report?.sampleId || '');
  const [collectionDate, setCollectionDate] = useState(
    report?.collectionDate 
      ? new Date(report.collectionDate).toISOString().substring(0, 10) 
      : new Date().toISOString().substring(0, 10)
  );

  // Global parameter values state (mapped by parameterId)
  // For number, dropdown, text: simple string
  // For checkbox: string 'Reactive' / 'Non-Reactive' or similar
  // For multicolumn: JSON string of column-value pairs (e.g. '{"1:40":"Nil","1:80":"Nil"}')
  const [parameterValues, setParameterValues] = useState<{ [paramId: string]: string }>(() => {
    if (!report || !report.results) return {};
    const vals: { [paramId: string]: string } = {};
    
    // Attempt to map existing database values back to the parameters
    report.results.forEach((res: any) => {
      const matchedParam = testTemplates
        .flatMap(t => t.parameters)
        .find(p => p.name === res.parameterName);
      if (matchedParam) {
        vals[matchedParam.id] = res.value;
      }
    });
    return vals;
  });

  // Live differential sum check
  const getCbcDiffSum = () => {
    const cbcTest = testTemplates.find(t => t.code === 'cbc');
    if (!cbcTest) return null;
    const lymPercentId = cbcTest.parameters.find(p => p.name === 'LYM%')?.id;
    const granPercentId = cbcTest.parameters.find(p => p.name === 'GRAN%')?.id;
    const midPercentId = cbcTest.parameters.find(p => p.name === 'MID%')?.id;

    const lymStr = parameterValues[lymPercentId || ''];
    const granStr = parameterValues[granPercentId || ''];
    const midStr = parameterValues[midPercentId || ''];

    if (!lymStr && !granStr && !midStr) return null;
    
    const lym = parseFloat(lymStr || '') || 0;
    const gran = parseFloat(granStr || '') || 0;
    const mid = parseFloat(midStr || '') || 0;
    return lym + gran + mid;
  };

  const diffSum = getCbcDiffSum();

  const formRef = useRef<HTMLFormElement>(null);

  // Automatically focus the first input inside the active tab on tab change
  useEffect(() => {
    if (formRef.current) {
      const firstInput = formRef.current.querySelector(
        'input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
      ) as HTMLElement;
      if (firstInput) {
        firstInput.focus();
        if (firstInput instanceof HTMLInputElement) {
          firstInput.select();
        }
      }
    }
  }, [activeTab]);

  // Compute tests belonging to the active category tab
  const activeTests = testTemplates.filter(t => t.category === activeTab);

  /**
   * Helper: Resolves age/gender reference intervals based on dynamic rule schema
   */
  function getNormalRange(param: Parameter) {
    let min = param.normalMin;
    let max = param.normalMax;
    let rangeStr = param.normalRangeStr;

    if (param.rules) {
      try {
        const rules = JSON.parse(param.rules);
        
        // 1. Age-specific rule (checked first)
        if (rules.ageSpecific && Array.isArray(rules.ageSpecific)) {
          const matchingAgeRule = rules.ageSpecific.find((r: any) => patient.age <= r.ageMax);
          if (matchingAgeRule) {
            min = matchingAgeRule.normalMin !== undefined ? matchingAgeRule.normalMin : min;
            max = matchingAgeRule.normalMax !== undefined ? matchingAgeRule.normalMax : max;
            rangeStr = matchingAgeRule.normalRangeStr || rangeStr;
            return { min, max, rangeStr };
          }
        }

        // 2. Gender-specific rule
        if (rules.genderSpecific && rules.genderSpecific[patient.gender]) {
          const genRule = rules.genderSpecific[patient.gender];
          min = genRule.normalMin !== undefined ? genRule.normalMin : min;
          max = genRule.normalMax !== undefined ? genRule.normalMax : max;
          rangeStr = genRule.normalRangeStr || rangeStr;
        }
      } catch (e) {
        console.error('Error parsing rules for parameter:', param.name, e);
      }
    }

    return { min, max, rangeStr };
  }

  /**
   * Evaluates abnormal flags based on current input and dynamic ranges
   */
  function evaluateFlag(valueStr: string, param: Parameter): 'LOW' | 'HIGH' | 'NORMAL' {
    if (!valueStr || valueStr.trim() === '') return 'NORMAL';
    const val = parseFloat(valueStr);
    if (isNaN(val)) return 'NORMAL';

    const { min, max } = getNormalRange(param);

    if (min !== null && val < min) return 'LOW';
    if (max !== null && val > max) return 'HIGH';
    return 'NORMAL';
  }

  // Handle value change for standard fields with auto-calculations for CBC
  function handleValueChange(paramId: string, value: string) {
    setParameterValues(prev => {
      const nextValues = { ...prev, [paramId]: value };

      // Check if this is the CBC test template
      const cbcTest = testTemplates.find(t => t.code === 'cbc');
      if (cbcTest) {
        const wbcId = cbcTest.parameters.find(p => p.name === 'WBC')?.id;
        const lymPercentId = cbcTest.parameters.find(p => p.name === 'LYM%')?.id;
        const midPercentId = cbcTest.parameters.find(p => p.name === 'MID%')?.id;
        const granPercentId = cbcTest.parameters.find(p => p.name === 'GRAN%')?.id;
        
        const lymAbsoluteId = cbcTest.parameters.find(p => p.name === 'LYM#')?.id;
        const midAbsoluteId = cbcTest.parameters.find(p => p.name === 'MID#')?.id;
        const granAbsoluteId = cbcTest.parameters.find(p => p.name === 'GRAN#')?.id;

        const rbcId = cbcTest.parameters.find(p => p.name === 'RBC')?.id;
        const hgbId = cbcTest.parameters.find(p => p.name === 'HGB')?.id;
        const hctId = cbcTest.parameters.find(p => p.name === 'HCT or PCV')?.id;
        
        const mcvId = cbcTest.parameters.find(p => p.name === 'MCV')?.id;
        const mchId = cbcTest.parameters.find(p => p.name === 'MCH')?.id;
        const mchcId = cbcTest.parameters.find(p => p.name === 'MCHC')?.id;

        // 0. Auto-calculate the third percentage when two are entered
        if (paramId === lymPercentId || paramId === granPercentId || paramId === midPercentId) {
          const lymStr = nextValues[lymPercentId || ''] || '';
          const granStr = nextValues[granPercentId || ''] || '';
          const midStr = nextValues[midPercentId || ''] || '';

          const hasLym = lymStr !== '' && !isNaN(parseFloat(lymStr));
          const hasGran = granStr !== '' && !isNaN(parseFloat(granStr));
          const hasMid = midStr !== '' && !isNaN(parseFloat(midStr));

          // If LYM% and GRAN% are entered, auto-calculate MID%
          if (hasLym && hasGran && (paramId === lymPercentId || paramId === granPercentId)) {
            const calculatedMid = 100 - parseFloat(lymStr) - parseFloat(granStr);
            if (calculatedMid >= 0 && calculatedMid <= 100) {
              nextValues[midPercentId || ''] = calculatedMid.toFixed(1);
            }
          }
          // If LYM% and MID% are entered, auto-calculate GRAN%
          else if (hasLym && hasMid && (paramId === lymPercentId || paramId === midPercentId)) {
            const calculatedGran = 100 - parseFloat(lymStr) - parseFloat(midStr);
            if (calculatedGran >= 0 && calculatedGran <= 100) {
              nextValues[granPercentId || ''] = calculatedGran.toFixed(1);
            }
          }
          // If GRAN% and MID% are entered, auto-calculate LYM%
          else if (hasGran && hasMid && (paramId === granPercentId || paramId === midPercentId)) {
            const calculatedLym = 100 - parseFloat(granStr) - parseFloat(midStr);
            if (calculatedLym >= 0 && calculatedLym <= 100) {
              nextValues[lymPercentId || ''] = calculatedLym.toFixed(1);
            }
          }
        }

        // Fetch current values
        const wbcVal = parseFloat(nextValues[wbcId || ''] || '');
        const lymPercentVal = parseFloat(nextValues[lymPercentId || ''] || '');
        const midPercentVal = parseFloat(nextValues[midPercentId || ''] || '');
        const granPercentVal = parseFloat(nextValues[granPercentId || ''] || '');

        const rbcVal = parseFloat(nextValues[rbcId || ''] || '');
        const hgbVal = parseFloat(nextValues[hgbId || ''] || '');
        const hctVal = parseFloat(nextValues[hctId || ''] || '');

        // 1. Calculate Absolute Counts
        if (!isNaN(wbcVal)) {
          if (lymAbsoluteId && !isNaN(lymPercentVal)) {
            nextValues[lymAbsoluteId] = ((lymPercentVal / 100) * wbcVal).toFixed(2);
          }
          if (midAbsoluteId && !isNaN(midPercentVal)) {
            nextValues[midAbsoluteId] = ((midPercentVal / 100) * wbcVal).toFixed(2);
          }
          if (granAbsoluteId && !isNaN(granPercentVal)) {
            nextValues[granAbsoluteId] = ((granPercentVal / 100) * wbcVal).toFixed(2);
          }
        }

        // 2. Calculate MCV, MCH, MCHC
        if (!isNaN(rbcVal) && rbcVal > 0) {
          if (mcvId && !isNaN(hctVal)) {
            nextValues[mcvId] = ((hctVal * 10) / rbcVal).toFixed(1);
          }
          if (mchId && !isNaN(hgbVal)) {
            nextValues[mchId] = ((hgbVal * 10) / rbcVal).toFixed(1);
          }
        }
        if (mchcId && !isNaN(hgbVal) && !isNaN(hctVal) && hctVal > 0) {
          nextValues[mchcId] = ((hgbVal * 100) / hctVal).toFixed(1);
        }
      }

      // Check if this is the Lipid Profile test template
      const lipidTest = testTemplates.find(t => t.code === 'lipid');
      if (lipidTest) {
        const tcId = lipidTest.parameters.find(p => p.name === 'Total Cholesterol')?.id;
        const tgId = lipidTest.parameters.find(p => p.name === 'Triglycerides')?.id;
        const hdlId = lipidTest.parameters.find(p => p.name === 'HDL Cholesterol')?.id;
        const ldlId = lipidTest.parameters.find(p => p.name === 'LDL Cholesterol')?.id;
        const vldlId = lipidTest.parameters.find(p => p.name === 'VLDL Cholesterol')?.id;

        // 1. Auto-calculate VLDL from Triglycerides, or TG from VLDL
        if (paramId === tgId) {
          const tgVal = parseFloat(value);
          if (!isNaN(tgVal)) {
            nextValues[vldlId || ''] = (tgVal / 5).toFixed(1);
          } else {
            nextValues[vldlId || ''] = '';
          }
        } else if (paramId === vldlId) {
          const vldlVal = parseFloat(value);
          if (!isNaN(vldlVal)) {
            nextValues[tgId || ''] = (vldlVal * 5).toFixed(1);
          } else {
            nextValues[tgId || ''] = '';
          }
        }

        // Fetch current values after TG/VLDL first-pass
        const tcVal = parseFloat(nextValues[tcId || ''] || '');
        const hdlVal = parseFloat(nextValues[hdlId || ''] || '');
        const ldlVal = parseFloat(nextValues[ldlId || ''] || '');
        const vldlVal = parseFloat(nextValues[vldlId || ''] || '');

        const hasTc = !isNaN(tcVal);
        const hasHdl = !isNaN(hdlVal);
        const hasLdr = !isNaN(ldlVal);
        const hasVldl = !isNaN(vldlVal);

        // 2. Perform circular calculations for TC = HDL + LDL + VLDL
        if (paramId === tcId) {
          // User edited TC: calculate LDL (or HDL if LDL is missing)
          if (hasHdl && hasVldl) {
            nextValues[ldlId || ''] = (tcVal - hdlVal - vldlVal).toFixed(1);
          } else if (hasLdr && hasVldl) {
            nextValues[hdlId || ''] = (tcVal - ldlVal - vldlVal).toFixed(1);
          } else if (hasHdl && hasLdr) {
            const calculatedVldl = tcVal - hdlVal - ldlVal;
            nextValues[vldlId || ''] = calculatedVldl.toFixed(1);
            nextValues[tgId || ''] = (calculatedVldl * 5).toFixed(1);
          }
        } else if (paramId === hdlId) {
          // User edited HDL:
          // - If TC and VLDL are present, calculate LDL
          // - Else if LDL and VLDL are present (and not TC), calculate TC
          if (hasTc && hasVldl) {
            nextValues[ldlId || ''] = (tcVal - hdlVal - vldlVal).toFixed(1);
          } else if (hasLdr && hasVldl) {
            nextValues[tcId || ''] = (hdlVal + ldlVal + vldlVal).toFixed(1);
          }
        } else if (paramId === ldlId) {
          // User edited LDL:
          // - If HDL and VLDL are present, calculate TC
          // - Else if TC and VLDL are present, calculate HDL
          if (hasHdl && hasVldl) {
            nextValues[tcId || ''] = (hdlVal + ldlVal + vldlVal).toFixed(1);
          } else if (hasTc && hasVldl) {
            nextValues[hdlId || ''] = (tcVal - ldlVal - vldlVal).toFixed(1);
          }
        } else if (paramId === tgId || paramId === vldlId) {
          // User edited TG or VLDL (which changed VLDL):
          // - If TC and HDL are present, calculate LDL
          // - Else if HDL and LDL are present (and not TC), calculate TC
          if (hasTc && hasHdl) {
            nextValues[ldlId || ''] = (tcVal - hdlVal - vldlVal).toFixed(1);
          } else if (hasHdl && hasLdr) {
            nextValues[tcId || ''] = (hdlVal + ldlVal + vldlVal).toFixed(1);
          }
        }
      }

      return nextValues;
    });
  }

  // Handle value change for sub-columns of multicolumn inputs (e.g. Widal titers)
  function handleMulticolumnChange(paramId: string, column: string, value: string, columnsList: string[]) {
    setParameterValues(prev => {
      let currentValStr = prev[paramId] || '';
      let currentObj: { [col: string]: string } = {};
      try {
        currentObj = currentValStr ? JSON.parse(currentValStr) : {};
      } catch (e) {
        // Fallback or initialization
        currentObj = {};
      }
      
      // Update specific column
      currentObj[column] = value;

      // Compile it to a clean JSON string
      return {
        ...prev,
        [paramId]: JSON.stringify(currentObj)
      };
    });
  }

  // Refresh current category (Clear inputs)
  function handleRefreshCategory() {
    setError(null);
    setSuccess(null);
    const updatedValues = { ...parameterValues };
    
    // Delete values for all parameters belonging to the active tests
    activeTests.forEach(test => {
      test.parameters.forEach(param => {
        delete updatedValues[param.id];
      });
    });
    
    setParameterValues(updatedValues);
    setSuccess('Active tab values cleared.');
    setTimeout(() => setSuccess(null), 2500);
  }

  // Delete current report (if editing draft)
  async function handleDeleteReport() {
    if (!report || !report.id) return;
    if (!confirm('Are you sure you want to permanently delete this report draft?')) return;

    setError(null);
    startTransition(async () => {
      const result = await deleteReport(report.id);
      if (result.error) {
        setError(result.error);
      } else {
        router.push('/reports');
        router.refresh();
      }
    });
  }

  // Handles standard "Enter -> Next Field" navigation
  function handleKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key === 'Enter') {
      // Prevent default form submit on Enter key
      e.preventDefault();

      const form = e.currentTarget;
      // Fetch all focusable form fields inside this form
      const focusable = Array.from(
        form.querySelectorAll('input:not([disabled]), select:not([disabled]), textarea:not([disabled])')
      ) as HTMLElement[];

      const index = focusable.indexOf(document.activeElement as HTMLElement);
      if (index > -1 && index < focusable.length - 1) {
        const nextElement = focusable[index + 1];
        nextElement.focus();
        if (nextElement instanceof HTMLInputElement) {
          nextElement.select();
        }
      }
    }
  }

  // Saves or updates draft/final reports
  async function triggerSubmitAction(isGenerate: boolean) {
    setError(null);
    setSuccess(null);

    // Validate CBC differential sum is 100%
    const cbcTest = testTemplates.find(t => t.code === 'cbc');
    if (cbcTest) {
      const lymPercentId = cbcTest.parameters.find(p => p.name === 'LYM%')?.id;
      const granPercentId = cbcTest.parameters.find(p => p.name === 'GRAN%')?.id;
      const midPercentId = cbcTest.parameters.find(p => p.name === 'MID%')?.id;

      const lymStr = parameterValues[lymPercentId || ''] || '';
      const granStr = parameterValues[granPercentId || ''] || '';
      const midStr = parameterValues[midPercentId || ''] || '';

      if (lymStr || granStr || midStr) {
        const lym = parseFloat(lymStr) || 0;
        const gran = parseFloat(granStr) || 0;
        const mid = parseFloat(midStr) || 0;
        const sum = lym + gran + mid;
        
        if (Math.abs(sum - 100) > 0.1) {
          setError(`WBC Differential sum (LYM% + GRAN% + MID%) must equal exactly 100% (Current sum is ${sum.toFixed(1)}%).`);
          return;
        }
      }
    }

    // Collect all results for tests that have at least ONE value entered
    const resultsToSave: any[] = [];
    let validationError: string | null = null;

    testTemplates.forEach(test => {
      // Check if any parameter in this test has an entered value
      const hasAnyValue = test.parameters.some(param => {
        const val = parameterValues[param.id];
        return val !== undefined && val.trim() !== '';
      });

      if (hasAnyValue) {
        // Since lab assistant has started filling this test, they must fill ALL parameters for completeness
        test.parameters.forEach(param => {
          const val = parameterValues[param.id] || '';
          
          if (val.trim() === '') {
            validationError = `Complete all fields for "${test.name}". Missing: ${param.name}`;
          }

          // Evaluate flags
          let flag = 'NORMAL';
          if (param.type === 'number') {
            flag = evaluateFlag(val, param);
          }

          // Format value nicely for Widal multi-column types to store inside DB
          let formattedValue = val;
          if (param.type === 'multicolumn') {
            try {
              const obj = JSON.parse(val);
              // Convert object {"1:40":"Nil","1:80":"1:80"} to a readable comma string like "1:40: Nil, 1:80: 1:80"
              const cols = param.columns ? JSON.parse(param.columns) : [];
              formattedValue = cols.map((c: string) => `${c}: ${obj[c] || 'Nil'}`).join(', ');
            } catch (e) {
              formattedValue = val;
            }
          }

          const { min, max } = getNormalRange(param);

          resultsToSave.push({
            testName: test.name,
            parameterName: param.name,
            value: formattedValue,
            unit: param.unit,
            normalMin: min,
            normalMax: max,
            flag,
          });
        });
      }
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    if (resultsToSave.length === 0) {
      setError('Please fill in parameter values for at least one test template before saving.');
      return;
    }

    startTransition(async () => {
      let reportId = report?.id || '';
      let result;

      if (reportId) {
        result = await updateReport(reportId, sampleId, collectionDate, resultsToSave);
      } else {
        result = await createReport(patient.id, sampleId, collectionDate, resultsToSave);
        reportId = result.reportId || '';
      }

      if (result.error) {
        setError(result.error);
        return;
      }

      // If clicked 'Generate Report', compile and deliver PDF right away
      if (isGenerate) {
        const sendResult = await completeAndSendReport(reportId);
        if (sendResult.error) {
          setError(`Report saved as draft, but PDF dispatch failed: ${sendResult.error}`);
          return;
        }
      }

      router.push(`/reports/${reportId}`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      
      {/* 1. Header Metadata Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 pb-3 gap-2 select-none">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-5.5 h-5.5 text-blue-600" />
            <span>Pathology Diagnostic Value Entry</span>
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Internal lab software engine. Use category tabs, type values, and press Enter to navigate.
          </p>
        </div>
      </div>

      {/* 2. Patient Demographics profile bar (Compact) */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 grid grid-cols-2 md:grid-cols-4 gap-3 select-none text-xs">
        <div>
          <span className="font-bold text-slate-400 uppercase tracking-wider text-[9px] block">Patient Name</span>
          <span className="font-extrabold text-slate-800 flex items-center gap-1.5 mt-0.5">
            <User className="w-3.5 h-3.5 text-blue-600" />
            {patient.name}
          </span>
        </div>
        <div>
          <span className="font-bold text-slate-400 uppercase tracking-wider text-[9px] block">Age / Gender</span>
          <span className="font-bold text-slate-700 mt-0.5 block">
            {patient.age} Yrs / <span className="text-blue-600">{patient.gender}</span>
          </span>
        </div>
        <div>
          <span className="font-bold text-slate-400 uppercase tracking-wider text-[9px] block">Contact Phone</span>
          <span className="font-semibold text-slate-700 mt-0.5 block">{patient.phone}</span>
        </div>
        {patient.email && (
          <div>
            <span className="font-bold text-slate-400 uppercase tracking-wider text-[9px] block">Email Address</span>
            <span className="font-semibold text-slate-500 mt-0.5 block truncate max-w-full">{patient.email}</span>
          </div>
        )}
      </div>

      {/* 3. Form and Tabs Section */}
      <form ref={formRef} onKeyDown={handleKeyDown} onSubmit={e => e.preventDefault()} className="space-y-4">
        
        {/* Sample ID & Collection Date (Spreadsheet row styling) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center shadow-sm select-none">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Activity className="w-4.5 h-4.5 text-blue-600" />
            <span>Sample Information:</span>
          </div>
          
          <div className="flex flex-wrap gap-4 items-center flex-1 w-full">
            <div className="flex items-center gap-2 text-xs">
              <label className="font-bold text-slate-500 uppercase tracking-wider text-[9px]">Sample ID / Barcode:</label>
              <input
                type="text"
                required
                value={sampleId}
                onChange={(e) => setSampleId(e.target.value)}
                placeholder="e.g. S902341"
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 w-36 transition-all"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <label className="font-bold text-slate-500 uppercase tracking-wider text-[9px]">Collection Date:</label>
              <div className="relative">
                <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="date"
                  required
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky tabs bar */}
        <div className="sticky top-0 bg-white border-b border-slate-200 z-20 py-2 select-none">
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            {CATEGORIES.map((cat) => {
              const isActive = cat === activeTab;
              
              // Count filled parameters inside this category tests
              const catTests = testTemplates.filter(t => t.category === cat);
              const filledCount = catTests.reduce((acc, t) => {
                return acc + t.parameters.filter(p => {
                  const val = parameterValues[p.id];
                  return val !== undefined && val.trim() !== '';
                }).length;
              }, 0);

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveTab(cat);
                    setError(null);
                  }}
                  className={`px-4 py-2 border text-xs font-bold rounded-lg cursor-pointer transition-all flex items-center gap-2 flex-shrink-0 ${
                    isActive
                      ? 'bg-blue-600 border-blue-600 text-white shadow shadow-blue-500/10'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>{cat}</span>
                  {filledCount > 0 && (
                    <span className={`px-1.5 py-0.5 text-[9px] rounded-full font-bold ${
                      isActive ? 'bg-white text-blue-600' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {filledCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold select-none animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold select-none animate-in fade-in duration-200">
            <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Dynamic tests and parameter inputs */}
        <div className="space-y-4">
          {activeTests.length > 0 ? (
            activeTests.map((test) => (
              <div key={test.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                
                {/* Test Header bar */}
                <div className="bg-slate-50 border-b border-slate-200 py-2.5 px-4 flex justify-between items-center select-none">
                  <h3 className="text-xs font-extrabold text-slate-700 tracking-wide uppercase flex items-center gap-2">
                    <Activity className="w-4 h-4 text-slate-400" />
                    <span>{test.name}</span>
                  </h3>
                  <span className="py-0.5 px-2 bg-slate-200 border border-slate-300 text-slate-500 text-[9px] font-extrabold tracking-widest rounded uppercase">
                    {test.code}
                  </span>
                </div>

                {test.code === 'cbc' && diffSum !== null && Math.abs(diffSum - 100) > 0.1 && (
                  <div className="mx-4 mt-3 flex items-center gap-2 py-2 px-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-[10px] font-bold select-none animate-in fade-in duration-200">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                    <span>Warning: WBC Differential (LYM% + GRAN% + MID%) sums to {diffSum.toFixed(1)}% (must equal exactly 100.0%).</span>
                  </div>
                )}

                {/* Parameters input grid */}
                <div className="divide-y divide-slate-100">
                  
                  {/* Grid header labels */}
                  <div className="grid grid-cols-12 gap-2 text-[9px] font-extrabold uppercase tracking-wider text-slate-400 px-4 py-2 bg-slate-50/40 select-none border-b border-slate-100">
                    <div className="col-span-4">Parameter Name</div>
                    <div className="col-span-3">Reference Range / Unit</div>
                    <div className="col-span-4">Observe Pathology Result</div>
                    <div className="col-span-1 text-right">Flag</div>
                  </div>

                  {test.parameters.map((param) => {
                    const rawVal = parameterValues[param.id] || '';
                    const flag = param.type === 'number' ? evaluateFlag(rawVal, param) : 'NORMAL';
                    const { min, max, rangeStr } = getNormalRange(param);

                    // Styling classes for Smart Abnormality flag
                    let borderClass = 'border-slate-200 focus:border-blue-600 focus:ring-blue-600';
                    let textClass = 'text-slate-800';
                    let flagBadge = null;

                    if (flag === 'LOW') {
                      borderClass = 'border-amber-500 focus:border-amber-500 focus:ring-amber-500 bg-amber-50/20';
                      textClass = 'text-amber-600 font-extrabold';
                      flagBadge = (
                        <span className="inline-flex items-center gap-0.5 py-0.5 px-1.5 bg-amber-50 border border-amber-200 rounded text-[9px] font-extrabold text-amber-600 uppercase tracking-wider">
                          <TrendingDown className="w-2.5 h-2.5" />
                          <span>Low</span>
                        </span>
                      );
                    } else if (flag === 'HIGH') {
                      borderClass = 'border-red-500 focus:border-red-500 focus:ring-red-500 bg-red-50/20';
                      textClass = 'text-red-600 font-extrabold';
                      flagBadge = (
                        <span className="inline-flex items-center gap-0.5 py-0.5 px-1.5 bg-red-50 border border-red-200 rounded text-[9px] font-extrabold text-red-600 uppercase tracking-wider">
                          <TrendingUp className="w-2.5 h-2.5" />
                          <span>High</span>
                        </span>
                      );
                    } else if (rawVal !== '' && param.type === 'number') {
                      flagBadge = (
                        <span className="inline-flex items-center gap-0.5 py-0.5 px-1.5 bg-emerald-50 border border-emerald-200 rounded text-[9px] font-extrabold text-emerald-600 uppercase tracking-wider">
                          <Check className="w-2.5 h-2.5" />
                          <span>Normal</span>
                        </span>
                      );
                    }

                    return (
                      <div key={param.id} className="grid grid-cols-12 gap-2 items-center px-4 py-2 hover:bg-slate-50/30 transition-colors">
                        
                        {/* 1. Parameter Name */}
                        <div className="col-span-4 select-none">
                          <h4 className="text-xs font-bold text-slate-800">{param.name}</h4>
                        </div>

                        {/* 2. Reference Range / Unit */}
                        <div className="col-span-3 text-xs select-none">
                          <span className="font-bold text-slate-700">{rangeStr || 'Qualitative'}</span>
                          {param.unit && <span className="text-slate-400 font-medium ml-1">{param.unit}</span>}
                        </div>

                        {/* 3. Parameter Inputs according to types */}
                        <div className="col-span-4">
                          
                          {/* TYPE 1: Numeric Input */}
                          {param.type === 'number' && (
                            <input
                              type="text"
                              value={rawVal}
                              onChange={(e) => handleValueChange(param.id, e.target.value)}
                              placeholder={`Enter numeric ${param.unit}`}
                              className={`w-44 px-2.5 py-1.5 bg-slate-50 border rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 transition-all ${borderClass} ${textClass}`}
                            />
                          )}

                          {/* TYPE 2 / 3: Dropdown Selector */}
                          {param.type === 'dropdown' && (
                            <select
                              value={rawVal}
                              onChange={(e) => handleValueChange(param.id, e.target.value)}
                              className="w-44 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all"
                            >
                              <option value="">Select Result</option>
                              {(param.options ? JSON.parse(param.options) : []).map((opt: string) => (
                                <option key={opt} value={opt}>{opt}</option>
                              ))}
                            </select>
                          )}

                          {/* TYPE 4: Multi-column Test Input */}
                          {param.type === 'multicolumn' && (() => {
                            const cols = param.columns ? JSON.parse(param.columns) : [];
                            let parsedObj: { [col: string]: string } = {};
                            try {
                              parsedObj = rawVal ? JSON.parse(rawVal) : {};
                            } catch (e) {
                              parsedObj = {};
                            }

                            return (
                              <div className="flex flex-wrap gap-2 items-center">
                                {cols.map((col: string) => (
                                  <div key={col} className="flex flex-col items-center border border-slate-100 bg-slate-50/50 p-1 rounded-md">
                                    <span className="text-[8px] font-extrabold text-slate-400 uppercase mb-0.5 select-none">{col}</span>
                                    <input
                                      type="text"
                                      value={parsedObj[col] || ''}
                                      onChange={(e) => handleMulticolumnChange(param.id, col, e.target.value, cols)}
                                      placeholder="Nil"
                                      className="w-14 px-1.5 py-0.5 border border-slate-200 bg-white rounded text-[10px] font-bold text-slate-800 text-center focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all"
                                    />
                                  </div>
                                ))}
                              </div>
                            );
                          })()}

                          {/* TYPE 5: Free Text Input */}
                          {param.type === 'text' && (
                            <textarea
                              value={rawVal}
                              onChange={(e) => handleValueChange(param.id, e.target.value)}
                              placeholder="Enter diagnostic summary or pathology impression..."
                              rows={2}
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all resize-none"
                            />
                          )}

                          {/* TYPE 6: Checkbox fields */}
                          {param.type === 'checkbox' && (
                            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={rawVal === 'Reactive' || rawVal === 'Yes'}
                                onChange={(e) => handleValueChange(param.id, e.target.checked ? 'Reactive' : 'Non-Reactive')}
                                className="w-4 h-4 text-blue-600 bg-slate-50 border-slate-200 rounded focus:ring-blue-600 focus:ring-1"
                              />
                              <span className="text-xs font-bold text-slate-600">
                                {rawVal === 'Reactive' || rawVal === 'Yes' ? 'Reactive / Positive' : 'Non-Reactive / Negative'}
                              </span>
                            </label>
                          )}

                        </div>

                        {/* 4. Flag Display column */}
                        <div className="col-span-1 text-right select-none">
                          {flagBadge}
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white border border-slate-200 border-dashed rounded-xl py-12 text-center text-slate-400 select-none shadow-sm">
              <Activity className="w-8 h-8 mx-auto text-slate-300 animate-pulse mb-2" />
              <p className="text-xs font-semibold italic">No templates defined for category {activeTab}.</p>
            </div>
          )}
        </div>

      </form>

      {/* 4. Dense Sticky/Persistent Bottom Action Bar */}
      <div className="sticky bottom-0 bg-slate-900 border-t border-slate-800 z-30 p-3.5 -mx-6 -mb-6 md:rounded-b-2xl flex justify-between items-center text-white select-none">
        
        {/* Help block / Shortcuts indicator */}
        <div className="hidden lg:flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-wider pl-2">
          <HelpCircle className="w-4 h-4 text-slate-500" />
          <span>Keyboard Tip: Press Enter to move to next field</span>
        </div>

        {/* Buttons layout */}
        <div className="flex items-center gap-2.5 w-full lg:w-auto justify-between lg:justify-end">
          
          {/* Refresh Action */}
          <button
            type="button"
            onClick={handleRefreshCategory}
            className="flex items-center gap-1.5 py-2 px-4 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] border border-slate-700 text-xs font-bold rounded-lg cursor-pointer transition-all"
            title="Clear current tab values"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Clear Tab</span>
          </button>

          {/* Delete Action (Draft edit mode only) */}
          {report && (
            <button
              type="button"
              onClick={handleDeleteReport}
              disabled={isPending}
              className="flex items-center gap-1.5 py-2 px-4 bg-red-950/60 hover:bg-red-900 active:scale-[0.98] border border-red-900/60 text-red-200 text-xs font-bold rounded-lg cursor-pointer transition-all disabled:opacity-50"
              title="Delete this draft report"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>Delete Draft</span>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            {/* Save Draft Action */}
            <button
              type="button"
              onClick={() => triggerSubmitAction(false)}
              disabled={isPending}
              className="flex items-center gap-1.5 py-2 px-4.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 active:scale-[0.98] text-white font-extrabold text-xs rounded-lg cursor-pointer transition-all shadow shadow-blue-500/10"
              title="Save pathology values to database as a draft"
            >
              {isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{report ? 'Update Draft' : 'Save Draft'}</span>
            </button>

            {/* Complete & Release Action */}
            <button
              type="button"
              onClick={() => triggerSubmitAction(true)}
              disabled={isPending}
              className="flex items-center gap-1.5 py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 active:scale-[0.98] text-white font-extrabold text-xs rounded-lg cursor-pointer transition-all shadow shadow-emerald-500/10"
              title="Save values, compile branded PDF, and email/whatsapp the patient"
            >
              {isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Verify & Release</span>
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
