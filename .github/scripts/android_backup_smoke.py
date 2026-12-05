#!/usr/bin/env python3
"""Native METRA Google Play AES ZIP smoke on a disposable Android 16 emulator.

Creates only a synthetic fresh installation. NEVER run on a real user's device.
Tests the actual Android ZIP implementation, protected archive format,
password authentication and returned manifest, not just JS static contracts.
"""
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import android_emulator_smoke as ui

PKG = "com.visitetechnique.tablet"
PASSWORD = "QA-Only-Backup-2026-Strong"
OUT = Path("audit-results/native-encrypted-backup")
OUT.mkdir(parents=True, exist_ok=True)
RESULT = {"checks": [], "errors": [], "warnings": [], "device": "Android 16 emulator", "data": "fresh disposable"}
def record(key, ok, detail=""):
    RESULT["checks"].append({"step": key, "pass": bool(ok), "detail": detail})
    if not ok:
        RESULT["errors"].append(key + ": " + detail)
    print(("PASS " if ok else "FAIL ") + key + ": " + detail, flush=True)
def adb(*argv, check=True, timeout=40):
    return subprocess.run(["adb", *argv], capture_output=True, text=True,
        encoding="utf-8", errors="replace", timeout=timeout,
        check=check).stdout
def input_password(label):
    # Android accessibility may expose a nearby title with a similar name.
    # Select actual EditText controls in top-to-bottom order, never the label.
    is_confirm = "Confirmer" in label
    target = 1 if is_confirm else 0
    nodes = ui.dump()
    fields = [n for n in nodes
              if "EditText" in n.get("class", "") or "AutoCompleteTextView" in n.get("class", "")]
    fields.sort(key=lambda n: int(re.findall(r"\d+", n.get("bounds", "0,0,0,0"))[1]))
    node = fields[target] if len(fields) > target else ui.await_label(
        ["Retaper le mot de passe"] if is_confirm else ["Mot de passe de la sauvegarde"], seconds=18)
    if not node:
        print("BACKUP EDITTEXT NOT FOUND " + label + ", nodes=" + str(len(fields)), flush=True)
        return False
    a = list(map(int, re.findall(r"\d+", node["bounds"])))
    if len(a) != 4:
        return False
    print("BACKUP EDITTEXT TARGET " + label + " class=" + node.get("class", "") + " bounds=" + str(a), flush=True)
    adb("shell", "input", "tap", str((a[0]+a[2])//2), str((a[1]+a[3])//2))
    adb("shell", "input", "text", PASSWORD)
    # Do not send KEYCODE_BACK here: when the IME has already hidden,
    # Android interprets BACK as dismissing the entire React Native Modal.
    return True
def tap_scrolling(label, max_scrolls=5):
    for attempt in range(max_scrolls):
        node = ui.await_label([label], seconds=4)
        if node:
            # Run #108: a fast swipe kept the list moving, the tap used bounds
            # read mid-scroll and the restore sheet never opened. Tap only
            # bounds read twice in a row.
            again = ui.find(ui.verify_alive(), [label])
            if again is not None and again.get("bounds") == node.get("bounds"):
                x1, y1, x2, y2 = map(int, re.findall(r"\d+", node["bounds"]))
                adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))
                time.sleep(2)
                ui.verify_alive()
                return True
            print("SCROLL-MOVING " + label + " " + node.get("bounds", "") + " then " + (again.get("bounds", "") if again is not None else "gone"), flush=True)
            time.sleep(1)
            continue
        # A slow drag (900 ms) stops where the finger stops: no fling.
        adb("shell","input","swipe","550","1500","550","520","900")
        time.sleep(1.2)
    return False
def private_archive_path():
    # The final build keeps a durable private copy. The early #39 candidate
    # had a temporary cache copy while Android's Sharesheet was open.
    for root in [f"/data/user/0/{PKG}/files/metra-encrypted-backups",
                 f"/data/user/0/{PKG}/cache"]:
        out = adb("shell","find",root,"-maxdepth","1","-name","METRA_Chiffre_*.zip",
            check=False,timeout=15)
        found = next((line.strip() for line in out.splitlines() if line.strip().endswith(".zip")),None)
        if found:
            return found
    return None
def export_test():
    adb("wait-for-device")
    # Root setup is already performed by the qualification harness. Restart
    # adbd only if strictly needed; wait for package manager before launching.
    if adb("shell","id","-u",check=False).strip()!="0":
        adb("root",check=False)
        adb("wait-for-device")
    deadline=time.monotonic()+60
    while time.monotonic()<deadline:
        if "package:" in adb("shell","pm","path",PKG,check=False):break
        time.sleep(2)
    adb("shell","monkey","-p",PKG,"-c","android.intent.category.LAUNCHER","1")
    # Android 16 may display the native splash before the JS process starts.
    # Avoid interpreting the normal launch window as a native crash.
    deadline = time.monotonic() + 75
    while time.monotonic() < deadline and not ui.app_running():
        time.sleep(1)
    if not ui.app_running():
        ui.snapshot("backup-startup-failed")
        raise AssertionError("METRA process never launched after 75 seconds")
    assert ui.await_label(["Réglages"],seconds=80), "Home not available"
    record("home visible",True)
    assert ui.tap(["Réglages"],seconds=24), "Cannot reach settings"
    record("settings opens",True)
    assert tap_scrolling("Données"), "Cannot reach data tab"
    record("data tab opens",True)
    assert tap_scrolling("Enregistrer une sauvegarde sur l’appareil"), "No encrypted backup button"
    record("encrypted backup dialog opens",True)
    ui.snapshot("backup-form")
    assert input_password("Mot de passe sauvegarde"), "Password field missing"
    # On Android 16, typing the first password opens the IME over the second
    # EditText. Without dismissing the IME, ADB taps its obscured bounds and
    # keeps writing into the first field. The screenshot proves confirmation
    # was empty even though input_password() returned success.
    adb("shell","input","keyevent","KEYCODE_BACK",check=False)
    time.sleep(1.2)
    assert ui.await_label(["Confirmer le mot de passe"],seconds=10), "Confirmation label not visible"
    assert input_password("Confirmer mot de passe sauvegarde"), "Confirmation field missing"
    adb("shell","input","keyevent","KEYCODE_BACK",check=False)
    time.sleep(1.2)
    ui.snapshot("backup-filled-form")
    assert tap_scrolling("Créer le ZIP chiffré"), "Cannot confirm encrypted ZIP"
    record("AES ZIP creation requested",True)
    archive=None
    deadline=time.monotonic()+90
    while time.monotonic()<deadline:
        archive=private_archive_path()
        if archive:
            size = adb("shell","stat","-c","%s",archive,check=False).strip()
            if size.isdigit() and int(size)>1024:
                break
        time.sleep(2)
    assert archive, "ZIP not present in private encrypted-backups directory"
    ui.snapshot("android-save-directory-picker")
    record("encrypted ZIP retained in private storage",True)
    result=subprocess.run(["adb","exec-out","cat",archive],capture_output=True,timeout=50)
    assert result.returncode==0 and result.stdout, "Cannot read synthetic QA archive"
    out=OUT/"metra-qa-encrypted.zip"
    out.write_bytes(result.stdout)
    try:
        import pyzipper
        with pyzipper.AESZipFile(out) as z:
            names=z.namelist()
            assert "manifest.json" in names, "Missing manifest.json"
            assert "database/visite_technique.db" in names, "Missing SQLite database"
            assert all(item.flag_bits & 0x01 for item in z.infolist() if not item.is_dir()), "A plaintext ZIP member"
            z.setpassword(PASSWORD.encode())
            manifest=json.loads(z.read("manifest.json").decode("utf-8"))
            assert manifest.get("formatVersion")==2, manifest
            assert manifest.get("encryption")=="AES-256", manifest
            assert manifest.get("counts",{}).get("visites",0)>=0, manifest
            assert "data/visite-technique/" in manifest.get("dataRoots",[]), manifest
            assert "data/metra-missions/" in manifest.get("dataRoots",[]), manifest
            record("native AES-256 ZIP decrypts with correct password",True, str(manifest.get("counts")))
            try:
                with pyzipper.AESZipFile(out) as bad:
                    bad.setpassword(b"bad-password")
                    bad.read("manifest.json")
            except Exception:
                record("wrong password rejected",True)
            else:
                record("wrong password rejected",False,"Bad passphrase extracted manifest!")
    finally:
        # QA archive contains a disposable synthetic database only.
        out.unlink(missing_ok=True)

def main():
    try:
        export_test()
        return int(bool(RESULT["errors"]))
    except Exception as e:
        record("native backup smoke",False,str(e))
        try: ui.snapshot("backup-smoke-failure")
        except Exception: pass
        return 1
    finally:
        try:
            log=adb("logcat","-d","-v","brief",check=False,timeout=30)
            lines=[x for x in log.splitlines() if "FATAL EXCEPTION" in x or "ReactNativeJS" in x]
            (OUT/"android-errors.txt").write_text("\n".join(lines[-120:]),encoding="utf-8")
        except Exception: pass
        (OUT/"result.json").write_text(json.dumps(RESULT,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print("BACKUP_SMOKE "+json.dumps({"checks":len(RESULT["checks"]),"errors":len(RESULT["errors"])}),flush=True)
if __name__=="__main__":
    sys.exit(main())
