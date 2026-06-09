// Sudoku Game — frontend logic (with solver & hint)
const boardEl = document.getElementById('board');
const newBtn = document.getElementById('newBtn');
const resetBtn = document.getElementById('resetBtn');
const hintBtn = document.getElementById('hintBtn');
const checkBtn = document.getElementById('checkBtn');
const solveBtn = document.getElementById('solveBtn');
const difficultySelect = document.getElementById('difficulty');
const messageEl = document.getElementById('message');

let initialPuzzle = null; // 9x9 array
let currentGrid = null; // 9x9 array

// A few predefined puzzles (0 = empty)
const PUZZLES = {
  easy: [
    [5,3,0, 0,7,0, 0,0,0],
    [6,0,0, 1,9,5, 0,0,0],
    [0,9,8, 0,0,0, 0,6,0],
    [8,0,0, 0,6,0, 0,0,3],
    [4,0,0, 8,0,3, 0,0,1],
    [7,0,0, 0,2,0, 0,0,6],
    [0,6,0, 0,0,0, 2,8,0],
    [0,0,0, 4,1,9, 0,0,5],
    [0,0,0, 0,8,0, 0,7,9]
  ],
  medium: [
    [0,0,0, 2,6,0, 7,0,1],
    [6,8,0, 0,7,0, 0,9,0],
    [1,9,0, 0,0,4, 5,0,0],
    [8,2,0, 1,0,0, 0,4,0],
    [0,0,4, 6,0,2, 9,0,0],
    [0,5,0, 0,0,3, 0,2,8],
    [0,0,9, 3,0,0, 0,7,4],
    [0,4,0, 0,5,0, 0,3,6],
    [7,0,3, 0,1,8, 0,0,0]
  ],
  hard: [
    [0,0,0, 0,0,0, 0,1,2],
    [0,0,0, 0,0,7, 0,0,0],
    [0,0,1, 0,9,0, 5,0,0],
    [0,0,0, 5,0,0, 0,0,0],
    [0,7,0, 0,4,0, 0,2,0],
    [0,0,0, 0,0,1, 0,0,0],
    [0,0,6, 0,2,0, 3,0,0],
    [0,0,0, 7,0,0, 0,0,0],
    [8,4,0, 0,0,0, 0,0,0]
  ]
};

// Utility: deep copy 9x9
function copyGrid(g) {
  return g.map(row => row.slice());
}

// Initialize board UI
function createBoard() {
  boardEl.innerHTML = '';
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      // thicker borders for 3x3 blocks visual
      if ((c+1)%3 === 0 && c !== 8) cell.classList.add('bold-border-right');
      if ((r+1)%3 === 0 && r !== 8) cell.classList.add('bold-border-bottom');

      const input = document.createElement('input');
      input.setAttribute('maxlength', '1');
      input.setAttribute('inputmode', 'numeric');
      input.dataset.r = r; input.dataset.c = c;
      input.addEventListener('input', onCellInput);
      input.addEventListener('keydown', onCellKeyDown);
      cell.appendChild(input);
      boardEl.appendChild(cell);
    }
  }
}

// Load a puzzle into UI & data
function loadPuzzle(puzzle) {
  initialPuzzle = copyGrid(puzzle);
  currentGrid = copyGrid(puzzle);
  renderGrid();
  messageEl.textContent = '';
}

// Render currentGrid to inputs
function renderGrid() {
  const inputs = boardEl.querySelectorAll('input');
  inputs.forEach(inp => {
    const r = +inp.dataset.r, c = +inp.dataset.c;
    const val = currentGrid[r][c];
    if (val === 0) {
      inp.value = '';
      inp.disabled = false;
      inp.classList.remove('userfilled');
    } else {
      inp.value = val;
      // if initial puzzle value -> disabled
      if (initialPuzzle[r][c] !== 0) {
        inp.disabled = true;
        inp.classList.remove('userfilled');
      } else {
        inp.disabled = false;
        inp.classList.add('userfilled');
      }
    }
    inp.parentElement.classList.remove('invalid');
  });
}

// handle typing in cell
function onCellInput(e) {
  const v = e.target.value.replace(/[^1-9]/g,'').slice(0,1);
  e.target.value = v;
  const r = +e.target.dataset.r, c = +e.target.dataset.c;
  currentGrid[r][c] = v === '' ? 0 : +v;
}

// enable backspace to clear quickly
function onCellKeyDown(e) {
  if (e.key === 'Backspace' || e.key === 'Delete') {
    e.target.value = '';
    const r = +e.target.dataset.r, c = +e.target.dataset.c;
    currentGrid[r][c] = 0;
  }
}

// Find first empty cell [r,c] else null
function findEmpty(grid) {
  for (let r=0;r<9;r++) for (let c=0;c<9;c++) if (grid[r][c]===0) return [r,c];
  return null;
}

// Check if placing num at r,c is valid
function isValid(grid, r, c, num) {
  // row
  for (let j=0;j<9;j++) if (grid[r][j] === num) return false;
  // col
  for (let i=0;i<9;i++) if (grid[i][c] === num) return false;
  // box
  const br = Math.floor(r/3)*3, bc = Math.floor(c/3)*3;
  for (let i=0;i<3;i++) for (let j=0;j<3;j++) if (grid[br+i][bc+j] === num) return false;
  return true;
}

// Backtracking solver (modifies grid), returns true if solved
function solveSudoku(grid) {
  const empt = findEmpty(grid);
  if (!empt) return true;
  const [r,c] = empt;
  for (let num=1; num<=9; num++) {
    if (isValid(grid, r, c, num)) {
      grid[r][c] = num;
      if (solveSudoku(grid)) return true;
      grid[r][c] = 0;
    }
  }
  return false;
}

// Check current user solution: highlight invalid cells
function checkSolution() {
  // reset styling
  const inputs = boardEl.querySelectorAll('input');
  inputs.forEach(inp => inp.parentElement.classList.remove('invalid'));

  // basic completeness check
  for (let r=0;r<9;r++) for (let c=0;c<9;c++) {
    if (currentGrid[r][c] === 0) {
      messageEl.style.color = '#b00020';
      messageEl.textContent = 'Incomplete: Some cells are empty.';
      return false;
    }
  }
  // verify rows/cols/boxes
  let valid = true;
  for (let r=0;r<9;r++) {
    const seen = new Set();
    for (let c=0;c<9;c++) {
      const v = currentGrid[r][c];
      if (seen.has(v)) {
        // mark duplicates in row
        markInvalidInRow(r, v);
        valid = false;
      }
      seen.add(v);
    }
  }
  for (let c=0;c<9;c++) {
    const seen = new Set();
    for (let r=0;r<9;r++) {
      const v = currentGrid[r][c];
      if (seen.has(v)) {
        markInvalidInCol(c, v);
        valid = false;
      }
      seen.add(v);
    }
  }
  for (let br=0;br<3;br++) for (let bc=0;bc<3;bc++) {
    const seen = new Set();
    for (let i=0;i<3;i++) for (let j=0;j<3;j++) {
      const r = br*3 + i, c = bc*3 + j;
      const v = currentGrid[r][c];
      if (seen.has(v)) {
        markInvalidInBox(br, bc, v);
        valid = false;
      }
      seen.add(v);
    }
  }

  if (!valid) {
    messageEl.style.color = '#b00020';
    messageEl.textContent = 'There are conflicts (duplicates). Highlighted in red.';
    return false;
  }

  // verify each placement conforms with sudoku rules (no row/col/box duplicates)
  messageEl.style.color = '#084b2d';
  messageEl.textContent = 'Congratulations! Puzzle solved correctly.';
  return true;
}

// mark invalids helpers
function markInvalidInRow(r, value) {
  const inputs = boardEl.querySelectorAll('input');
  inputs.forEach(inp => {
    const rr = +inp.dataset.r, cc = +inp.dataset.c;
    if (rr === r && currentGrid[rr][cc] === value) inp.parentElement.classList.add('invalid');
  });
}
function markInvalidInCol(c, value) {
  const inputs = boardEl.querySelectorAll('input');
  inputs.forEach(inp => {
    const rr = +inp.dataset.r, cc = +inp.dataset.c;
    if (cc === c && currentGrid[rr][cc] === value) inp.parentElement.classList.add('invalid');
  });
}
function markInvalidInBox(br, bc, value) {
  const inputs = boardEl.querySelectorAll('input');
  inputs.forEach(inp => {
    const rr = +inp.dataset.r, cc = +inp.dataset.c;
    if (Math.floor(rr/3) === br && Math.floor(cc/3) === bc && currentGrid[rr][cc]===value) inp.parentElement.classList.add('invalid');
  });
}

// Hint: fill one correct empty cell using solver
function giveHint() {
  const gridCopy = copyGrid(currentGrid);
  if (!solveSudoku(gridCopy)) {
    messageEl.style.color = '#b00020';
    messageEl.textContent = 'Cannot compute hint (puzzle unsolvable).';
    return;
  }
  // find first empty in currentGrid
  for (let r=0;r<9;r++) for (let c=0;c<9;c++) {
    if (currentGrid[r][c] === 0) {
      currentGrid[r][c] = gridCopy[r][c];
      renderGrid();
      messageEl.style.color = '#084b2d';
      messageEl.textContent = `Hint: filled row ${r+1}, col ${c+1} with ${gridCopy[r][c]}.`;
      return;
    }
  }
  messageEl.style.color = '#b00020';
  messageEl.textContent = 'No empty cells to hint.';
}

// Solve: fill entire board (uses solver)
function solveAndShow() {
  const gridCopy = copyGrid(currentGrid);
  if (!solveSudoku(gridCopy)) {
    messageEl.style.color = '#b00020';
    messageEl.textContent = 'This puzzle appears unsolvable.';
    return;
  }
  currentGrid = gridCopy;
  renderGrid();
  messageEl.style.color = '#084b2d';
  messageEl.textContent = 'Solved (using solver).';
}

// Reset to initial puzzle
function resetPuzzle() {
  currentGrid = copyGrid(initialPuzzle);
  renderGrid();
  messageEl.textContent = '';
}

// New puzzle based on difficulty
function newPuzzle() {
  const diff = difficultySelect.value || 'medium';
  const puzzle = PUZZLES[diff] || PUZZLES['medium'];
  loadPuzzle(puzzle);
}

// Wire buttons
newBtn.addEventListener('click', newPuzzle);
resetBtn.addEventListener('click', resetPuzzle);
hintBtn.addEventListener('click', giveHint);
checkBtn.addEventListener('click', checkSolution);
solveBtn.addEventListener('click', solveAndShow);

// init
createBoard();
newPuzzle();
