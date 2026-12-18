#!/usr/bin/env bash
# Run from a KloppersClub checkout on a disposable macOS GitHub-hosted runner.
set -eu
mkdir -p proof
python3 -u - <<'PY'
import os, pathlib, platform, plistlib, json, subprocess, tempfile, time, zipfile, shutil, hashlib
P=pathlib.Path
root=P.cwd()
proof=root/'proof'
tmp=P(tempfile.mkdtemp(prefix='km-watch-'))
designs=['race','pace','performance','midnight']
log=open(proof/'apple-sim.log','w',buffering=1)
def run(*args,cwd=tmp,seconds=23,critical=False,verbose=True):
    args=list(map(str,args))
    print('+',' '.join(args),file=log)
    try:
        r=subprocess.run(args,cwd=cwd,text=True,errors='replace',stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=seconds)
        print(r.stdout, 'exit',r.returncode,file=log)
        if not r.returncode:return r.stdout.strip()
        if verbose: print(r.stdout[-600:])
    except Exception as e:
        print('Execution failure:',e,file=log)
        print(str(e))
    if critical:raise RuntimeError('Failed: '+' '.join(args))
    return None
def sim(*a,**kw):return run('xcrun','simctl',*a,**kw)
def capture(device,filename):
    return sim('io',device,'screenshot',proof/(filename+'.png'),seconds=18) is not None
def report(name,v):
    print(name, v)
    (proof/(name+'.json')).write_text(json.dumps(v,indent=2))
files={k:root/'watch-faces'/('km-'+k+'.watchface') for k in designs}
files_valid={k:hashlib.sha256(v.read_bytes()).hexdigest() for k,v in files.items()}
report('apple-inputs',files_valid)
print(run('xcodebuild','-version',critical=True))
phone=os.environ['PHONE']
print(sim('list','pairs'))
# A real iOS simulator helper asks the public ClockKit API about the exact checked-out files.
# A visible native confirmation prompt is not a successful import.
app=tmp/'FaceProbe.app'
app.mkdir()
bundle='za.co.kloppersclub.FaceProbe'
for key,f in files.items():shutil.copyfile(f,app/(key+'.watchface'))
(app/'Info.plist').write_bytes(plistlib.dumps(dict(CFBundleIdentifier=bundle,CFBundleExecutable='FaceProbe',CFBundleName='FaceProbe',CFBundlePackageType='APPL',CFBundleShortVersionString='1.0',CFBundleVersion='1',MinimumOSVersion='17.0',UIDeviceFamily=[1],UILaunchScreen={})))
(tmp/'Probe.swift').write_text(r"""
import SwiftUI
import ClockKit
@main struct Probe: App {
    var body: some Scene {WindowGroup {Screen()}}
}
struct Screen: View {
    let key = CommandLine.arguments.last ?? "missing"
    @State var status = "Awaiting watch face import"
    func record(_ value:String) {
        status=value
        let path=FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0].appendingPathComponent(key+".txt")
        try? value.write(to:path,atomically:true,encoding:.utf8)
    }
    var body: some View {
        VStack { Text(key).bold(); Text(status) }.padding().task {
            guard let url=Bundle.main.url(forResource:key,withExtension:"watchface") else {record("Missing file");return}
            record("PENDING system confirmation or API result")
            do {
                try await CLKWatchFaceLibrary().addWatchFace(at:url)
                record("ClockKit returned success. Verify the watch display separately.")
            } catch {
                let e=error as NSError
                record("ERROR "+e.domain+" "+String(e.code)+" "+e.localizedDescription)
            }
        }
    }
}
""")
sdk=run('xcrun','--sdk','iphonesimulator','--show-sdk-path')
target=platform.machine()+'-apple-ios17.0-simulator'
ready=sdk and run('xcrun','swiftc','-sdk',sdk,'-target',target,'-parse-as-library','Probe.swift','-o',app/'FaceProbe',seconds=120) is not None
if ready:
    run('codesign','--force','--sign','-',app)
    ready=sim('install',phone,app) is not None
imports={}
for key in designs:
    result='No native callback recorded'
    if ready:
        launched=sim('launch','--terminate-running-process',phone,bundle,key)
        data=sim('get_app_container',phone,bundle,'data')
        if data and launched:
            f=P(data)/'Documents'/(key+'.txt')
            for _ in range(7):
                time.sleep(1)
                if f.exists():
                    result=f.read_text()
                    if not result.startswith('PENDING'):break
        capture(phone,'apple-'+key+'-clockkit')

        sim('terminate',phone,bundle,verbose=False)
    if not ready or result.startswith(('ERROR','No native')):
        browser=sim('openurl',phone,'https://kloppersclub.co.za/watch-faces/km-'+key+'.watchface')
        time.sleep(6)
        capture(phone,'apple-'+key+'-safari')

        result+='; openurl dispatched = '+str(browser is not None)+' (dispatch is not confirmation)'
    imports[key]=result
    report('apple-import-results',imports)
PY
