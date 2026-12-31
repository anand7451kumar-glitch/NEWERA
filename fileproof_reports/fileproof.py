
import hashlib
import json
import argparse
from pathlib import Path
from datetime import datetime

MANIFEST = Path("evidence.json")
REPORT_DIR = Path("reports")


def fingerprint(file_path):
    sha256 = hashlib.sha256()

    with open(file_path, "rb") as file:
        for chunk in iter(lambda: file.read(65536), b""):
            sha256.update(chunk)

    return sha256.hexdigest()


def scan_folder(folder):
    folder = Path(folder).expanduser().resolve()
    results = {}

    if not folder.is_dir():
        raise ValueError("Directory does not exist.")

    for file in folder.rglob("*"):
        if file.is_symlink() or not file.is_file():
            continue

        results[str(file.relative_to(folder))] = fingerprint(file)

    return results


def snapshot(folder):
    results = scan_folder(folder)

    data = {
        "created": datetime.now().isoformat(),
        "directory": str(Path(folder).expanduser().resolve()),
        "files": results
    }

    MANIFEST.write_text(json.dumps(data, indent=4))

    print("\n[+] Evidence snapshot created.")
    print(f"[+] Files recorded: {len(results)}")
    print(f"[+] Saved: {MANIFEST.resolve()}")


def verify():
    if not MANIFEST.exists():
        print("[-] No evidence snapshot found.")
        return

    data = json.loads(MANIFEST.read_text())
    original = data["files"]

    current = scan_folder(data["directory"])

    modified = []
    deleted = []
    added = []

    for name, old_hash in original.items():
        if name not in current:
            deleted.append(name)
        elif current[name] != old_hash:
            modified.append(name)

    for name in current:
        if name not in original:
            added.append(name)

    REPORT_DIR.mkdir(exist_ok=True)

    report = {
        "verified": datetime.now().isoformat(),
        "modified": modified,
        "deleted": deleted,
        "added": added
    }

    report_file = REPORT_DIR / "latest_report.json"
    report_file.write_text(json.dumps(report, indent=4))

    print("\n========== FILEPROOF ==========")
    print(f"Original files : {len(original)}")
    print(f"Current files  : {len(current)}")
    print(f"Modified       : {len(modified)}")
    print(f"Deleted        : {len(deleted)}")
    print(f"Added          : {len(added)}")

    if not modified and not deleted and not added:
        print("\n[SECURE] No changes detected.")
    else:
        print("\n[WARNING] Changes detected!")

    print(f"\nReport: {report_file.resolve()}")


def main():
    parser = argparse.ArgumentParser(
        description="FILEPROOF - File Integrity Checker"
    )

    parser.add_argument(
        "action",
        choices=["snapshot", "verify"]
    )

    parser.add_argument(
        "directory",
        nargs="?"
    )

    args = parser.parse_args()

    if args.action == "snapshot":
        if not args.directory:
            parser.error("Snapshot requires a directory.")
        snapshot(args.directory)

    elif args.action == "verify":
        verify()


if __name__ == "__main__":
    main()
