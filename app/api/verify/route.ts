import { NextResponse } from 'next/server'

// Old approve/reject links carried no face-gated authorization. Keep history, retire the writer.
function retired() {
  return NextResponse.json({ error: 'Legacy payment links are no longer accepted. Start a new checkout in the store.' },
    { status: 410, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })
}
export function GET() { return retired() }
export function POST() { return retired() }
