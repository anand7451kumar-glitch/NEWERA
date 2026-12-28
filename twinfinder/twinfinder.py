
import hashlib
import csv
import sys
from pathlib import Path
from collections import defaultdict

CHUNK_SIZE = 1024 * 1024

SKIP_DIRS = {
    ".git",
    ".venv",
    "venv",
    "node_modules",
    "__pycache__",
}


def calculate_hash(path):
    digest = hashlib.sha256()

    try:
        with path.open("rb") as file:
            while chunk := file.read(CHUNK_SIZE):
                digest.update(chunk)

        return digest.hexdigest()

    except (OSError, PermissionError):
        return None


def scan_folder(folder):
    folder = Path(folder).expanduser().resolve()

    if not folder.is_dir():
        print("Error: Folder does not exist.")
        return None

    print("\nTWINFINDER")
    print("=" * 45)
    print(f"Scanning: {folder}\n")

    size_groups = defaultdict(list)
    checked = 0

    for path in folder.rglob("*"):

        if not path.is_file():
            continue

        if any(part in SKIP_DIRS for part in path.parts):
            continue

        try:
            size = path.stat().st_size
        except OSError:
            continue

        # Empty files are excluded.
        if size == 0:
            continue

        size_groups[size].append(path)
        checked += 1

    print(f"Files inspected: {checked}")
    print("Checking matching file contents...\n")

    duplicates = []

    for size, paths in size_groups.items():

        # Different sizes cannot be exact duplicates.
        if len(paths) < 2:
            continue

        hashes = defaultdict(list)

        for path in paths:
            digest = calculate_hash(path)

            if digest:
                hashes[digest].append(path)

        for digest, matching_files in hashes.items():

            if len(matching_files) > 1:
                duplicates.append({
                    "hash": digest,
                    "files": matching_files,
                    "size": size
                })

    return folder, checked, duplicates


def display_results(folder, checked, duplicates):
    print("=" * 45)
    print("DUPLICATE FILE REPORT")
    print("=" * 45)

    total_wasted = 0

    if not duplicates:
        print("No duplicate files found.")

    for number, group in enumerate(duplicates, 1):

        files = group["files"]
        size = group["size"]

        wasted = size * (len(files) - 1)
        total_wasted += wasted

        print(f"\nGROUP {number}")
        print(f"Size: {size:,} bytes")
        print(f"Copies: {len(files)}")

        for file in files:
            print(f"  {file}")

        print(f"Potentially recoverable: {wasted:,} bytes")

    print("\n" + "=" * 45)
    print(f"Files inspected: {checked}")
    print(f"Duplicate groups: {len(duplicates)}")
    print(f"Potential storage savings: {total_wasted:,} bytes")
    print("=" * 45)

    export_report(folder, duplicates)

    print("\nNo files were modified or deleted.")


def export_report(folder, duplicates):
    output = folder / "twinfinder_report.csv"

    try:
        with output.open("w", newline="", encoding="utf-8") as file:
            writer = csv.writer(file)

            writer.writerow([
                "Group",
                "File",
                "Size in bytes",
                "SHA256"
            ])

            for number, group in enumerate(duplicates, 1):
                for path in group["files"]:
                    writer.writerow([
                        number,
                        str(path),
                        group["size"],
                        group["hash"]
                    ])

        print(f"\nCSV report saved: {output}")

    except OSError as error:
        print(f"Could not export report: {error}")


def main():
    if len(sys.argv) != 2:
        print("Usage: python3 twinfinder.py /path/to/folder")
        return

    result = scan_folder(sys.argv[1])

    if result:
        folder, checked, duplicates = result
        display_results(folder, checked, duplicates)


if __name__ == "__main__":
    main()
