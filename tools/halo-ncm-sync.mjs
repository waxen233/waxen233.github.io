#!/usr/bin/env node
/**
 * 从 Halo 网抑云插件的公开接口抓「我的歌单」，再和本地已下载的音频做匹配。
 * 音频文件不通过接口传，页面仍用本地 /music/*.mp3，避免跨域和版权音源过期。
 */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_HALO = (process.env.HALO_URL || 'https://halo.waxen233.top').replace(/\/$/, '')
const UID = process.env.NCM_UID || '17299312155'
const PLAYLIST_ID = process.env.NCM_PLAYLIST_ID || '18709047803'
const API_TIMEOUT_MS = 15000

export function normalize(text) {
  return String(text || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[（(【\[].*?[）)】\]]/g, '')
    .replace(/[\s\p{P}\p{S}]/gu, '')
}

export function artistKey(text) {
  return String(text || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/official/gi, '')
    .split(/[/、,&，]/)
    .map(normalize)
    .filter(Boolean)
}

export function matchSongs(songs, library) {
  const matched = []
  const missing = []

  for (const song of songs) {
    const title = song.name || song.mainTitle || ''
    const artists = (song.ar || []).map((a) => a.name).filter(Boolean)
    const titleKey = normalize(title)
    let best = null
    let bestScore = 0

    for (const local of library) {
      const localTitle = normalize(local.name)
      if (!localTitle || !titleKey) continue
      const titleScore =
        localTitle === titleKey
          ? 3
          : localTitle.includes(titleKey) || titleKey.includes(localTitle)
            ? 2
            : 0
      if (!titleScore) continue
      const localArtists = artistKey(local.artist)
      const artistScore = artists.some((a) => {
        const na = normalize(a)
        return na && localArtists.some((b) => b === na || b.includes(na) || na.includes(b))
      })
        ? 2
        : 0
      const score = titleScore + artistScore
      if (score > bestScore) {
        bestScore = score
        best = local
      }
    }

    if (best && bestScore >= 3) {
      matched.push({
        ...best,
        haloId: String(song.id),
        haloName: title,
        haloArtist: artists.join(' / '),
        haloPic: song.al?.picUrl || ''
      })
    } else {
      missing.push({ id: String(song.id), name: title, artist: artists.join(' / ') })
    }
  }

  return { matched, missing }
}

async function api(name, params = {}, haloUrl = DEFAULT_HALO) {
  const url = new URL(`${haloUrl}/apis/api.ncm.halo.run/v1alpha1/public/${name}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))
  const res = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(API_TIMEOUT_MS)
  })
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${res.statusText}`)
  return res.json()
}

async function main() {
  const library = JSON.parse(await readFile(path.join(ROOT, 'source/music/library.json'), 'utf8'))
  const detail = await api('playlist_detail', { id: PLAYLIST_ID })
  const playlist = detail.playlist || detail
  const tracks = await api('playlist_track_all', { id: PLAYLIST_ID, limit: 1000, offset: 0 })
  const songs = tracks.songs || []
  const { matched, missing } = matchSongs(songs, library)

  const meta = {
    source: 'halo-plugin-ncm',
    haloUrl: `${DEFAULT_HALO}/music`,
    user: UID,
    playlistId: String(playlist.id || PLAYLIST_ID),
    playlistName: playlist.name || '',
    playlistCover: playlist.coverImgUrl || '',
    playlistTotal: Number(playlist.trackCount || songs.length),
    playableTotal: matched.length,
    missing,
    updatedAt: new Date().toISOString()
  }

  await writeFile(path.join(ROOT, 'source/music/list.json'), JSON.stringify(matched, null, 2) + '\n', 'utf8')
  await writeFile(path.join(ROOT, 'source/music/meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8')
  console.log(`Halo 歌单「${meta.playlistName}」共 ${meta.playlistTotal} 首，本地可播放 ${meta.playableTotal} 首`)
  if (missing.length) console.log('未匹配本地音频：' + missing.map((x) => x.name).join('、'))
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isCli) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
