"""Secure CLI helper to promote an existing Uni-Market account."""

import argparse

from app.database import get_db
from app.models.user import User


def main() -> None:
    parser = argparse.ArgumentParser(description="Promote an existing account to administrator")
    parser.add_argument("email", help="Email of the existing registered account")
    args = parser.parse_args()

    db = next(get_db())
    try:
        user = db.query(User).filter(User.email == args.email.strip().lower()).first()
        if user is None:
            parser.error("No account exists with this email")
        user.role = "admin"
        db.commit()
        print(f"Promoted {user.email} to administrator")
    finally:
        db.close()


if __name__ == "__main__":
    main()
