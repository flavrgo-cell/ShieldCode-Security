import { NextResponse } from 'next/server'

// The old masked-card directory is not an issuer-authorized enrollment registry.
function retired() {
  return NextResponse.json({ error: 'LEGACY_CARD_ROUTE', message: 'Use the authenticated biometric card directory.' },
    { status: 410, headers: { 'Cache-Control': 'no-store' } })
}
export function GET() { return retired() }
export function POST() { return retired() }
export function DELETE() { return retired() }
