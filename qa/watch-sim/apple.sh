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
def run(*args,cwd=tmp,seconds=90,critical=False,verbose=True):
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
listing=json.loads(sim('list','-j',critical=True))
types=listing['devicetypes']
def create(osname,models):
    runtimes=sorted([r for r in listing['runtimes'] if r.get('isAvailable') and r['name'].startswith(osname+' ')],key=lambda r:tuple(map(int,r['version'].split('.'))),reverse=True)
    for rt in runtimes:
        for model in models:
            dt=next((i for i in types if i['name']==model),None)
            if dt:
                uid=sim('create','KM '+model,dt['identifier'],rt['identifier'])
                if uid:
                    print(rt['name'],model,uid)
                    return uid
    raise RuntimeError('Unable to create '+osname+' device')
watch=create('watchOS',['Apple Watch Series 11 (46mm)','Apple Watch Series 10 (46mm)','Apple Watch Ultra 3 (49mm)','Apple Watch Ultra 2 (49mm)'])
phone=create('iOS',['iPhone 17 Pro','iPhone 17','iPhone 16 Pro','iPhone 16'])
pair=sim('pair',watch,phone)
if pair:sim('pair_activate',pair)
sim('boot',phone)
sim('boot',watch)
sim('bootstatus',phone,'-b',seconds=190)
sim('bootstatus',watch,'-b',seconds=180)
print('Device pairs:',sim('list','pairs'))
capture(watch,'apple-00-watch')
capture(phone,'apple-00-phone')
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
        sim('terminate',phone,bundle,verbose=False)
        launched=sim('launch',phone,bundle,key)
        data=sim('get_app_container',phone,bundle,'data')
        if data and launched:
            f=P(data)/'Documents'/(key+'.txt')
            for _ in range(12):
                time.sleep(1)
                if f.exists():
                    result=f.read_text()
                    if not result.startswith('PENDING'):break
        capture(phone,'apple-'+key+'-clockkit')
        capture(watch,'apple-'+key+'-paired-watch')
        sim('terminate',phone,bundle,verbose=False)
    if not ready or result.startswith(('ERROR','No native')):
        browser=sim('openurl',phone,'https://kloppersclub.co.za/watch-faces/km-'+key+'.watchface')
        time.sleep(6)
        capture(phone,'apple-'+key+'-safari')
        capture(watch,'apple-'+key+'-watch-after-url')
        result+='; openurl dispatched = '+str(browser is not None)+' (dispatch is not confirmation)'
    imports[key]=result
    report('apple-import-results',imports)
# Run the unmodified separate workout app. Opening the app neither installs a
# Photos face nor tests live exercise metrics. Capture one idle launch per theme.
source=root/'km-apple-source.zip'
with zipfile.ZipFile(source) as z:z.extractall(tmp)
work=tmp/'project'/'apple'
if not shutil.which('xcodegen'):
    run('brew','install','xcodegen',seconds=180)
built=run('xcodegen','generate',cwd=work) is not None
if built:
    built=run('xcodebuild','-project','KloppersRun.xcodeproj','-scheme','KloppersRun','-configuration','Debug','-destination','platform=watchOS Simulator,id='+watch,'-derivedDataPath',tmp/'build','CODE_SIGNING_ALLOWED=NO','build',cwd=work,seconds=260) is not None
product=tmp/'build/Build/Products/Debug-watchsimulator/KloppersRun.app'
installed=built and product.is_dir() and sim('install',watch,product) is not None
checks=dict(built=built,installed=installed)
if installed:
    for key in designs:
        launch=sim('launch','--terminate-running-process',watch,'za.co.kloppersclub.test.watchrun','-theme',key)
        time.sleep(4)
        shot=capture(watch,'apple-'+key+'-workout-idle')
        checks[key]=dict(launch=launch,screenshot=shot)
report('apple-workout-results',checks)
if not all(s.startswith('ClockKit returned') for s in imports.values()) or not installed:
    print('::warning::Apple import or workout checks incomplete. Inspect proof files before drawing conclusions.')
PY
