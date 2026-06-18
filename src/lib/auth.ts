'use server';

import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import * as bcrypt from 'bcryptjs';
import { prisma } from './prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'preven-lis-vcl-super-secret-jwt-key-change-this-in-production-2026';
const key = new TextEncoder().encode(JWT_SECRET);
const COOKIE_NAME = 'preven_lis_session';

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1d')
    .sign(key);
}

export async function decrypt(input: string) {
  try {
    const { payload } = await jwtVerify(input, key, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME)?.value;
  if (!session) return null;

  const payload = await decrypt(session);
  if (!payload || typeof payload !== 'object') return null;

  return {
    id: payload.id as string,
    username: payload.username as string,
    name: payload.name as string,
  };
}

export async function login(prevState: any, formData: FormData) {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  if (!username || !password) {
    return { error: 'Please enter both username and password.' };
  }

  try {
    // 1. Fetch user from DB
    const user = await prisma.staffUser.findUnique({
      where: { username: username.toLowerCase().trim() },
    });

    if (!user) {
      return { error: 'Invalid username or password.' };
    }

    // 2. Validate password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return { error: 'Invalid username or password.' };
    }

    // 3. Generate session JWT
    const sessionPayload = {
      id: user.id,
      username: user.username,
      name: user.name,
    };
    const sessionToken = await encrypt(sessionPayload);

    // 4. Set secure HTTP-only cookie
    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24, // 1 day
    });

    return { success: true };
  } catch (error) {
    console.error('Login error:', error);
    return { error: 'An unexpected error occurred during login. Please try again.' };
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, '', {
    path: '/',
    maxAge: 0,
  });
  return { success: true };
}
