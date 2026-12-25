"""Sends the app to Google Play.

    python3 tools/play.py testers app-release.aab   a new version for the closed test
    python3 tools/play.py everyone                  the version the testers have now goes public

PLAY_ACCOUNT holds the JSON key of the Google service account that may release Hidden Morocco.
"""
import json, os, sys
from google.auth.transport.requests import AuthorizedSession
from google.oauth2.service_account import Credentials

APP = 'com.hiddenmorocco.app'
API = f'androidpublisher/v3/applications/{APP}/edits'
TESTERS, EVERYONE = 'alpha', 'production'  # "alpha" is Google's name for the first closed test

def main(to, bundle=None):
    web = AuthorizedSession(Credentials.from_service_account_info(json.loads(os.environ['PLAY_ACCOUNT']), scopes=['https://www.googleapis.com/auth/androidpublisher']))
    def ask(method, path, root='https://androidpublisher.googleapis.com/', **k):
        r = web.request(method, root + API + path, timeout=300, **k)
        if not r.ok: sys.exit(f'Google Play said {r.status_code}: {r.text[:800]}')
        return r.json()
    edit = ask('POST', '', json={})['id']
    if to == 'testers':
        with open(bundle, 'rb') as f:
            code = ask('POST', f'/{edit}/bundles?uploadType=media', 'https://androidpublisher.googleapis.com/upload/', data=f, headers={'Content-Type': 'application/octet-stream'})['versionCode']
        track, codes = TESTERS, [str(code)]
    else:
        live = [r for r in ask('GET', f'/{edit}/tracks/{TESTERS}').get('releases', []) if r.get('status') == 'completed' and r.get('versionCodes')]
        if not live: sys.exit('The testers have no version yet.')
        track, codes = EVERYONE, max(live, key=lambda r: max(map(int, r['versionCodes'])))['versionCodes']
    ask('PUT', f'/{edit}/tracks/{track}', json={'track': track, 'releases': [{'status': 'completed', 'versionCodes': codes}]})
    ask('POST', f'/{edit}:commit')
    print(f'Version {", ".join(codes)} was sent to {to}. Google reviews it first.')

if __name__ == '__main__':
    if sys.argv[1:] != ['everyone'] and not (len(sys.argv) == 3 and sys.argv[1] == 'testers'): sys.exit(__doc__)
    main(*sys.argv[1:])
