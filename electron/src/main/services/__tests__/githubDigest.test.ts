import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseGithubReleaseAssetUrl } from '../githubDigest'

describe('parseGithubReleaseAssetUrl', () => {
  it('reads owner, repo, tag and file name from a release download URL', () => {
    const parsed = parseGithubReleaseAssetUrl(
      'https://github.com/sanhaikeji/GitQuickly/releases/download/v1.2.0-rc.4/GitQuickly-Setup-1.2.0-rc.4-x64.exe',
    )
    assert.deepEqual(parsed, {
      owner: 'sanhaikeji',
      repo: 'GitQuickly',
      tag: 'v1.2.0-rc.4',
      fileName: 'GitQuickly-Setup-1.2.0-rc.4-x64.exe',
    })
  })

  it('ignores non-release URLs so archive downloads skip digest checks', () => {
    assert.equal(parseGithubReleaseAssetUrl('https://github.com/sanhaikeji/GitQuickly/archive/refs/tags/v1.1.7.zip'), null)
  })
})
