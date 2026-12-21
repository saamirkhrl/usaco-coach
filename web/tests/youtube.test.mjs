import test from 'node:test'
import assert from 'node:assert/strict'
import { youtubeId, youtubeEmbedUrl } from '../src/lib/youtube.ts'

const ID = 'dQw4w9WgXcQ'

test('accepted URL forms', () => {
  const urls = [
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abc&t=3`,
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?feature=share&v=${ID}&t=10s`,
    `https://youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://youtube.com/shorts/${ID}?feature=share`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `https://youtube-nocookie.com/embed/${ID}?rel=0`,
  ]
  for (const u of urls) assert.equal(youtubeId(u), ID, u)
})

test('embed url is nocookie, rel=0, no autoplay', () => {
  const e = youtubeEmbedUrl(`https://youtu.be/${ID}`)
  assert.equal(e, `https://www.youtube-nocookie.com/embed/${ID}?rel=0`)
  assert.ok(!e.includes('autoplay'))
})

test('rejected inputs', () => {
  const bad = [
    'https://youtu.be/short',
    'https://youtu.be/dQw4w9WgXcQextra',
    'https://www.youtube.com/watch?v=bad!id!!!!!',
    'https://www.youtube.com/watch',
    'https://www.youtube.com/shorts/short',
    `https://evil.com/watch?v=${ID}`,
    `https://youtube.com.evil.com/watch?v=${ID}`,
    `https://evil.com/youtube.com/watch?v=${ID}`,
    `https://notyoutube.com/watch?v=${ID}`,
    `https://youtu.be.evil.com/${ID}`,
    `javascript:alert(1)//youtu.be/${ID}`,
    '/videos/lesson.mp4',
    'https://example.com/lesson.mp4',
    '',
    '   ',
    'not a url',
  ]
  for (const u of bad) {
    assert.equal(youtubeId(u), null, u)
    assert.equal(youtubeEmbedUrl(u), null, u)
  }
  assert.equal(youtubeId(null), null)
  assert.equal(youtubeId(undefined), null)
})
