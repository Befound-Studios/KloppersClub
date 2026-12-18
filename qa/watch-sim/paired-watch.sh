#!/usr/bin/env bash
set -euo pipefail
mkdir -p proof
# Use the runner's existing paired devices, keeping memory available by booting
# each simulator separately. Both devices are temporary.
python3 - <<'PY'
import json,subprocess,os
j=json.loads(subprocess.check_output(['xcrun','simctl','list','-j']))
pairs=[]
for k,v in j['pairs'].items():
 w=v.get('watch') or {}
 p=v.get('phone') or {}
 if 'Ultra 3' not in w.get('name',''):continue
 if not w.get('udid') or not p.get('udid'):continue
 pairs.append((w['udid'],p['udid'],w['name'],p['name']))
print(pairs)
if pairs:w,p,wm,pm=pairs[0]
else:
 def select(name):
  return next((d['udid'],d['name']) for v in j['devices'].values() for d in v if name in d['name'] and d['isAvailable'])
 w,wm=select('Ultra 3')
 p,pm=select('iPhone 17 Pro')
 subprocess.run(['xcrun','simctl','list','pairs'])
 print('Using default devices',wm,pm)
open('proof/pair.txt','w').write(wm+' and '+pm)
with open(os.environ['GITHUB_ENV'],'a') as f:print('WATCH='+w+'\nPHONE='+p,file=f)
PY
