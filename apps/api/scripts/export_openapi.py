"""Write the API's OpenAPI schema to libs/shared-types/openapi.json."""

import json

from app.core.config import REPOSITORY_ROOT
from app.main import app

OUTPUT_FILE = REPOSITORY_ROOT / "libs" / "shared-types" / "openapi.json"


def main() -> None:
    schema = json.dumps(app.openapi(), indent=2, ensure_ascii=False)
    # newline="\n" keeps the committed file identical on Windows, macOS and Linux.
    OUTPUT_FILE.write_text(schema + "\n", encoding="utf-8", newline="\n")
    print(f"Wrote {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
