import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Seed Default Staff User
  const adminUsername = 'admin';
  const defaultPassword = 'admin123';
  const hashedPassword = await bcrypt.hash(defaultPassword, 10);

  const staffUser = await prisma.staffUser.upsert({
    where: { username: adminUsername },
    update: {
      password: hashedPassword,
      name: 'Lab Assistant Admin',
    },
    create: {
      username: adminUsername,
      password: hashedPassword,
      name: 'Lab Assistant Admin',
    },
  });

  console.log(`✅ Default Staff User seeded: "${staffUser.username}" / "${defaultPassword}"`);

  // 2. Define Pathology Test Templates
  const testTemplates = [
    {
      name: "Complete Blood Count (CBC)",
      code: "cbc",
      category: "HAEMATOLOGY",
      parameters: [
        { name: "WBC", type: "number", unit: "10^3/uL", normalMin: 3.50, normalMax: 9.50, normalRangeStr: "3.50 - 9.50" },
        { name: "LYM%", type: "number", unit: "%", normalMin: 20.0, normalMax: 40.0, normalRangeStr: "20.0 - 40.0" },
        { name: "GRAN%", type: "number", unit: "%", normalMin: 40.0, normalMax: 70.0, normalRangeStr: "40.0 - 70.0" },
        { name: "MID%", type: "number", unit: "%", normalMin: 1.0, normalMax: 8.0, normalRangeStr: "1.0 - 8.0" },
        { name: "LYM#", type: "number", unit: "10^3/uL", normalMin: 0.60, normalMax: 4.10, normalRangeStr: "0.60 - 4.10" },
        { name: "GRAN#", type: "number", unit: "10^3/uL", normalMin: 2.00, normalMax: 7.80, normalRangeStr: "2.00 - 7.80" },
        { name: "MID#", type: "number", unit: "10^3/uL", normalMin: 0.10, normalMax: 1.80, normalRangeStr: "0.10 - 1.80" },
        { name: "RBC", type: "number", unit: "10^6/uL", normalMin: 4.30, normalMax: 5.80, normalRangeStr: "4.30 - 5.80" },
        { name: "HGB", type: "number", unit: "g/dL", normalMin: 13.0, normalMax: 17.5, normalRangeStr: "13.0 - 17.5" },
        { name: "HCT or PCV", type: "number", unit: "%", normalMin: 40.0, normalMax: 50.0, normalRangeStr: "40.0 - 50.0" },
        { name: "MCV", type: "number", unit: "fL", normalMin: 82.0, normalMax: 100.0, normalRangeStr: "82.0 - 100.0" },
        { name: "MCH", type: "number", unit: "pg", normalMin: 27.0, normalMax: 34.0, normalRangeStr: "27.0 - 34.0" },
        { name: "MCHC", type: "number", unit: "g/dL", normalMin: 31.6, normalMax: 35.4, normalRangeStr: "31.6 - 35.4" },
        { name: "RDW-CV", type: "number", unit: "%", normalMin: 11.0, normalMax: 16.0, normalRangeStr: "11.0 - 16.0" },
        { name: "RDW-SD", type: "number", unit: "fL", normalMin: 35.0, normalMax: 56.0, normalRangeStr: "35.0 - 56.0" },
        { name: "PLT", type: "number", unit: "10^3/uL", normalMin: 125, normalMax: 350, normalRangeStr: "125 - 350" },
        { name: "MPV", type: "number", unit: "fL", normalMin: 6.5, normalMax: 12.0, normalRangeStr: "6.5 - 12.0" },
        { name: "PDW-SD", type: "number", unit: "fL", normalMin: 9.0, normalMax: 17.0, normalRangeStr: "9.0 - 17.0" },
        { name: "PDW-CV", type: "number", unit: "%", normalMin: 10.0, normalMax: 17.9, normalRangeStr: "10.0 - 17.9" },
        { name: "PCT", type: "number", unit: "%", normalMin: 0.108, normalMax: 0.282, normalRangeStr: "0.108 - 0.282" },
        { name: "P-LCR", type: "number", unit: "%", normalMin: 11.0, normalMax: 45.0, normalRangeStr: "11.0 - 45.0" },
        { name: "P-LCC", type: "number", unit: "10^3/uL", normalMin: 30.0, normalMax: 90.0, normalRangeStr: "30.0 - 90.0" },
        { name: "CBC Impression", type: "text", unit: "", normalRangeStr: "Descriptive" }
      ]
    },
    {
      name: "Blood Grouping & Rh Type",
      code: "bg_rh",
      category: "HAEMATOLOGY",
      parameters: [
        { name: "Blood Group", type: "dropdown", unit: "", options: JSON.stringify(["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]), normalRangeStr: "A / B / O / AB" },
        { name: "Rh Type", type: "dropdown", unit: "", options: JSON.stringify(["Positive", "Negative"]), normalRangeStr: "Positive / Negative" }
      ]
    },
    {
      name: "Liver Function Test (LFT)",
      code: "lft",
      category: "BIOCHEMICAL",
      parameters: [
        { name: "SGOT (AST)", type: "number", unit: "U/L", normalMin: 5.0, normalMax: 40.0, normalRangeStr: "5 - 40" },
        { name: "SGPT (ALT)", type: "number", unit: "U/L", normalMin: 7.0, normalMax: 56.0, normalRangeStr: "7 - 56" },
        { name: "Total Bilirubin", type: "number", unit: "mg/dL", normalMin: 0.1, normalMax: 1.2, normalRangeStr: "0.1 - 1.2" }
      ]
    },
    {
      name: "Kidney Function Test (KFT)",
      code: "kft",
      category: "BIOCHEMICAL",
      parameters: [
        { name: "Blood Urea", type: "number", unit: "mg/dL", normalMin: 15.0, normalMax: 45.0, normalRangeStr: "15 - 45" },
        { name: "Serum Creatinine", type: "number", unit: "mg/dL", normalMin: 0.6, normalMax: 1.2, normalRangeStr: "0.6 - 1.2" },
        { name: "Uric Acid", type: "number", unit: "mg/dL", normalMin: 3.5, normalMax: 7.2, normalRangeStr: "3.5 - 7.2" }
      ]
    },
    {
      name: "Lipid Profile",
      code: "lipid",
      category: "BIOCHEMICAL",
      parameters: [
        { name: "Total Cholesterol", type: "number", unit: "mg/dL", normalMin: 100.0, normalMax: 200.0, normalRangeStr: "100 - 200" },
        { name: "Triglycerides", type: "number", unit: "mg/dL", normalMin: 50.0, normalMax: 150.0, normalRangeStr: "50 - 150" },
        { name: "HDL Cholesterol", type: "number", unit: "mg/dL", normalMin: 40.0, normalMax: 60.0, normalRangeStr: "40 - 60" },
        { name: "LDL Cholesterol", type: "number", unit: "mg/dL", normalMin: 50.0, normalMax: 130.0, normalRangeStr: "50 - 130" },
        { name: "VLDL Cholesterol", type: "number", unit: "mg/dL", normalMin: 5.0, normalMax: 40.0, normalRangeStr: "5.0 - 40.0" }
      ]
    },
    {
      name: "HIV Card Test",
      code: "hiv",
      category: "SEROLOGY",
      parameters: [
        { name: "HIV I & II Antibody Test", type: "dropdown", unit: "", options: JSON.stringify(["Negative", "Positive"]), normalRangeStr: "Negative" }
      ]
    },
    {
      name: "Widal Titer Test",
      code: "widal",
      category: "SEROLOGY",
      parameters: [
        { name: "Salmonella Typhi 'O' Titer", type: "multicolumn", unit: "Titer", columns: JSON.stringify(["1:40", "1:80", "1:160", "1:320", "1:640"]), normalRangeStr: "< 1:80" },
        { name: "Salmonella Typhi 'H' Titer", type: "multicolumn", unit: "Titer", columns: JSON.stringify(["1:40", "1:80", "1:160", "1:320", "1:640"]), normalRangeStr: "< 1:80" },
        { name: "Reactive State", type: "checkbox", unit: "", normalRangeStr: "Non-Reactive" }
      ]
    },
    {
      name: "Thyroid Profile (T3, T4, TSH)",
      code: "thyroid",
      category: "THYROID",
      parameters: [
        { name: "Triiodothyronine (T3)", type: "number", unit: "ng/dL", normalMin: 80.0, normalMax: 200.0, normalRangeStr: "80 - 200" },
        { name: "Thyroxine (T4)", type: "number", unit: "ug/dL", normalMin: 4.8, normalMax: 12.0, normalRangeStr: "4.8 - 12.0" },
        { name: "Thyroid Stimulating Hormone (TSH)", type: "number", unit: "uIU/mL", normalMin: 0.45, normalMax: 4.5, normalRangeStr: "0.45 - 4.5", rules: JSON.stringify({
          genderSpecific: {
            "Female": { normalMin: 0.4, normalMax: 4.0, normalRangeStr: "0.4 - 4.0" }
          },
          ageSpecific: [
            { ageMax: 12, normalMin: 0.7, normalMax: 6.4, normalRangeStr: "0.7 - 6.4" }
          ]
        })}
      ]
    },
    {
      name: "Urine Routine Analysis",
      code: "urine",
      category: "URINE",
      parameters: [
        { name: "Color", type: "dropdown", unit: "", options: JSON.stringify(["Pale Yellow", "Dark Yellow", "Straw", "Amber", "Reddish"]), normalRangeStr: "Pale Yellow" },
        { name: "Urine Sugar", type: "dropdown", unit: "", options: JSON.stringify(["Nil", "Trace", "+", "++", "+++", "++++"]), normalRangeStr: "Nil" },
        { name: "Urine Albumin", type: "dropdown", unit: "", options: JSON.stringify(["Nil", "Trace", "+", "++", "+++", "++++"]), normalRangeStr: "Nil" },
        { name: "Pus Cells", type: "number", unit: "/HPF", normalMin: 0.0, normalMax: 5.0, normalRangeStr: "0 - 5" },
        { name: "Epithelial Cells", type: "number", unit: "/HPF", normalMin: 0.0, normalMax: 5.0, normalRangeStr: "0 - 5" }
      ]
    },
    {
      name: "Stool Routine Analysis",
      code: "stool",
      category: "STOOL",
      parameters: [
        { name: "Consistency", type: "dropdown", unit: "", options: JSON.stringify(["Formed", "Semi-formed", "Soft", "Loose", "Watery"]), normalRangeStr: "Formed" },
        { name: "Mucus", type: "dropdown", unit: "", options: JSON.stringify(["Absent", "Present"]), normalRangeStr: "Absent" },
        { name: "Occult Blood", type: "dropdown", unit: "", options: JSON.stringify(["Absent", "Present"]), normalRangeStr: "Absent" },
        { name: "Check For Parasites", type: "checkbox", unit: "", normalRangeStr: "Negative" }
      ]
    }
  ];

  // 3. Upsert Templates into DB
  for (const template of testTemplates) {
    const test = await prisma.test.upsert({
      where: { code: template.code },
      update: {
        name: template.name,
        category: template.category,
      },
      create: {
        name: template.name,
        code: template.code,
        category: template.category,
      },
    });

    console.log(`⚙️ Seeding parameters for test: ${test.name} (${test.code}) under category ${test.category}...`);

    // Clean existing parameters for this test template to prevent duplicates on re-seeding
    await prisma.testParameter.deleteMany({
      where: { testId: test.id },
    });

    // Create parameters
    for (const param of template.parameters) {
      await prisma.testParameter.create({
        data: {
          testId: test.id,
          name: param.name,
          type: param.type,
          options: (param as any).options || null,
          columns: (param as any).columns || null,
          unit: param.unit,
          normalMin: (param as any).normalMin !== undefined ? (param as any).normalMin : null,
          normalMax: (param as any).normalMax !== undefined ? (param as any).normalMax : null,
          normalRangeStr: param.normalRangeStr || null,
          rules: (param as any).rules || null,
        },
      });
    }

    console.log(`   ✅ Test template seeded: ${test.name} with ${template.parameters.length} parameters.`);
  }

  console.log('🎉 Seeding successfully completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
