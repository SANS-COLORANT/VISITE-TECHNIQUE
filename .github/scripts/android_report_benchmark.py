#!/usr/bin/env python3
"""Actual UI PDF benchmark: AAB44 versus new candidate, same synthetic 45x10 dataset.
No production records, network, credentials or test-only runtime entry points.
"""
import hashlib
import io
import json
import random
import re
import sqlite3
import sys
import time
from PIL import Image, ImageStat
from pypdf import PdfReader
import android_aab_restore_retention as qa
from android_pdf_diagnostics import AdbDiagnostics, install_adb_recording, report_event_message

CLIENT="QA PDF BENCHMARK"
CID="qa-pdf-client"
PREMIUM="premium" in sys.argv[3:]
V=45
P=450
PATH=qa.ROOT+"visite-technique/photos/qa-pdf/"
RESULT={"visits":V,"photos":P,"runs":[],"scope":"Android 16 emulator, wall time from Generate to successful export, identical synthetic records"}
DIAGNOSTICS=AdbDiagnostics(qa.OUT/"pdf-diagnostics",qa.PKG)
DIAGNOSTICS_ALLOWED=False

def capture_diagnostics(label,context):
    # Do not collect logs from a physical device if the existing emulator
    # guard fails. This job seeds only its disposable, offline QA installation.
    if DIAGNOSTICS_ALLOWED:
        return DIAGNOSTICS.capture(label,context)

def tap(label,seconds=45):
    assert qa.ui.tap([label],seconds=seconds),label+" not tappable"

def scroll_tap(label,tries=12):
    for i in range(tries):
        if qa.ui.find(qa.ui.dump(),[label]):
            tap(label);return
        qa.adb("shell","input","swipe","500","1550","500","560","350")
        time.sleep(1)
    raise AssertionError(label+" not found after scroll")

def seed():
    path=qa.db_snapshot("pdf-seed")
    hashes={}
    host=qa.tmp/"pdf-fixtures"
    host.mkdir(exist_ok=True)
    with sqlite3.connect(path) as c:
        c.execute("PRAGMA foreign_keys=ON")
        c.execute("INSERT INTO clients(id,nom) VALUES(?,?)",(CID,CLIENT))
        c.execute("INSERT INTO api_client_links(remote_client_id,local_client_id,nom,payload_json) VALUES(?,?,?,?)",("990000019",CID,CLIENT,"{}"))
        for i in range(V):
            site="qa-pdf-site-"+str(i)
            visit="qa-pdf-visit-"+str(i)
            c.execute("INSERT INTO sites(id,client_id,nom_site) VALUES(?,?,?)",(site,CID,"QA SITE "+str(i).zfill(2)))
            c.execute("INSERT INTO visites(id,site_id,date_visite,technicien,statut,progression_pct,trame_id) VALUES(?,?,?,?,?,?,?)",(visit,site,"2026-11-20","QA","terminee",100,"icpe_v1"))
            c.execute("INSERT INTO remarques(id,visite_id,poste,prestation) VALUES(?,?,?,?)",("qa-pdf-r-"+str(i),visit,"QA","QARESERVE"+str(i).zfill(3)))
            c.execute("INSERT INTO materiel(id,visite_id,designation) VALUES(?,?,?)",("qa-pdf-m-"+str(i),visit,"QAEQUIPMENT"+str(i).zfill(3)))
            for j in range(10):
                n=i*10+j
                filename="image"+str(n).zfill(4)+".jpg"
                target=host/filename
                if not target.exists():
                    im=Image.frombytes("RGB",(720,600),random.Random(n).randbytes(720*600*3))
                    im.save(target,format="JPEG",quality=88)
                hashes[filename]=hashlib.sha256(target.read_bytes()).hexdigest()
                c.execute("INSERT INTO photos(id,visite_id,uri,label,inclure_export,libelle_personnalise) VALUES(?,?,?,?,1,1)",("qa-pdf-p-"+str(n),visit,"file://"+PATH+filename,"QAPHOTO"+str(n).zfill(4)))
        assert not c.execute("PRAGMA foreign_key_check").fetchall()
    qa.replace_db(path)
    qa.shell("mkdir -p "+PATH)
    qa.run("adb","push",str(host)+"/.",PATH,timeout=240)
    qa.shell("chown -R "+qa.owner()+" "+PATH+"; chmod -R u+rwX "+PATH)
    qa.shell("restorecon -RF "+PATH,check=False)
    return hashes

def find_output():
    listing=qa.adb("shell","find","/sdcard/Documents/METRA","-type","f","-name","*.pdf",check=False)
    return [p.strip() for p in listing.splitlines() if p.strip().endswith(".pdf")]

def open_report():
    tap("Clients");tap(CLIENT,90);tap("Documents",90);tap("Créer un rapport PDF / Word",60)
    # Some builds require explicit selection of the report trame.
    if not qa.ui.await_label(["Nouveau rapport","Paramètres du rapport","Nos réf. / Chrono"],seconds=8):
        qa.ui.snapshot("report-entry-selection")
        nodes=qa.ui.dump()
        for label in ("REMAR COMPLÈTE","REMAR COMPLETE","REMAR CLASSIQUE","REMAR","ICPE"):
            if qa.ui.find(nodes,[label]):
                tap(label,15)
                break
    assert qa.ui.await_label(["Nouveau rapport","Paramètres du rapport","Nos réf. / Chrono"],seconds=90),"report configuration screen unavailable"
    qa.ui.snapshot("report-config")
    tap("Ex. 2026-0147")
    qa.adb("shell","input","text","QAPERF")
    qa.adb("shell","input","keyevent","4")
    scroll_tap("Tout sélectionner")
    assert qa.ui.await_label(["45/45"],seconds=30),"45 final visits not selected"
    scroll_tap("Choisir les photos et la couverture")
    assert qa.ui.await_label(["Photos et couverture","Valider les photos"],seconds=180),"photo selection screen unavailable"
    tap("Valider les photos",90)
    assert qa.ui.await_label(["Mise en page du rapport","Générer le rapport PDF"],seconds=90),"report layout screen unavailable"
    if PREMIUM: tap("PDF mis en forme",30)

STORAGE_TAPS=[0]

def ime_shown():
    out=qa.adb("shell","dumpsys","input_method",check=False,timeout=20)
    return bool(re.search(r"mInputShown=true|mIsInputViewShown=true|isInputViewShown=true",out))

def window_summary():
    out=qa.adb("shell","dumpsys","window","windows",check=False,timeout=30)
    keep=[l.strip() for l in out.splitlines() if re.search(r"mCurrentFocus|mFocusedApp|^\s*Window #\d+",l)]
    return " / ".join(keep)[:1400]

def approve_storage():
    nodes=qa.ui.dump()
    used=False
    for label in ("Use this folder","Utiliser ce dossier"):
        if qa.ui.find(nodes,[label]):
            tap(label,10)
            used=True
            nodes=qa.ui.dump()
            break
    # The confirmation "Allow METRA to access files in Documents?" can be the
    # only dialog left on screen (run #101). Tap only a button whose whole text
    # is Allow, never the question that contains the word.
    for allow in ("Allow","Autoriser"):
        # The label can be the text or the content-desc (run #102 never tapped it).
        button=next((n for n in nodes if qa.ui.folded(allow) in (qa.ui.folded(n.get("text")),qa.ui.folded(n.get("content-desc")),qa.ui.folded(qa.ui.describe(n).strip()))),None)
        if button is None:continue
        STORAGE_TAPS[0]+=1
        coords=list(map(int,re.findall(r"\d+",button.get("bounds",""))))
        if len(coords)!=4:continue
        x1,y1,x2,y2=coords
        qa.adb("shell","input","tap",str((x1+x2)//2),str((y1+y2)//2))
        time.sleep(2)
        after=qa.ui.dump()
        still=any(n is not None and qa.ui.folded(qa.ui.describe(n).strip())==qa.ui.folded(allow) for n in after)
        # Runs #101 to #103 kept this dialog on screen for 25 minutes: publish
        # what was tapped and what stayed visible (synthetic screen only).
        if STORAGE_TAPS[0]<=4 or still and STORAGE_TAPS[0]%20==0:
            print("STORAGE-TAP "+str(STORAGE_TAPS[0])+" "+" ".join(k+"="+str(button.get(k)) for k in ("class","bounds","clickable","enabled","focused"))
                  +" | still="+str(still)+" | after: "+" | ".join(qa.ui.describe(n).strip() for n in after if qa.ui.describe(n).strip())[:500],flush=True)
        if still and (STORAGE_TAPS[0]<=2 or STORAGE_TAPS[0]%20==0):
            # Run #105: taps on an enabled, clickable Allow did nothing. Publish
            # the window stack (z-order, focus) to see what covers the dialog.
            print("STORAGE-WINDOWS ime="+str(ime_shown())+" | "+window_summary(),flush=True)
        if still:
            # Same button, held 150 ms instead of an instant tap.
            cx,cy=str((x1+x2)//2),str((y1+y2)//2)
            qa.adb("shell","input","touchscreen","swipe",cx,cy,cx,cy,"150",check=False)
            time.sleep(2)
            still=any(qa.ui.folded(qa.ui.describe(n).strip())==qa.ui.folded(allow) for n in qa.ui.dump())
            if STORAGE_TAPS[0]<=4:print("STORAGE-PRESS held press | still="+str(still),flush=True)
        if still:
            # Third way to press the focused dialog button: keyboard focus on
            # the positive button, then Enter. Never Cancel: it is left of Allow.
            qa.adb("shell","input","keyevent","KEYCODE_TAB",check=False)
            qa.adb("shell","input","keyevent","KEYCODE_TAB",check=False)
            focused=next((n for n in qa.ui.dump() if n.get("focused")=="true"),None)
            if focused is not None and qa.ui.folded(qa.ui.describe(focused).strip())==qa.ui.folded(allow):
                qa.adb("shell","input","keyevent","KEYCODE_ENTER",check=False)
                print("STORAGE-KEY Enter on focused Allow",flush=True)
        return True
    return used

def verify_pdf(path,tag):
    local=qa.OUT/(tag+".pdf")
    qa.pull(path,local)
    reader=PdfReader(str(local))
    text="\n".join(p.extract_text() or "" for p in reader.pages)
    missing=[f"QAPHOTO{i:04d}" for i in range(P) if text.count(f"QAPHOTO{i:04d}")!=1]
    assert not missing,"caption missing/duplicate: "+str(missing[:12])
    for i in range(V):
        assert text.count(f"QARESERVE{i:03d}")==1,"reserve lost/duplicated"
        assert text.count(f"QAEQUIPMENT{i:03d}")==1,"equipment lost/duplicated"
    # Each unique image is embedded. Count raster XObjects of actual photo
    # dimensions; report logos/cover are not 720x600.
    embedded=0
    for p in reader.pages:
        resources=p.get("/Resources")
        if not resources:continue
        obj=resources.get_object().get("/XObject")
        if not obj:continue
        for ref in obj.get_object().values():
            x=ref.get_object()
            if x.get("/Subtype")=="/Image" and int(x.get("/Width",0))==720 and int(x.get("/Height",0))==600:embedded+=1
    if tag.startswith("candidate"):
        assert all((abs(float(p.mediabox.width)-595)<3 and abs(float(p.mediabox.height)-842)<3) or (PREMIUM and abs(float(p.mediabox.width)-842)<3 and abs(float(p.mediabox.height)-595)<3) for p in reader.pages),"non-A4 report"
        cover=[im.image for im in reader.pages[0].images if im.image.width>=100 and im.image.height>=100]
        assert cover and any(max(ImageStat.Stat(im.convert("RGB")).stddev)>2 for im in cover),"cover missing or black"
        for page in reader.pages:
            n=len(re.findall(r"QAPHOTO\d{4}",page.extract_text() or ""))
            if n:
                raster=[im.image for im in page.images if im.image.width>=100 and im.image.height>=100]
                assert len(raster)>=n,"caption without a corresponding raster photograph"
                assert all(max(ImageStat.Stat(im.convert("RGB")).stddev)>2 for im in raster),"blank or black photograph"
        assert reader.outline,"report navigation bookmarks missing"
    # Android print may choose a different raster resolution. Caption
    # integrity is mandatory; report raster count as evidence rather than
    # assuming a particular Chromium encoding of image streams.
    return {"pages":len(reader.pages),"bytes":local.stat().st_size,"captionCount":P,"matching720x600Images":embedded}

def pdf_sizes():
    out=qa.adb("shell","find /sdcard/Documents/METRA -type f -name '*.pdf' -exec stat -c '%s %n' {} \\;",check=False,timeout=40)
    sizes={}
    for line in out.splitlines():
        parts=line.strip().split(" ",1)
        if len(parts)==2 and parts[0].isdigit():sizes[parts[1]]=int(parts[0])
    return sizes

def report_log():
    log=qa.adb("logcat","-d","-s","ReactNativeJS:*","MetraPdf:*",check=False,timeout=40)
    return [l for l in log.splitlines() if "METRA_REPORT" in l or "Error" in l or "Exception" in l]

def pdf_written(existing):
    # A new PDF counts only once its size is stable and the engine logged its
    # metrics line (the last step of a finished export).
    first={p:s for p,s in pdf_sizes().items() if p not in existing and s>0}
    if not first:return False
    time.sleep(3)
    second=pdf_sizes()
    stable=all(second.get(p)==s for p,s in first.items())
    return stable and any("METRA_REPORT_METRICS " in l for l in report_log())

def export_state(existing):
    new={p.rsplit("/",1)[-1]:s for p,s in pdf_sizes().items() if p not in existing}
    focus=[l.strip() for l in qa.adb("shell","dumpsys","window","windows",check=False,timeout=30).splitlines() if "mCurrentFocus" in l]
    logs=report_log()
    return ("screen read: "+(qa.ui.DUMP_ERROR[0] or "ok")+" | focus: "+" ".join(focus)[:200]
            +" | new PDF: "+json.dumps(new)+" | app log: "+" / ".join(report_event_message(l) or l[-160:] for l in logs[-3:]))

def export(tag):
    existing=set(find_output())
    qa.adb("logcat","-c",check=False)
    DIAGNOSTICS.begin_report_trace(tag)
    start=time.monotonic()
    tap("Générer le rapport PDF mis en forme" if PREMIUM else "Générer le rapport PDF",60)
    # Never press Back here: run #106 read the keyboard as shown when it was
    # not, and Back moved the folder picker up to the storage root.
    deadline=start+1800
    next_report=start+300
    written=None
    nodes=[]
    last_progress=start
    last_visible=None
    while time.monotonic()<deadline:
        nodes=qa.ui.verify_alive()
        visible=tuple(qa.ui.describe(n).strip() for n in nodes if qa.ui.describe(n).strip())
        if visible and visible!=last_visible:
            last_visible=visible
            last_progress=time.monotonic()
        if written is None and pdf_written(existing):
            written=time.monotonic()
            last_progress=written
            print("EXPORT-FILE new PDF complete after "+str(round(written-start))+"s | screen read: "+(qa.ui.DUMP_ERROR[0] or "ok"),flush=True)
        if time.monotonic()>=next_report:
            # Synthetic fixture only: the progress screen tells a slow export
            # from one that is stuck on a dialog. Run #108 saw an empty screen
            # for 25 minutes: say why the screen could not be read, what has
            # the focus, and whether the PDF exists.
            next_report+=300
            print("EXPORT-WAIT "+str(round(time.monotonic()-start))+"s | "+export_state(existing)+" | visible: "+" | ".join(qa.ui.describe(n).strip() for n in nodes if qa.ui.describe(n).strip())[:900],flush=True)
            if time.monotonic()-last_progress>=300:
                capture_diagnostics("stalled-"+tag,{
                    "elapsedSeconds":round(time.monotonic()-start),
                    "withoutVisibleProgressSeconds":round(time.monotonic()-last_progress),
                    "uiDumpError":qa.ui.DUMP_ERROR[0],
                })
        if written is not None and not nodes and time.monotonic()-written>240:
            # The PDF and its metrics are there but the result screen cannot be
            # read. Fail with the evidence instead of waiting the full 30 min.
            print("EXPORT-UNCONFIRMED | "+export_state(existing),flush=True)
            raise AssertionError("PDF written but result screen unreadable for 240 s: "+(qa.ui.DUMP_ERROR[0] or "empty screen"))
        if qa.ui.find(nodes,["Génération impossible"]):raise AssertionError("PDF generation failed: "+" | ".join(qa.ui.describe(n) for n in nodes)[-1200:])
        if qa.ui.find(nodes,["Rapport prêt","Rapport généré"]):break
        approve_storage()
        time.sleep(3)
    else:
        print("EXPORT-TIMEOUT | visible: "+" | ".join(qa.ui.describe(n).strip() for n in nodes if qa.ui.describe(n).strip())[:1500],flush=True)
        raise TimeoutError("PDF export exceeded 30 minutes")
    elapsed=time.monotonic()-start
    new=set(find_output())-existing
    assert len(new)==1,"expected one newly written PDF: "+str(new)
    record={"tag":tag,"wallSeconds":round(elapsed,2),**verify_pdf(new.pop(),tag)}
    log=qa.adb("logcat","-d","-s","ReactNativeJS:I",check=False,timeout=40)
    for line in log.splitlines():
        if "METRA_REPORT_METRICS " in line:
            try:record["engine"]=json.loads(line.split("METRA_REPORT_METRICS ",1)[1])
            except ValueError:pass
    RESULT["runs"].append(record)
    print("PDF NATIVE BENCHMARK "+json.dumps(record),flush=True)
    for label in ("OK","Fermer"):
        if qa.ui.find(qa.ui.dump(),[label]):tap(label,10);break

def verify_originals(hashes):
    output=qa.adb("shell","find "+PATH+" -type f -exec sha256sum {} \\;",timeout=180)
    actual={}
    for l in output.splitlines():
        digest,path=l.split(None,1)
        actual[path.rsplit("/",1)[-1]]=digest
    assert actual==hashes,"originals changed during export"

def main():
    global DIAGNOSTICS_ALLOWED
    install_adb_recording(qa,DIAGNOSTICS)
    previous,current=sys.argv[1:3]
    assert qa.adb("shell","getprop","ro.kernel.qemu").strip()=="1"
    DIAGNOSTICS_ALLOWED=True
    qa.root_emulator()
    qa.adb("shell","svc","wifi","disable",check=False)
    qa.adb("shell","svc","data","disable",check=False)
    # Fixed geometry for the test, not the user's phone.
    qa.adb("shell","wm","size","1080x2400")
    qa.adb("shell","wm","density","320")
    time.sleep(3);qa.root_emulator()
    # Candidate completeness is never skipped merely because the historic
    # baseline cannot reach the report screen on this emulator.
    def run_apk(name,apk,warm=False):
        qa.adb("uninstall",qa.PKG,check=False)
        qa.shell("rm -rf /sdcard/Documents/METRA")
        qa.adb("install",apk,timeout=180);qa.launch()
        hashes=seed();qa.launch();open_report();export(name);verify_originals(hashes)
        if warm:
            export("candidate-warm");verify_originals(hashes)
            assert not qa.ui.fatal_logs(),"fatal Android error"
    run_apk("candidate-premium" if PREMIUM else "candidate-cold",current,not PREMIUM)
    qa.mark("450 captions and corresponding raster images, A4, cover, bookmarks, reserves and equipment verified; originals unchanged")
    if PREMIUM: return
    try:
        run_apk("baseline-aab44",previous)
        cold,warm,old=RESULT["runs"]
        RESULT["coldSpeedup"]=old["wallSeconds"]/cold["wallSeconds"]
        RESULT["warmSpeedup"]=old["wallSeconds"]/warm["wallSeconds"]
    except Exception as e:
        RESULT["baselineUnavailable"]=str(e)
        print("BASELINE UNAVAILABLE; no comparative speed claim: "+str(e),flush=True)
        capture_diagnostics("baseline-report-failed",{"errorType":type(e).__name__,"uiDumpError":qa.ui.DUMP_ERROR[0]})
        try:qa.ui.snapshot("baseline-report-failed")
        except Exception:pass

if __name__=="__main__":
    try:main()
    except Exception as e:
        RESULT["error"]=str(e)
        capture_diagnostics("report-benchmark-failed",{"errorType":type(e).__name__,"uiDumpError":qa.ui.DUMP_ERROR[0]})
        try:qa.ui.snapshot("report-benchmark-failed")
        except Exception:pass
        raise
    finally:
        (qa.OUT/"report-benchmark.json").write_text(json.dumps(RESULT,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
