#!/usr/bin/env bash
# Verify against a clean watchOS simulator without waiting on a paired iPhone.
set -euo pipefail
mkdir -p proof
xcodebuild -version
if ! command -v xcodegen >/dev/null; then brew install xcodegen; fi
watch=$(python3 - <<'PY'
import json,subprocess
j=json.loads(subprocess.check_output(['xcrun','simctl','list','-j']))
rt=max([r for r in j['runtimes'] if r['name'].startswith('watchOS ') and r['isAvailable']],key=lambda r:tuple(map(int,r['version'].split('.'))))
dt=next(d for d in j['devicetypes'] if d['name']=='Apple Watch Series 11 (46mm)')
print(subprocess.check_output(['xcrun','simctl','create','KM Standalone',dt['identifier'],rt['identifier']]).decode().strip())
PY
)
echo "WATCH=$watch" >> "$GITHUB_ENV"
xcrun simctl boot "$watch"
xcrun simctl list devices |grep -E 'watchOS|KM Standalone'
python3 -u - "$watch" <<'PY'
import pathlib,sys,subprocess,shutil,time,zipfile,json,tempfile
root=pathlib.Path.cwd()
proof=root/'proof'
watch=sys.argv[1]
tmp=pathlib.Path(tempfile.mkdtemp())
with zipfile.ZipFile('km-apple-source.zip') as z:z.extractall(tmp)
work=tmp/'project/apple'
def run(*args,seconds=65):
    s=' '.join(map(str,args))
    print(s,flush=True)
    try:r=subprocess.run(list(map(str,args)),cwd=work,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,errors='replace',timeout=seconds)
    except Exception as e:
        print(str(e))
        return False
    with (proof/'standalone.log').open('a') as f:print(s,r.stdout,file=f)
    if r.returncode:
        print(r.stdout[-1500:])
        return False
    return True
def sim(*args,**kw):return run('xcrun','simctl',*args,**kw)
built=run('xcodegen','generate') and run('xcodebuild','-scheme','KloppersRun','-configuration','Debug','-destination','generic/platform=watchOS Simulator','-derivedDataPath',tmp/'build','CODE_SIGNING_ALLOWED=NO','build',seconds=300)
print('Workout build:',built)
sim('bootstatus',watch,'-b',seconds=270)
sim('io',watch,'screenshot',proof/'watch-at-boot.png')
product=tmp/'build/Build/Products/Debug-watchsimulator/KloppersRun.app'
installed=built and product.is_dir() and sim('install',watch,product)
checks=dict(built=built,installed=installed)
if installed:
    for key in ['race','pace','performance','midnight']:
        launch=sim('launch','--terminate-running-process',watch,'za.co.kloppersclub.test.watchrun','-theme',key)
        time.sleep(12 if key=='race' else 6)
        shot=sim('io',watch,'screenshot',proof/('apple-'+key+'-workout-idle.png'))
        checks[key]=dict(launch=launch,screenshot=shot)
        print(key,checks[key])
(proof/'standalone-workout.json').write_text(json.dumps(checks,indent=2))
PY
