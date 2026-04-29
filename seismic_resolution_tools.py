from __future__ import annotations

from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path


MODULE_PATH = (
    Path(__file__).resolve().parent
    / "Sonic for Seismic resolution"
    / "Python Script"
    / "seismic_resolution_tools.py"
)

SPEC = spec_from_file_location("seismic_resolution_tools_impl", MODULE_PATH)
if SPEC is None or SPEC.loader is None:
    raise ImportError(f"Unable to load module spec from {MODULE_PATH}")

MODULE = module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


for name in dir(MODULE):
    if not name.startswith("_"):
        globals()[name] = getattr(MODULE, name)

