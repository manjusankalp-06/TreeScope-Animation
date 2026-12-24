TREESCOPE - ADVANCED DATA STRUCTURES VISUALIZER

CONTENTS
- index.html  Main website page
- styles.css  Website styling
- app.js      Data structure algorithms and visualizations

RED-BLACK TREE ANIMATION
- Enter a comma-separated insertion sequence (default: 12, 324, 42, 2, 1, 3, 452).
- Select Create animation. Playback starts automatically.
- Use Play, Pause, Previous, Next and Restart.
- Choose Slow (2 seconds), Normal (1 second) or Fast (0.4 seconds).
- The animation shows recorded algorithm states, including recolouring and rotations.

INCLUDED STRUCTURES
1. Red-Black Tree: insertion, deletion, rotations and rebalancing.
2. AVL Tree: insertion, deletion, height and balance-factor display.
3. Interval Tree: AVL-balanced interval tree augmented with subtree maximum endpoints; overlap search.
4. Segment Tree: build, inclusive range-sum query and point update.
5. Union-Find (Disjoint Set Forest): union by rank and path compression.

RUN ON macOS USING TERMINAL
1. Open Terminal.
2. Change directory to this folder. Example:
   cd ~/Desktop/Advanced-Tree-Visualizer
3. Start the local server:
   python3 -m http.server 8000
4. Open this address in Safari or Chrome:
   http://localhost:8000/
5. Stop the server with Control + C in Terminal.

No npm install, Python source file, Live Server extension, or external JavaScript library is required.
The Python command only serves the static website files.

RUN TESTS (PYTHON / PYTEST)
1. Activate the virtual environment:
   source ../.venv/bin/activate
2. Run the structure invariant tests:
   pytest -v

   
NOTE
This is an educational visualization. The Union-Find structure is a disjoint-set forest, not a conventional binary search tree.
