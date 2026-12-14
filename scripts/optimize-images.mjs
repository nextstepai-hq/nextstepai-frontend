import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(rootDir, 'public')
const manifestPath = path.join(rootDir, 'src', 'generated', 'imageManifest.json')

const TARGET_WIDTHS = [400, 800, 1200]
const IMAGE_EXTENSIONS = /\.(png|jpe?g)$/i
const MIN_WIDTH_FOR_VARIANTS = 200
const MIN_WIDTH_FOR_AVIF = 800
const MIN_BYTES_FOR_AVIF = 100 * 1024

const toPublicUrl = (absolutePath) =>
  `/${path.relative(publicDir, absolutePath).split(path.sep).join('/')}`

const slugify = (value) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'image'

async function collectImages(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (entry.name === 'opt') continue
      files.push(...await collectImages(path.join(dir, entry.name)))
    } else if (IMAGE_EXTENSIONS.test(entry.name)) {
      files.push(path.join(dir, entry.name))
    }
  }
  return files
}

async function isUpToDate(outputPath, sourceMtimeMs) {
  try {
    const outputStat = await stat(outputPath)
    return outputStat.mtimeMs >= sourceMtimeMs
  } catch {
    return false
  }
}

const formatBytes = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    : `${Math.round(bytes / 1024)} KB`

async function optimizeImage(filePath, manifest, stats, baseSlugOverride) {
  const relativePath = path.relative(publicDir, filePath)
  const publicUrl = toPublicUrl(filePath)
  const sourceStat = await stat(filePath)

  let metadata
  try {
    metadata = await sharp(filePath).metadata()
  } catch (error) {
    console.warn(`Skipping unreadable image ${relativePath}: ${error.message}`)
    return
  }
  if (!metadata.width || !metadata.height) return

  const entry = {
    width: metadata.width,
    height: metadata.height,
    blur: null,
    variants: { webp: [], avif: [] },
  }
  manifest[publicUrl] = entry

  if (metadata.width < MIN_WIDTH_FOR_VARIANTS) return

  const widths = TARGET_WIDTHS.filter((width) => width <= metadata.width)
  if (!widths.length) widths.push(metadata.width)

  const generateAvif =
    metadata.width >= MIN_WIDTH_FOR_AVIF && sourceStat.size >= MIN_BYTES_FOR_AVIF

  const optDir = path.join(path.dirname(filePath), 'opt')
  await mkdir(optDir, { recursive: true })
  const baseSlug = baseSlugOverride || slugify(path.parse(filePath).name)

  let outputBytes = 0
  for (const format of ['webp', ...(generateAvif ? ['avif'] : [])]) {
    for (const width of widths) {
      const outputPath = path.join(optDir, `${baseSlug}-${width}.${format}`)
      if (!await isUpToDate(outputPath, sourceStat.mtimeMs)) {
        const pipeline = sharp(filePath).resize({ width, withoutEnlargement: true })
        if (format === 'webp') {
          pipeline.webp({ quality: 80 })
        } else {
          pipeline.avif({ quality: 55, effort: 4 })
        }
        await pipeline.toFile(outputPath)
        stats.generated += 1
      } else {
        stats.skipped += 1
      }
      outputBytes += (await stat(outputPath)).size
      entry.variants[format].push({ width, url: toPublicUrl(outputPath) })
    }
  }

  if (metadata.width >= MIN_WIDTH_FOR_VARIANTS) {
    const blurBuffer = await sharp(filePath)
      .resize({ width: 20, withoutEnlargement: true })
      .webp({ quality: 30 })
      .toBuffer()
    entry.blur = `data:image/webp;base64,${blurBuffer.toString('base64')}`
  }

  console.log(
    `${relativePath} ${metadata.width}x${metadata.height} ` +
    `-> ${entry.variants.webp.length} WebP${generateAvif ? ` + ${entry.variants.avif.length} AVIF` : ''} ` +
    `(${formatBytes(sourceStat.size)} -> ${formatBytes(outputBytes)} variants)`,
  )
}

async function main() {
  const start = Date.now()
  const files = (await collectImages(publicDir)).sort()
  console.log(`Optimizing ${files.length} images in public/...`)

  const manifest = {}
  const stats = { generated: 0, skipped: 0 }

  // Files like "photo.jpeg" and "photo.png" in the same folder share a slug;
  // suffix colliding slugs with their extension so variants never overwrite
  // each other.
  const slugCounts = new Map()
  for (const filePath of files) {
    const key = `${path.dirname(filePath)}|${slugify(path.parse(filePath).name)}`
    slugCounts.set(key, (slugCounts.get(key) || 0) + 1)
  }

  for (const filePath of files) {
    const parsed = path.parse(filePath)
    const slugKey = `${path.dirname(filePath)}|${slugify(parsed.name)}`
    const baseSlug = slugCounts.get(slugKey) > 1
      ? `${slugify(parsed.name)}-${parsed.ext.replace('.', '').toLowerCase()}`
      : undefined
    await optimizeImage(filePath, manifest, stats, baseSlug)
  }

  const sortedManifest = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
  )
  await mkdir(path.dirname(manifestPath), { recursive: true })
  await writeFile(manifestPath, `${JSON.stringify(sortedManifest, null, 2)}\n`)

  console.log(
    `Done in ${((Date.now() - start) / 1000).toFixed(1)}s: ` +
    `${stats.generated} generated, ${stats.skipped} up-to-date (skipped). ` +
    `Manifest: ${path.relative(rootDir, manifestPath)}`,
  )
}

main().catch((error) => {
  console.error('Image optimization failed:', error)
  process.exit(1)
})
