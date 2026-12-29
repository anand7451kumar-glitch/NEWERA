
import argparse
import sqlite3
from pathlib import Path
from datetime import datetime

SUPPORTED = {".txt", ".md", ".py"}
SKIP_DIRS = {".git", ".venv", "venv", "node_modules", "__pycache__"}

DATABASE = Path(__file__).parent / "recall_history.db"


def connect():
    db = sqlite3.connect(DATABASE)

    db.execute("""
        CREATE TABLE IF NOT EXISTS searches (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            query TEXT NOT NULL,
            searched_at TEXT NOT NULL,
            results INTEGER NOT NULL
        )
    """)

    return db


def find_files(folder):
    folder = Path(folder).expanduser()

    if not folder.is_dir():
        raise ValueError(f"Folder not found: {folder}")

    for path in folder.rglob("*"):
        if not path.is_file():
            continue

        if path.suffix.lower() not in SUPPORTED:
            continue

        if any(part in SKIP_DIRS for part in path.parts):
            continue

        yield path


def search_notes(folder, query):
    query = query.strip().casefold()

    if not query:
        raise ValueError("Search query cannot be empty.")

    results = []

    for path in find_files(folder):
        try:
            with path.open("r", encoding="utf-8") as file:
                matches = []

                for line_number, line in enumerate(file, 1):
                    count = line.casefold().count(query)

                    if count:
                        matches.append({
                            "line": line_number,
                            "text": line.strip(),
                            "score": count
                        })

                if matches:
                    results.append({
                        "file": path,
                        "matches": matches,
                        "score": sum(
                            item["score"] for item in matches
                        )
                    })

        except (OSError, UnicodeDecodeError):
            continue

    return sorted(
        results,
        key=lambda item: item["score"],
        reverse=True
    )


def save_search(query, result_count):
    with connect() as db:
        db.execute(
            """
            INSERT INTO searches (query, searched_at, results)
            VALUES (?, ?, ?)
            """,
            (
                query,
                datetime.now().isoformat(timespec="seconds"),
                result_count
            )
        )


def show_history():
    with connect() as db:
        records = db.execute(
            """
            SELECT query, searched_at, results
            FROM searches
            ORDER BY id DESC
            LIMIT 10
            """
        ).fetchall()

    print("\nRECENT SEARCHES")
    print("-" * 55)

    if not records:
        print("No previous searches.")
        return

    for query, timestamp, count in records:
        print(f"{timestamp} | {query} | {count} results")


def display(results):
    print("\n" + "=" * 55)
    print("RECALL SEARCH RESULTS")
    print("=" * 55)

    if not results:
        print("Nothing found. Try another keyword.")
        return

    for index, result in enumerate(results, 1):
        print(f"\n{index}. {result['file'].name}")
        print(f"   Relevance score: {result['score']}")

        for match in result["matches"]:
            print(f"\n   Line {match['line']}:")
            print(f"   {match['text'][:200]}")

    print("\n" + "-" * 55)
    print(f"Files containing matches: {len(results)}")


def main():
    parser = argparse.ArgumentParser(
        description="RECALL - Search your personal notes."
    )

    parser.add_argument(
        "query",
        nargs="?",
        help="Word or phrase to search for."
    )

    parser.add_argument(
        "--folder",
        default=str(Path(__file__).parent / "notes"),
        help="Folder containing your notes."
    )

    parser.add_argument(
        "--history",
        action="store_true",
        help="Show recent searches."
    )

    args = parser.parse_args()

    print("\nRECALL | PERSONAL KNOWLEDGE ENGINE")
    print("=" * 55)

    if args.history:
        show_history()
        return

    if not args.query:
        parser.print_help()
        return

    try:
        results = search_notes(args.folder, args.query)
        display(results)
        save_search(args.query, len(results))

    except ValueError as error:
        print(f"Error: {error}")


if __name__ == "__main__":
    main()
