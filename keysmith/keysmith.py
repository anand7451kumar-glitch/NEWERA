
import secrets
import string
import math
import argparse
import getpass

SYMBOLS = "!@#$%^&*()-_=+[]{}?"

def generate_password(length, use_digits=True, use_symbols=True):

    if length < 8 or length > 128:
        raise ValueError("Length must be between 8 and 128.")

    groups = [string.ascii_letters]

    if use_digits:
        groups.append(string.digits)

    if use_symbols:
        groups.append(SYMBOLS)

    if length < len(groups):
        raise ValueError("Length is too short for selected options.")

    # Guarantee at least one character from every group.
    password = [
        secrets.choice(group)
        for group in groups
    ]

    # Fill remaining positions from the combined pool.
    alphabet = "".join(groups)

    while len(password) < length:
        password.append(secrets.choice(alphabet))

    # Cryptographically secure shuffle.
    secrets.SystemRandom().shuffle(password)

    return "".join(password)


def calculate_entropy(length, pool_size):
    if pool_size <= 1:
        return 0

    return length * math.log2(pool_size)


def analyze_password(password):

    pool = 0

    if any(c.islower() for c in password):
        pool += 26

    if any(c.isupper() for c in password):
        pool += 26

    if any(c.isdigit() for c in password):
        pool += 10

    if any(c in SYMBOLS for c in password):
        pool += len(SYMBOLS)

    entropy = calculate_entropy(len(password), pool)

    if len(password) < 8:
        rating = "VERY WEAK"
    elif len(password) < 12 or entropy < 50:
        rating = "WEAK"
    elif len(password) < 16 or entropy < 75:
        rating = "MODERATE"
    elif entropy < 100:
        rating = "STRONG"
    else:
        rating = "VERY STRONG"

    return rating, entropy


def show_password(password):
    rating, entropy = analyze_password(password)

    print("\n" + "=" * 45)
    print("KEYSMITH GENERATED PASSWORD")
    print("=" * 45)

    print(f"\nPassword: {password}")
    print(f"Length: {len(password)}")
    print(f"Estimated entropy: {entropy:.2f} bits")
    print(f"Strength estimate: {rating}")

    print("\nIMPORTANT:")
    print("Store your password in a trusted password manager.")
    print("Do not reuse passwords across accounts.")
    print("=" * 45)


def check_password():

    print("\nEnter your password for local analysis.")
    password = getpass.getpass("Password: ")

    if not password:
        print("No password entered.")
        return

    rating, entropy = analyze_password(password)

    print("\nPASSWORD ANALYSIS")
    print("-" * 45)
    print(f"Length: {len(password)}")
    print(f"Entropy estimate: {entropy:.2f} bits")
    print(f"Strength estimate: {rating}")
    print("-" * 45)

    print("Analysis is approximate, not a security guarantee.")
    print("Your password is not saved.")


def main():

    parser = argparse.ArgumentParser(
        description="KEYSMITH - Offline password toolkit"
    )

    parser.add_argument(
        "--length",
        type=int,
        default=24,
        help="Password length (8-128)"
    )

    parser.add_argument(
        "--no-digits",
        action="store_true"
    )

    parser.add_argument(
        "--no-symbols",
        action="store_true"
    )

    parser.add_argument(
        "--check",
        action="store_true",
        help="Analyze an existing password"
    )

    args = parser.parse_args()

    print("\nKEYSMITH | PASSWORD ENGINEERING TOOL")
    print("=" * 45)

    if args.check:
        check_password()
        return

    try:
        password = generate_password(
            args.length,
            not args.no_digits,
            not args.no_symbols
        )

        show_password(password)

    except ValueError as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
