# TreeScope — Advanced Data Structures Visualizer

Interactive SVG visualizer for advanced data structures with step-by-step animations and a Python `pytest` invariant test suite.

## Included Structures
- Red-Black Tree
- AVL Tree
- Interval Tree
- Segment Tree
- Disjoint Set Union (DSU)

## How to Run Locally
1. Serve `Advanced-Tree-Visualizer/` locally (`python3 -m http.server 8000`) and open `http://localhost:8000/`.
2. Run the invariant tests:
   ```bash
   source .venv/bin/activate
   cd Advanced-Tree-Visualizer
   pytest -v
