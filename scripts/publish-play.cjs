const fs = require('node:fs');

const apiRoot = 'https://androidpublisher.googleapis.com';
const uploadRoot = 'https://androidpublisher.googleapis.com/upload';

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function main() {
  const token = requiredEnv('PLAY_ACCESS_TOKEN');
  const packageName = process.env.PLAY_PACKAGE_NAME || 'com.masrquest.masrmap';
  const aabPath = process.env.PLAY_AAB_PATH || 'android/app/build/outputs/bundle/release/app-release.aab';
  const releaseName = process.env.PLAY_RELEASE_NAME || 'MasrMap release';
  const releaseNotes = process.env.PLAY_RELEASE_NOTES || '';

  if (!fs.existsSync(aabPath)) throw new Error(`AAB not found: ${aabPath}`);

  async function api(path, { method = 'GET', body, contentType = 'application/json', upload = false } = {}) {
    const root = upload ? uploadRoot : apiRoot;
    const headers = { Authorization: `Bearer ${token}` };
    if (body !== undefined) headers['Content-Type'] = contentType;
    const response = await fetch(`${root}${path}`, { method, headers, body });
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`${method} ${path} failed (${response.status}): ${text.slice(0, 1500)}`);
    }
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return { raw: text };
    }
  }

  const appPath = `/androidpublisher/v3/applications/${encodeURIComponent(packageName)}`;
  const edit = await api(`${appPath}/edits`, { method: 'POST', body: '{}' });
  if (!edit.id) throw new Error('Google Play did not return an edit ID');
  const editPath = `${appPath}/edits/${encodeURIComponent(edit.id)}`;
  let committed = false;

  try {
    const bundle = await api(`${editPath}/bundles`, {
      method: 'POST',
      body: fs.readFileSync(aabPath),
      contentType: 'application/octet-stream',
      upload: true,
    });
    if (bundle.versionCode === undefined || bundle.versionCode === null) {
      throw new Error('Google Play did not return the uploaded bundle version code');
    }

    const release = {
      status: 'completed',
      versionCodes: [String(bundle.versionCode)],
    };
    if (releaseName) release.name = releaseName;
    if (releaseNotes) release.releaseNotes = [{ language: 'en-US', text: releaseNotes }];

    await api(`${editPath}/tracks/production`, {
      method: 'PUT',
      body: JSON.stringify({ releases: [release] }),
    });
    await api(`${editPath}:commit`, { method: 'POST' });
    committed = true;
    console.log(`Submitted MasrMap AAB to Play Production (versionCode ${bundle.versionCode}).`);
  } catch (error) {
    if (!committed) {
      try {
        await api(editPath, { method: 'DELETE' });
      } catch (cleanupError) {
        console.error(`Could not delete the incomplete Play edit: ${cleanupError.message}`);
      }
    }
    throw error;
  }
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 1;
});
