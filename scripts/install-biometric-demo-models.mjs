import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Expected bytes from published @vladmandic/face-api@1.7.15 UNPKG metadata.
const pinned = {
  'dist/face-api.js': 'AWD3rzqMeM7ORcfsx2U4O610vs/UOLt4fN1iey1vLPY=',
  'model/tiny_face_detector_model.bin': 't1A8598xA5scQzFqm4Zcq2pw3XSMxgLT+ii1UVA8OHE=',
  'model/tiny_face_detector_model-weights_manifest.json': 'XRr0hJrEjVuYX0qbFgEMUSNT3db8xj1Q/QvJ6eZCluU=',
  'model/face_landmark_68_tiny_model.bin': 'uY6fL32nb4pt2pdBo27UhbIkuInVUt4rLBuxYhf2e/w=',
  'model/face_landmark_68_tiny_model-weights_manifest.json': 'mhpd0Z/YFP1QlcPLWPjg0xk7jFuaZxWzCmnVWa6jGtQ=',
  'model/face_recognition_model.bin': 'tBPkINaECyd1+6MgCNtvPN2wfUhZZ/tCz883nBaoxYk=',
  'model/face_recognition_model-weights_manifest.json': 'y6/6UBsLknWhK2M1emhD5+MMBU4ckVHhpfh5sm4ymGs=',
}

try {
  if (process.argv.length !== 3) throw new Error('Provide the extracted package directory for @vladmandic/face-api@1.7.15.')
  const source = resolve(process.argv[2])
  const packageJson = JSON.parse(await readFile(resolve(source, 'package.json'), 'utf8'))
  if (packageJson.name !== '@vladmandic/face-api' || packageJson.version !== '1.7.15') throw new Error('Unexpected package name or version.')
  const files = await Promise.all(Object.entries(pinned).map(async ([name, expected]) => {
    const data = await readFile(resolve(source, name))
    const got = createHash('sha256').update(data).digest('base64')
    if (expected !== got) throw new Error(`Integrity mismatch: ${name}`)
    return [basename(name), data]
  }))
  const license = await readFile(resolve(source, 'LICENSE'))
  const out = resolve(dirname(fileURLToPath(import.meta.url)), '../public/biometric-demo/face-api-1.7.15')
  await mkdir(out, { recursive: true })
  await Promise.all([...files, ['LICENSE', license]].map(([name, data]) => writeFile(resolve(out, name), data)))
  console.log('Verified and installed local camera demo assets from @vladmandic/face-api@1.7.15.')
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Demo asset installation failed.')
  process.exitCode = 1
}
