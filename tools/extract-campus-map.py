"""Extract the Campus Navigator's place pins into lib/campus/map-data.json."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def places(source: Path) -> list[dict]:
    raw = json.loads(source.read_text(encoding="utf-8"))
    return [
        {
            "id": node["id"],
            "name": node.get("name") or "",
            "lat": round(float(node["lat"]), 6),
            "lng": round(float(node["lng"]), 6),
        }
        for node in raw.get("nodes", [])
        if node.get("kind") == "place"
    ]


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--navigator", type=Path, default=root.parent / "CampusNavigator")
    parser.add_argument("--out", type=Path, default=root / "lib" / "campus" / "map-data.json")
    args = parser.parse_args()

    data = {
        "source": "COMP4431 Campus Navigator (data/processed_data/campus_graph.json)",
        "places": places(args.navigator / "data" / "processed_data" / "campus_graph.json"),
    }
    args.out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{args.out}  {args.out.stat().st_size / 1024:.1f} KB  places={len(data['places'])}")


if __name__ == "__main__":
    main()
