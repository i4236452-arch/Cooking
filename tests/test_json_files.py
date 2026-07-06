import json
from pathlib import Path
import pytest

DATA_DIR = Path(__file__).parent.parent / "data" / "json"

REQUIRED_TOP_LEVEL = [
    "id",
    "title",
    "description",
    "exported",
    "images",
    "rating",
    "metadata",
    "actions",
]


def load_json(path: Path):
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def test_data_dir_exists():
    assert DATA_DIR.exists() and DATA_DIR.is_dir(), f"DATA_DIR not found: {DATA_DIR}"


def test_has_json_files():
    files = list(DATA_DIR.glob("*.json"))
    assert files, "No JSON files found in data/json"


@pytest.mark.parametrize("json_path", list((DATA_DIR).glob("*.json")))
def test_json_basic_structure(json_path):
    data = load_json(json_path)
    assert isinstance(data, dict), f"{json_path} does not contain a JSON object"
    for key in REQUIRED_TOP_LEVEL:
        assert key in data, f"Missing required key '{key}' in {json_path.name}"

    # exported checks
    exported = data.get("exported")
    assert isinstance(exported, dict), "'exported' must be an object"
    assert "format" in exported, "'exported.format' missing"

    # images
    images = data.get("images")
    assert isinstance(images, list), "'images' must be a list"
    for img in images:
        assert isinstance(img, dict)
        assert "url" in img

    # rating
    rating = data.get("rating")
    assert isinstance(rating, dict)
    assert "score" in rating
    assert isinstance(rating["score"], (int, float))

    # actions
    actions = data.get("actions")
    assert isinstance(actions, list)
    for act in actions:
        assert isinstance(act, dict)
        assert "instruction" in act, f"Action without instruction in {json_path.name}"


def test_sample_values():
    # spot check one file if exists
    p = DATA_DIR / "recipe_pasta.json"
    if p.exists():
        d = load_json(p)
        assert d["metadata"].get("servings") == 2
        assert d["rating"]["score"] >= 0 and d["rating"]["score"] <= 5
