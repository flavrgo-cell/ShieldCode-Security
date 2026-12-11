// A local test session never enables payment or touches Supabase, Vercel, or external mail.
const LOOPBACK = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/i
const PRIVATE_LAN = /^(?:0\.0\.0\.0|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?::[0-9]{1,5})?$/
const TUNNEL = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:lhr\.life|trycloudflare\.com|loca\.lt|ngrok-free\.app)$/i
const VALID_HOST = /^[a-z0-9.-]+(?::[0-9]{1,5})?$|^\[[0-9a-f:]+\](?::[0-9]{1,5})?$/i

export function isLocalBiometricDemo(host: string | null, env = process.env) {
  const h = host ?? ''
  const allowedHost = LOOPBACK.test(h) || (env.SHIELD_BIOMETRIC_DEMO_TUNNEL === '1' && (PRIVATE_LAN.test(h) || TUNNEL.test(h)))
  return env.NODE_ENV === 'development' && env.SHIELD_BIOMETRIC_LOCAL_DEMO === '1' &&
    env.SHIELD_BIOMETRIC_LIVE !== '1' && !env.VERCEL && allowedHost
}

/**
 * Interactive PFE showcase mode for deployed Vercel instances when explicitly enabled
 * (`SHIELD_BIOMETRIC_PFE_DEMO=1`), allowing live 3D Face ID enrollment and blind-merchant
 * fraud checks with persistent Supabase storage while never touching real bank clearing.
 */
export function isInteractiveBiometricsAllowed(host: string | null, env = process.env): boolean {
  if (isLocalBiometricDemo(host, env)) return true
  const h = (host ?? '').trim()
  return env.SHIELD_BIOMETRIC_PFE_DEMO === '1' && env.SHIELD_BIOMETRIC_LIVE !== '1' && VALID_HOST.test(h)
}
