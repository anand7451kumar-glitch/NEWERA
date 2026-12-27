
import ast
import json
import re
import sys
from pathlib import Path
from datetime import datetime

SKIP_DIRS = {
    ".git", ".venv", "venv", "__pycache__",
    "node_modules", ".idea", ".vscode"
}

MAX_FILE_SIZE = 1_000_000

SECRET_PATTERNS = [
    re.compile(
        r"""(?i)\b(?:api_key|secret_key|access_token|password)\b"""
        r"""\s*[:=]\s*["']([^"']+)["']"""
    ),
    re.compile(r"""(?i)\bAKIA[0-9A-Z]{16}\b"""),
]

PLACEHOLDERS = {
    "your_api_key",
    "your_secret",
    "your_password",
    "example",
    "changeme",
    "placeholder",
    "none",
    "null",
    "xxx",
}

class ShipShape:
    def __init__(self, root):
        self.root = Path(root).resolve()
        self.findings = []
        self.files_checked = 0

    def add(self, severity, category, file, message, line=None):
        self.findings.append({
            "severity": severity,
            "category": category,
            "file": str(file),
            "line": line,
            "message": message
        })

    def scan_file(self, path):
        self.files_checked += 1
        relative = path.relative_to(self.root)

        if path.name == ".env":
            self.add(
                "CRITICAL", "Security", relative,
                "Environment file may contain private credentials."
            )

        try:
            size = path.stat().st_size

            if size > MAX_FILE_SIZE:
                self.add(
                    "WARNING", "Size", relative,
                    f"Large file: {size:,} bytes."
                )

            if path.suffix != ".py":
                return

            source = path.read_text(encoding="utf-8")
            lines = source.splitlines()

        except (OSError, UnicodeDecodeError) as error:
            self.add(
                "WARNING", "Read", relative,
                f"Could not inspect file: {error}"
            )
            return

        try:
            ast.parse(source, filename=str(path))
        except SyntaxError as error:
            self.add(
                "CRITICAL", "Syntax", relative,
                error.msg, error.lineno
            )

        for number, line in enumerate(lines, 1):

            for pattern in SECRET_PATTERNS:
                match = pattern.search(line)

                if match:
                    value = (
                        match.group(1)
                        if match.lastindex
                        else match.group(0)
                    )

                    if value.lower() not in PLACEHOLDERS:
                        self.add(
                            "CRITICAL", "Security", relative,
                            "Possible hardcoded secret. Review this line.",
                            number
                        )

            if re.search(r"\bbreakpoint\s*\(", line):
                self.add(
                    "WARNING", "Debugging", relative,
                    "Remove debugging breakpoint before release.",
                    number
                )

            if re.search(r"\bpdb\.set_trace\s*\(", line):
                self.add(
                    "WARNING", "Debugging", relative,
                    "Remove debugger statement before release.",
                    number
                )

            if "TODO" in line or "FIXME" in line:
                self.add(
                    "INFO", "Maintenance", relative,
                    "Unfinished development note.",
                    number
                )

    def scan(self):
        if not self.root.is_dir():
            raise ValueError("Project directory does not exist.")

        for path in self.root.rglob("*"):
            if not path.is_file():
                continue

            if any(part in SKIP_DIRS for part in path.parts):
                continue

            if path.name.startswith("."):
                if path.name != ".env":
                    continue

            self.scan_file(path)

        if not (self.root / "README.md").exists():
            self.add(
                "WARNING", "Documentation", "README.md",
                "Project README is missing."
            )

        if not (self.root / ".gitignore").exists():
            self.add(
                "WARNING", "Git", ".gitignore",
                "Git ignore rules are missing."
            )

    def report(self):
        counts = {
            level: sum(
                item["severity"] == level
                for item in self.findings
            )
            for level in ("CRITICAL", "WARNING", "INFO")
        }

        print("\n" + "=" * 52)
        print("              SHIPSHAPE INSPECTOR")
        print("=" * 52)

        print(f"\nProject: {self.root.name}")
        print(f"Files inspected: {self.files_checked}")

        print("\nFINDINGS")
        print("-" * 52)

        if not self.findings:
            print("No findings. Great work!")

        for item in self.findings:
            location = item["file"]

            if item["line"]:
                location += f":{item['line']}"

            print(
                f"\n[{item['severity']}] "
                f"{item['category']}"
            )
            print(f"File: {location}")
            print(f"Detail: {item['message']}")

        print("\n" + "-" * 52)
        print("SUMMARY")

        for level, count in counts.items():
            print(f"{level}: {count}")

        if counts["CRITICAL"]:
            status = "BLOCKED"
        elif counts["WARNING"]:
            status = "REVIEW REQUIRED"
        else:
            status = "READY FOR REVIEW"

        print(f"\nRELEASE STATUS: {status}")
        print("=" * 52)

        return counts, status

    def export(self, counts, status):
        data = {
            "project": self.root.name,
            "scan_date": datetime.now().isoformat(),
            "files_checked": self.files_checked,
            "status": status,
            "summary": counts,
            "findings": self.findings
        }

        output = self.root / "shipshape_report.json"

        output.write_text(
            json.dumps(data, indent=4),
            encoding="utf-8"
        )

        print(f"\nReport exported: {output.name}")


def main():
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(".")

    try:
        inspector = ShipShape(target)
        inspector.scan()

        counts, status = inspector.report()
        inspector.export(counts, status)

    except (ValueError, OSError) as error:
        print(f"Error: {error}")
        sys.exit(1)


if __name__ == "__main__":
    main()
