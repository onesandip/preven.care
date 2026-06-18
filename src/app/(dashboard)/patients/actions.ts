'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { sendWelcomeEmail } from '@/services/email';
import { sendWhatsAppWelcome } from '@/services/whatsapp';

export async function createPatient(prevState: any, formData: FormData) {
  const name = formData.get('name') as string;
  const ageStr = formData.get('age') as string;
  const gender = formData.get('gender') as string;
  const phone = formData.get('phone') as string;
  const email = formData.get('email') as string;
  const address = formData.get('address') as string;
  const referringDoctor = formData.get('referringDoctor') as string;

  // 1. Validation
  if (!name || !name.trim()) return { error: 'Patient full name is required.' };
  if (!ageStr) return { error: 'Patient age is required.' };
  
  const age = parseInt(ageStr, 10);
  if (isNaN(age) || age <= 0 || age > 150) {
    return { error: 'Please enter a valid age between 1 and 150.' };
  }

  if (!gender || gender === '') return { error: 'Please select a patient gender.' };
  if (!phone || !phone.trim()) return { error: 'Patient contact phone number is required.' };

  try {
    // 2. Write to DB
    const patient = await prisma.patient.create({
      data: {
        name: name.trim(),
        age,
        gender,
        phone: phone.trim(),
        email: email && email.trim() !== '' ? email.trim() : null,
        address: address && address.trim() !== '' ? address.trim() : null,
        referringDoctor: referringDoctor && referringDoctor.trim() !== '' ? referringDoctor.trim() : null,
      },
    });

    // 3. Send automatic welcome email if email exists
    if (patient.email) {
      await sendWelcomeEmail({
        to: patient.email,
        patientName: patient.name,
        patientPhone: patient.phone,
      });
    }

    // 3.5. Send automatic welcome WhatsApp alert
    if (patient.phone) {
      await sendWhatsAppWelcome({
        phone: patient.phone,
        patientName: patient.name,
      });
    }

    // 4. Revalidate path to refresh server component data
    revalidatePath('/patients');

    return { success: true, patientId: patient.id };
  } catch (error) {
    console.error('Error creating patient:', error);
    return { error: 'An unexpected database error occurred. Please try again.' };
  }
}

export async function sendManualWelcomeEmail(patientId: string) {
  if (!patientId) return { error: 'Patient ID is required.' };

  try {
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      return { error: 'Patient not found.' };
    }

    if (!patient.email || patient.email.trim() === '') {
      return { error: 'This patient does not have a registered email address.' };
    }

    const emailResult = await sendWelcomeEmail({
      to: patient.email,
      patientName: patient.name,
      patientPhone: patient.phone,
    });

    if (!emailResult.success) {
      return { error: emailResult.message };
    }

    return { success: true, message: emailResult.message };
  } catch (error: any) {
    console.error('Error sending welcome email manually:', error);
    return { error: error.message || 'An unexpected error occurred while sending the welcome email.' };
  }
}

export async function sendManualWelcomeWhatsApp(patientId: string) {
  if (!patientId) return { error: 'Patient ID is required.' };

  try {
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      return { error: 'Patient not found.' };
    }

    if (!patient.phone || patient.phone.trim() === '') {
      return { error: 'This patient does not have a registered phone number.' };
    }

    const waResult = await sendWhatsAppWelcome({
      phone: patient.phone,
      patientName: patient.name,
    });

    if (!waResult.success) {
      return { error: waResult.message };
    }

    return { success: true, message: waResult.message || 'Welcome WhatsApp sent successfully!' };
  } catch (error: any) {
    console.error('Error sending welcome WhatsApp manually:', error);
    return { error: error.message || 'An unexpected error occurred while sending the welcome WhatsApp.' };
  }
}

