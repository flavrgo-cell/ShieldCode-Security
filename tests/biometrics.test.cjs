// Run with `npm run test:biometrics`. Only compiled-in-memory modules and synthetic fixtures are used.
'use strict'
const { readFileSync } = require('node:fs')
const { randomBytes, randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')
const test = require('node:test')
const ts = require('typescript')
require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), { fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } })
  module._compile(outputText, filename)
}
const policy = require('../lib/biometrics/policy.ts')
const { BiometricFlow, safeCard } = require('../lib/biometrics/flow.ts')
const { DemoStore } = require('../lib/biometrics/storage.ts')
const { BrokerCapture, demoCapture, limitedJson } = require('../lib/biometrics/provider.ts')
const { isLocalBiometricDemo } = require('../lib/biometrics/demo-mode.ts')
const { cues, MotionCheck } = require('../lib/biometrics/scan-geometry.ts')
const { STORE_PRODUCTS, STORE_MERCHANT } = require('../lib/store-products.ts')

const synthetic = (difference = 0) => [.6, difference, ...Array(126).fill(0)]
const frames = (difference = 0) => Array.from({ length: 3 }, () => synthetic(difference))
const stamp = 'ختم Fixture 1'
const fixtureModel = 'fixture-model-v1'
const doesReject = (promise, code) => assert.rejects(promise, { code })

async function fixture(options = {}) {
  let clock = Math.floor(Date.now() / 1000) * 1000
  let proof = () => ({ state: 'passed', model: fixtureModel, frames: frames() })
  const store = new DemoStore()
  const actor = { owner: randomUUID(), session: randomUUID(), email: 'owner@example.test' }
  store.touch(actor.owner, clock)
  const [card, alternateCard] = await store.cards(actor.owner)
  const sent = [], alerts = []
  let beginCalls = 0, proofCalls = 0
  const capture = options.demo ? demoCapture : {
    async begin() { beginCalls++; return { id: 'fixture-capture-1', url: 'https://camera.example.test/session' } },
    async result(...args) { proofCalls++; return proof(...args) },
  }
  const keys = { challenge: randomBytes(32), otp: randomBytes(32), vault: randomBytes(32) }
  const flow = new BiometricFlow({ store, capture, keys, demo: Boolean(options.demo), limits: { match: .48, retry: .56 },
    now: () => clock, postman: {
      async otp(a, row, c, seal, code) { sent.push({ to: a.email, id: row.id, card: c.id, seal, code }); return options.mail !== false },
      async alert(a, row, c, seal) { alerts.push({ to: a.email, id: row.id, card: c.id, seal }); if (options.alert === false) throw new Error('test delivery failure') },
    } })
  const start = () => flow.start(actor, { cardId: card.id, purpose: 'enroll', consent: true })
  const enroll = async () => {
    const first = await start()
    return flow.complete(actor, { purpose: 'enroll', token: first.token, seal: stamp, ...(options.demo ? { frames: frames() } : {}) })
  }
  const checkout = (retryOf, product = STORE_PRODUCTS[0].id) => flow.start(actor, { cardId: card.id, purpose: 'checkout', productId: product, retryOf })
  const finish = (session, more = {}) => flow.complete(actor, { purpose: 'checkout', token: session.token,
    ...(options.demo ? { frames: frames() } : {}), ...more })
  const read = session => store.read(actor, session.id)
  return { actor, card, alternateCard, store, flow, keys, start, enroll, checkout, finish, read, sent, alerts,
    setProof(value) { proof = value }, proofCalls: () => proofCalls, beginCalls: () => beginCalls, advance: ms => { clock += ms }, now: () => clock }
}

test('quality cues use 68 valid points and do not invent an eye ratio from a collapsed eye', () => {
  const p = Array.from({ length: 68 }, () => ({ x: 0, y: 0 }))
  p[16].x = 100; p[30].x = 50
  for (const [j, x] of [[36, 20], [42, 60]]) {
    for (const [k, point] of [[0, [0, 0]], [1, [5, -4]], [2, [15, -4]], [3, [20, 0]], [4, [15, 4]], [5, [5, 4]]]) {
      p[j + k] = { x: x + point[0], y: point[1] }
    }
  }
  assert.deepEqual(cues(p), { yaw: .5, ear: .4 })
  p[39] = p[36]
  assert.equal(cues(p), null)
  assert.equal(cues(p.slice(0, 67)), null)
})

test('demo motion needs alignment, a timed blink and a sustained ordered head turn', () => {
  const motion = new MotionCheck(['blink', 'left'])
  motion.read(0, .5, .31); motion.read(260, .5, .31)
  motion.read(300, .5, .31); motion.read(340, .5, .17); motion.read(380, .5, .32)
  assert.equal(motion.step, 0)
  motion.read(500, .5, .17); motion.read(665, .5, .32)
  assert.equal(motion.step, 1)
  motion.read(850, .76, .32); motion.read(1040, .76, .32); motion.read(1130, .5, .32)
  assert.equal(motion.step, 2)
})

test('descriptor guards reject wrong dimensions, nonfinite values, and zero norm', () => {
  for (const invalid of [[], synthetic().fill(0), synthetic(NaN), synthetic(Infinity), synthetic(5), Array(128)]) {
    assert.throws(() => policy.descriptor(invalid), { code: 'INVALID_DESCRIPTOR' })
  }
  assert.throws(() => policy.averageFrame([synthetic(), synthetic()]), { code: 'INVALID_DESCRIPTOR' })
  assert.deepEqual(policy.averageFrame(frames()), synthetic())
})

test('matching uses Euclidean distance and the exact boundary classifications', () => {
  const limits = { match: .48, retry: .56 }
  assert.equal(policy.distance(synthetic(.5), synthetic()), .5)
  for (const [distance, expected] of [[0, 'match'], [.48, 'match'], [.48001, 'retry'], [.56, 'retry'], [.56001, 'mismatch']]) {
    assert.equal(policy.matchResult(distance, limits), expected)
  }
})

test('encrypted vectors and personal seal are authenticated and scoped to card, holder, and model', () => {
  const key = randomBytes(32)
  const context = `shieldcode/profile/v1:${randomUUID()}:${randomUUID()}:${fixtureModel}`
  const stored = policy.encryptProfile(key, context, synthetic(), stamp)
  assert.notEqual(stored, policy.encryptProfile(key, context, synthetic(), stamp))
  assert.ok(!stored.includes(stamp))
  assert.deepEqual(policy.decryptProfile(key, context, stored), { vector: synthetic(), seal: stamp })
  assert.throws(() => policy.decryptProfile(key, `${context}:other`, stored), { code: 'VAULT_UNAVAILABLE' })
  assert.throws(() => policy.decryptProfile(randomBytes(32), context, stored), { code: 'VAULT_UNAVAILABLE' })
})

test('HMAC separates checkout context and does not store a plain OTP', () => {
  const key = randomBytes(32), code = policy.generateOtp()
  assert.match(code, /^[0-9]{6}$/)
  assert.match(policy.otpDigest(key, ['order-a', 20], code), /^[a-f0-9]{64}$/)
  assert.equal(policy.matchesOtp(policy.otpDigest(key, ['order-a', 20], code), policy.otpDigest(key, ['order-b', 20], code)), false)
})

test('enrollment requires consent and protected checkout requires an enrolled owned card', async () => {
  const f = await fixture()
  await doesReject(f.checkout(), 'ENROLLMENT_REQUIRED')
  await doesReject(f.flow.start(f.actor, { cardId: f.card.id, purpose: 'enroll', consent: false }), 'CONSENT_REQUIRED')
  assert.equal(f.beginCalls(), 0)
  assert.equal((await f.enroll()).state, 'enrolled')
  assert.equal(f.sent.length, 0)
  const saved = await f.store.card(f.actor.owner, f.card.id)
  assert.ok(saved.face_ciphertext && saved.enrolled_at)
  assert.deepEqual(Object.keys(safeCard(saved)).sort(), ['enrolledAt', 'id', 'label', 'last4', 'rail'])
  await doesReject(f.start(), 'ALREADY_ENROLLED')
})

test('failed holder verification during enrollment does not store a template', async () => {
  const f = await fixture()
  f.setProof(() => ({ state: 'failed' }))
  assert.equal((await f.enroll()).state, 'biometric_failed')
  assert.equal((await f.store.card(f.actor.owner, f.card.id)).face_ciphertext, null)
  assert.equal(f.sent.length, 0)
})

test('expiry during enrollment does not leave a partial profile', async () => {
  const f = await fixture()
  f.setProof(() => { f.advance(policy.CHALLENGE_MS); return { state: 'passed', model: fixtureModel, frames: frames() } })
  await doesReject(f.enroll(), 'CHALLENGE_STALE')
  assert.equal((await f.store.card(f.actor.owner, f.card.id)).enrolled_at, null)
})

test('JWT is purpose-bound, session-bound and expires before any OTP is produced', async () => {
  const f = await fixture(); await f.enroll()
  const start = await f.checkout()
  const otherSession = { ...f.actor, session: randomUUID() }
  const otherOwner = { ...f.actor, owner: randomUUID() }
  await doesReject(f.flow.start(otherOwner, { cardId: f.card.id, productId: STORE_PRODUCTS[0].id, purpose: 'checkout' }), 'CARD_NOT_AVAILABLE')
  await doesReject(f.flow.complete(otherSession, { purpose: 'checkout', token: start.token }), 'CHALLENGE_STALE')
  await doesReject(f.flow.complete(f.actor, { purpose: 'enroll', token: start.token, seal: stamp }), 'INVALID_CHALLENGE')
  f.advance(policy.CHALLENGE_MS)
  await doesReject(f.finish(start), 'CHALLENGE_EXPIRED')
  assert.equal(f.sent.length, 0)
})

test('live checkout rejects browser frames before contacting the result provider', async () => {
  const f = await fixture(); await f.enroll()
  const start = await f.checkout(), calls = f.proofCalls()
  await doesReject(f.finish(start, { frames: frames() }), 'INVALID_INPUT')
  assert.equal(f.proofCalls(), calls)
  assert.equal(f.sent.length, 0)
  assert.equal((await f.read(start)).status, 'capture')
})

test('pending and failed liveness results do not open OTP; polling observes cooldown', async () => {
  const f = await fixture(); await f.enroll()
  const start = await f.checkout()
  f.setProof(() => ({ state: 'pending' }))
  assert.deepEqual(await f.finish(start), { state: 'pending' })
  const calls = f.proofCalls()
  f.setProof(() => ({ state: 'failed' }))
  assert.deepEqual(await f.finish(start), { state: 'pending' })
  assert.equal(f.proofCalls(), calls)
  f.advance(policy.RESULT_COOLDOWN_MS)
  assert.equal((await f.finish(start)).state, 'biometric_failed')
  assert.equal((await f.read(start)).liveness_verified, false)
  assert.equal(f.sent.length, 0)
  assert.equal(f.alerts.length, 0)
  await doesReject(f.finish(start), 'CHALLENGE_STALE')
})

test('broker failures, malformed samples and model changes never send an OTP', async () => {
  for (const [answer, code] of [[() => { throw new policy.BioError('VERIFIER_UNAVAILABLE', 503) }, 'VERIFIER_UNAVAILABLE'],
    [() => ({ state: 'passed', model: fixtureModel, frames: [[]] }), 'INVALID_DESCRIPTOR'],
    [() => ({ state: 'passed', model: 'new-version', frames: frames() }), 'MODEL_CHANGED']]) {
    const f = await fixture(); await f.enroll()
    const start = await f.checkout(); f.setProof(answer)
    await doesReject(f.finish(start), code)
    assert.equal((await f.read(start)).status, 'unavailable')
    assert.equal(f.sent.length, 0)
  }
})

test('a mismatch blocks the checkout and attempts one owner alert, even when alert delivery fails', async () => {
  const f = await fixture({ alert: false }); await f.enroll()
  const start = await f.checkout()
  f.setProof(() => ({ state: 'passed', model: fixtureModel, frames: frames(.70) }))
  assert.deepEqual(await f.finish(start), { state: 'biometric_failed' })
  assert.equal(f.sent.length, 0)
  assert.deepEqual(f.alerts, [{ to: f.actor.email, id: start.id, card: f.card.id, seal: stamp }])
  assert.equal((await f.read(start)).otp_hmac_sha256, null)
  await doesReject(f.finish(start), 'CHALLENGE_STALE')
  assert.equal(f.alerts.length, 1)
})

test('the gray zone allows only one scoped retry for a checkout', async () => {
  const f = await fixture(); await f.enroll()
  const start = await f.checkout()
  f.setProof(() => ({ state: 'passed', model: fixtureModel, frames: frames(.52) }))
  const retry = await f.finish(start)
  assert.deepEqual(retry, { state: 'retry', retryOf: start.id })
  await doesReject(f.checkout(retry.retryOf, STORE_PRODUCTS[1].id), 'ATTEMPTS_LIMIT')
  const second = await f.checkout(retry.retryOf)
  await doesReject(f.checkout(retry.retryOf), 'ATTEMPTS_LIMIT')
  assert.deepEqual(await f.finish(second), { state: 'biometric_failed' })
  assert.equal(f.sent.length + f.alerts.length, 0)
})

test('checkout amount comes from the catalogue and new starts are capped per owner', async () => {
  const f = await fixture(); await f.enroll()
  await doesReject(f.checkout(undefined, '1'), 'INVALID_PRODUCT')
  for (let i = 0; i < 3; i++) assert.equal((await f.checkout()).amountDzd, STORE_PRODUCTS[0].price)
  await doesReject(f.checkout(), 'ATTEMPTS_LIMIT')
  const history = await f.store.audit(f.actor.owner)
  assert.equal(history.length, 3)
  assert.ok(history.every(row => !('nonce' in row) && !('otp_hmac_sha256' in row)))
  f.advance(policy.RATE_WINDOW_MS + 5)
  assert.equal((await f.checkout()).state, 'capture')
})

test('OTP delivery rejection closes the session and removes the OTP digest', async () => {
  const f = await fixture({ mail: false }); await f.enroll()
  const start = await f.checkout()
  await doesReject(f.finish(start), 'DELIVERY_UNAVAILABLE')
  const a = await f.read(start)
  assert.equal(a.status, 'unavailable'); assert.equal(a.otp_hmac_sha256, null)
  await doesReject(f.flow.confirm(f.actor, { id: start.id, otp: f.sent[0].code }), 'OTP_UNAVAILABLE')
})

test('matching proof sends one OTP to the verified account, then one confirmation yields a no-charge receipt', async () => {
  const f = await fixture(); await f.enroll()
  const start = await f.checkout(), otp = await f.finish(start)
  assert.deepEqual(Object.keys(otp).sort(), ['demo', 'expiresAt', 'id', 'state'])
  assert.equal(otp.state, 'otp_sent')
  assert.equal(Date.parse(otp.expiresAt), f.now() + policy.OTP_MS)
  const [{ to, code }] = f.sent
  assert.equal(to, f.actor.email)
  assert.match((await f.read(start)).otp_hmac_sha256, /^[a-f0-9]{64}$/)
  await doesReject(f.flow.confirm({ ...f.actor, session: randomUUID() }, { id: start.id, otp: code }), 'OTP_UNAVAILABLE')
  await doesReject(f.flow.confirm({ ...f.actor, email: 'changed@example.test' }, { id: start.id, otp: code }), 'INVALID_OTP')
  const receipt = await f.flow.confirm(f.actor, { id: start.id, otp: code })
  assert.equal(receipt.state, 'verified'); assert.equal(receipt.paymentCaptured, false)
  assert.equal(receipt.merchant, STORE_MERCHANT); assert.equal(receipt.amountDzd, STORE_PRODUCTS[0].price)
  assert.equal((await f.read(start)).otp_hmac_sha256, null)
  await doesReject(f.flow.confirm(f.actor, { id: start.id, otp: code }), 'OTP_UNAVAILABLE')
})

test('an expired or locked OTP cannot produce a receipt', async () => {
  const f = await fixture(); await f.enroll()
  const first = await f.checkout(); await f.finish(first)
  let code = f.sent[0].code
  f.advance(policy.OTP_MS)
  await doesReject(f.flow.confirm(f.actor, { id: first.id, otp: code }), 'OTP_UNAVAILABLE')
  const second = await f.checkout(); await f.finish(second)
  code = f.sent[1].code
  const wrong = code === '000000' ? '000001' : '000000'
  for (let i = 0; i < 3; i++) {
    await doesReject(f.flow.confirm(f.actor, { id: second.id, otp: wrong }), i < 2 ? 'INVALID_OTP' : 'OTP_UNAVAILABLE')
  }
  await doesReject(f.flow.confirm(f.actor, { id: second.id, otp: code }), 'OTP_UNAVAILABLE')
  assert.equal((await f.read(second)).status, 'locked')
})

test('parallel checks and parallel OTP submissions yield at most one mail and one receipt', async () => {
  const f = await fixture(); await f.enroll()
  const start = await f.checkout(), calls = f.proofCalls()
  const verdicts = await Promise.allSettled(Array.from({ length: 6 }, () => f.finish(start)))
  assert.equal(verdicts.filter(v => v.value?.state === 'otp_sent').length, 1)
  assert.equal(f.sent.length, 1); assert.equal(f.proofCalls(), calls + 1)
  const receipts = await Promise.allSettled(Array.from({ length: 6 }, () => f.flow.confirm(f.actor, { id: start.id, otp: f.sent[0].code })))
  assert.equal(receipts.filter(v => v.value?.state === 'verified').length, 1)
})

test('local demo uses synthetic cards and explicit loopback development mode only', async () => {
  const env = { NODE_ENV: 'development', SHIELD_BIOMETRIC_LOCAL_DEMO: '1' }
  assert.equal(isLocalBiometricDemo('127.0.0.1:3000', env), true)
  assert.equal(isLocalBiometricDemo('[::1]:3000', env), true)
  assert.equal(isLocalBiometricDemo('localhost.example.test', env), false)
  for (const extra of [{ VERCEL: '1' }, { NODE_ENV: 'production' }, { SHIELD_BIOMETRIC_LIVE: '1' }, { SHIELD_BIOMETRIC_LOCAL_DEMO: '0' }]) {
    assert.equal(isLocalBiometricDemo('localhost:3000', { ...env, ...extra }), false)
  }
  const f = await fixture({ demo: true }); await f.enroll()
  const start = await f.checkout()
  assert.equal(start.demo, true); assert.equal(start.captureUrl, null)
  assert.equal((await f.finish(start)).demo, true)
})

test('broker result is bound to the exact session, nonce, actions, model and issuer subject', async t => {
  const rid = 'capture-testing-only', now = new Date(), expiry = new Date(+now + 90_000).toISOString()
  const row = { vendor_id: rid, created_at: new Date(+now - 1000).toISOString(), expires_at: expiry, nonce: 'fixture-nonce',
    purpose: 'enroll', actions: ['blink', 'right'] }
  const card = { issuer_ref: 'issuer-verified-fixture' }
  const passed = { id: rid, nonce: row.nonce, actions: row.actions, purpose: row.purpose,
    state: 'passed', completedAt: now.toISOString(), model: fixtureModel, frames: frames(),
    padVerified: true, holderVerified: true, issuerSubjectRef: card.issuer_ref }
  const broker = new BrokerCapture(new URL('https://broker.example.test'), '<in-memory fixture>', 'https://camera.example.test', fixtureModel)
  let payload = passed
  const mocked = t.mock.method(globalThis, 'fetch', async (_url, init) => {
    assert.equal(init.redirect, 'error'); assert.equal(init.cache, 'no-store')
    return Response.json(payload)
  })
  assert.equal((await broker.result(row, card)).state, 'passed')
  for (const patch of [{ padVerified: false }, { holderVerified: false }, { actions: ['right', 'blink'] }, { issuerSubjectRef: 'another-subject' }]) {
    payload = { ...passed, ...patch }
    assert.equal((await broker.result(row, card)).state, 'failed')
  }
  for (const patch of [{ id: 'not-this-session' }, { nonce: 'nonce-from-another-session' }, { model: 'unsupported-v2' }, { completedAt: '2021-01-01' }, { purpose: 'checkout' }]) {
    payload = { ...passed, ...patch }
    await doesReject(broker.result(row, card), 'VERIFIER_UNAVAILABLE')
  }
  payload = { id: rid, captureUrl: 'https://wrong-origin.example.test/session' }
  await doesReject(broker.begin(row, card), 'VERIFIER_UNAVAILABLE')
  payload = { id: rid, captureUrl: 'https://camera.example.test/session' }
  assert.deepEqual(await broker.begin(row, card), { id: rid, url: payload.captureUrl })
  assert.equal(mocked.mock.calls.length, 12)
})

test('bounded JSON rejects a malformed body or a body outside the allowed size', async () => {
  assert.deepEqual(await limitedJson(Response.json({ ok: true }), 100), { ok: true })
  await doesReject(limitedJson(new Response('['), 100), 'INVALID_INPUT')
  await doesReject(limitedJson(new Response('a'.repeat(101)), 100), 'INVALID_INPUT')
})

test('HTTP gate keeps demo output local, rejects unrelated fields and requires owner session for the inbox', async t => {
  const Module = require('node:module')
  const realLoad = Module._load
  const noExternal = () => { throw new Error('test must not call Supabase') }
  class StubResponse extends Response {
    static json(value, init) {
      const out = Response.json(value, init)
      out.cookies = { set(name, value) { out.headers.set('Set-Cookie', `${name}=${value}`) } }
      return out
    }
  }
  t.mock.method(Module, '_load', function (id, parent, isMain) {
    if (id === 'next/server') return { NextResponse: StubResponse }
    if (id === '@/lib/supabase/api') return { getServerSupabase: noExternal, normalizeSupabaseProjectUrl: noExternal }
    if (id === '@/lib/supabase/server') return { createClient: noExternal }
    return realLoad.call(this, id, parent, isMain)
  })
  const { biometricRequest } = require('../lib/biometrics/http.ts')
  const flags = ['NODE_ENV', 'SHIELD_BIOMETRIC_LIVE', 'SHIELD_BIOMETRIC_LOCAL_DEMO', 'VERCEL', 'SHIELD_BIO_APP_ORIGIN']
  const saved = flags.map(name => process.env[name])
  t.after(() => flags.forEach((name, i) => { if (saved[i] === undefined) delete process.env[name]; else process.env[name] = saved[i] }))
  process.env.NODE_ENV = 'development'
  delete process.env.SHIELD_BIOMETRIC_LIVE
  delete process.env.VERCEL
  process.env.SHIELD_BIOMETRIC_LOCAL_DEMO = '1'
  const browser = 'http://127.0.0.1:3000'
  const call = (op, { cookie, json, query = '', origin = browser } = {}) => {
    const nextUrl = new URL(`${browser}/api/v1/biometrics/${op}${query}`)
    const req = new Request(nextUrl, { method: json ? 'POST' : 'GET',
      headers: { host: nextUrl.host, origin, ...(json ? { 'content-type': 'application/json' } : {}) },
      ...(json ? { body: JSON.stringify(json) } : {}) })
    Object.assign(req, { nextUrl, cookies: { get: () => cookie ? { value: cookie } : undefined } })
    return biometricRequest(req, op)
  }
  const list = await call('cards')
  assert.equal(list.status, 200)
  const cookie = list.headers.get('set-cookie').split('=')[1]
  const { cards: [card] } = await list.json()
  const csrf = await call('challenge', { cookie, json: { cardId: card.id, consent: true }, origin: 'https://different.example.test' })
  assert.equal(csrf.status, 403)
  assert.equal((await call('checkout', { cookie, json: { cardId: card.id, productId: 1, amount: 1 } })).status, 400)
  const enroll = await (await call('challenge', { cookie, json: { cardId: card.id, consent: true } })).json()
  assert.equal((await call('enroll', { cookie, json: { token: enroll.token, seal: stamp, frames: frames() } })).status, 200)
  const start = await (await call('checkout', { cookie, json: { cardId: card.id, productId: 1 } })).json()
  const query = `?id=${start.id}`
  assert.equal((await call('inbox', { cookie, query })).status, 404)
  const completed = await (await call('verify', { cookie, json: { token: start.token, frames: frames() } })).json()
  assert.equal(completed.state, 'otp_sent'); assert.ok(!('code' in completed))
  assert.equal((await call('inbox', { cookie: randomUUID(), query })).status, 404)
  const { code } = await (await call('inbox', { cookie, query })).json()
  assert.match(code, /^[0-9]{6}$/)
  const confirmation = await (await call('confirm', { cookie, json: { id: start.id, otp: code } })).json()
  assert.equal(confirmation.paymentCaptured, false)
  assert.equal((await call('inbox', { cookie, query })).status, 404)
  process.env.NODE_ENV = 'production'
  assert.equal((await call('inbox', { cookie, query })).status, 404)
  assert.equal((await call('cards', { cookie })).status, 503)
})
