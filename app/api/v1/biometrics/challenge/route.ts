import type { NextRequest } from 'next/server'
import { biometricRequest } from '@/lib/biometrics/http'

export const runtime = 'nodejs'
export const maxDuration = 30
export function POST(request: NextRequest) { return biometricRequest(request, 'challenge') }
