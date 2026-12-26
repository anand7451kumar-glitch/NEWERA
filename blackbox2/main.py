
import json
import sys
from datetime import datetime, timedelta
from collections import defaultdict
from pathlib import Path

RED = "\033[91m"
YELLOW = "\033[93m"
GREEN = "\033[92m"
CYAN = "\033[96m"
RESET = "\033[0m"

def load_evidence(filename):
    events = []

    try:
        with open(filename, "r") as file:
            for line_number, line in enumerate(file, 1):
                if not line.strip():
                    continue

                try:
                    event = json.loads(line)
                    event["_line"] = line_number
                    event["_time"] = datetime.fromisoformat(
                        event["timestamp"]
                    )
                    events.append(event)
                except (ValueError, KeyError, TypeError):
                    print(f"Invalid evidence at line {line_number}")

    except FileNotFoundError:
        print(f"{RED}Evidence file not found.{RESET}")
        return []

    return sorted(events, key=lambda x: x["_time"])


def investigate(events):
    findings = []

    failed = defaultdict(list)

    for event in events:
        if event.get("action") == "login":
            if event.get("result") == "failed":
                failed[event.get("ip", "unknown")].append(event)

    # Detect repeated failed logins
    for ip, attempts in failed.items():
        attempts.sort(key=lambda x: x["_time"])

        for i in range(len(attempts)):
            window = [
                item for item in attempts
                if timedelta(0) <=
                item["_time"] - attempts[i]["_time"]
                <= timedelta(minutes=10)
            ]

            if len(window) >= 3:
                findings.append({
                    "time": window[-1]["_time"],
                    "severity": "HIGH",
                    "title": "Repeated failed login attempts",
                    "details": (
                        f"{len(window)} failed attempts from {ip}"
                    )
                })
                break

    # Detect successful login following failures
    for ip, attempts in failed.items():
        for success in events:
            if (
                success.get("action") == "login"
                and success.get("result") == "success"
                and success.get("ip") == ip
            ):
                previous = [
                    item for item in attempts
                    if timedelta(0) <=
                    success["_time"] - item["_time"]
                    <= timedelta(minutes=10)
                ]

                if len(previous) >= 2:
                    findings.append({
                        "time": success["_time"],
                        "severity": "CRITICAL",
                        "title": "Successful login after repeated failures",
                        "details": f"Account: {success.get('user', 'unknown')} | IP: {ip}"
                    })

    # Detect privilege changes
    for event in events:
        if event.get("action") == "privilege_change":
            findings.append({
                "time": event["_time"],
                "severity": "HIGH",
                "title": "Privilege change detected",
                "details": (
                    f"User: {event.get('user', 'unknown')} | "
                    f"Target: {event.get('target', 'unknown')}"
                )
            })

    # Detect unusual deletion events
    for event in events:
        if event.get("action") == "log_deleted":
            findings.append({
                "time": event["_time"],
                "severity": "CRITICAL",
                "title": "Log deletion detected",
                "details": f"Actor: {event.get('user', 'unknown')}"
            })

    return sorted(findings, key=lambda x: x["time"])


def generate_report(events, findings):
    report = [
        "BLACKBOX INVESTIGATION REPORT",
        "=" * 45,
        f"Events examined: {len(events)}",
        f"Findings: {len(findings)}",
        "",
        "INVESTIGATION TIMELINE",
        "-" * 45
    ]

    for finding in findings:
        report.extend([
            f"[{finding['severity']}] {finding['time']}",
            finding["title"],
            finding["details"],
            ""
        ])

    report.extend([
        "END OF REPORT",
        "Note: Findings are indicators, not proof of malicious activity."
    ])

    Path("investigation_report.txt").write_text(
        "\n".join(report),
        encoding="utf-8"
    )


def main():
    print(f"\n{CYAN}")
    print("╔══════════════════════════════════╗")
    print("║          BLACKBOX v1.0           ║")
    print("║      DIGITAL INVESTIGATION       ║")
    print("╚══════════════════════════════════╝")
    print(RESET)

    filename = sys.argv[1] if len(sys.argv) > 1 else "evidence.jsonl"

    events = load_evidence(filename)

    if not events:
        print("No valid evidence found.")
        return

    findings = investigate(events)

    print(f"{GREEN}Evidence loaded: {len(events)} events{RESET}")
    print(f"Findings detected: {len(findings)}\n")

    for finding in findings:
        color = (
            RED if finding["severity"] == "CRITICAL"
            else YELLOW
        )

        print(
            f"{color}[{finding['severity']}]{RESET} "
            f"{finding['title']}"
        )
        print(f"  {finding['details']}")
        print(f"  Time: {finding['time']}\n")

    if not findings:
        print(f"{GREEN}No suspicious patterns detected.{RESET}")

    generate_report(events, findings)

    print(f"\n{CYAN}Report saved: investigation_report.txt{RESET}")


if __name__ == "__main__":
    main()
