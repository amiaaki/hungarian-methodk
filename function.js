const state = {
    rowLabels: ["Row 1", "Row 2"],
    colLabels: ["Col 1", "Col 2"],
    matrix: [
        ["", ""],
        ["", ""]
    ]
};

const tableWrapper = document.getElementById('tableWrapper');
const addRowBtn = document.getElementById('addRowBtn');
const removeRowBtn = document.getElementById('removeRowBtn');
const addColBtn = document.getElementById('addColBtn');
const removeColBtn = document.getElementById('removeColBtn');
const addMaxBtn = document.getElementById('addMaxBtn');
const addMinBtn = document.getElementById('addMinBtn');
const costTableWrapper = document.getElementById('costTableWrapper');
const rowReductionTableWrapper = document.getElementById('rowReductionTableWrapper');
const columnReductionTableWrapper = document.getElementById('columnReductionTableWrapper');
const independentZeroTableWrapper = document.getElementById('independentZeroTableWrapper');
const maxValueSpan = document.getElementById('maxValue');
const minValueSpan = document.getElementById('minValue');
const maxDisplay = document.getElementById('maxDisplay');
const minDisplay = document.getElementById('minDisplay');

// Help button toggle functionality
document.querySelectorAll('.help-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const helpContent = btn.parentElement.nextElementSibling;
        if (helpContent && helpContent.classList.contains('help-content')) {
            helpContent.style.display = helpContent.style.display === 'none' ? 'block' : 'none';
        }
    });
});

tableWrapper.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;

    const target = event.target;
    if (target.classList.contains('label-input')) {
        event.preventDefault();
        const labelInputs = [...tableWrapper.querySelectorAll('.label-input')];
        const currentIndex = labelInputs.indexOf(target);
        const nextIndex = (currentIndex + 1) % labelInputs.length;
        labelInputs[nextIndex].focus();
        return;
    }

    if (!target.classList.contains('cell-input')) return;

    event.preventDefault();
    const cellInputs = [...tableWrapper.querySelectorAll('.cell-input')];
    const currentIndex = cellInputs.indexOf(target);
    for (let i = 1; i <= cellInputs.length; i++) {
        const candidate = cellInputs[(currentIndex + i) % cellInputs.length];
        if (candidate.value === '') {
            candidate.focus();
            return;
        }
    }
});

tableWrapper.addEventListener('focusin', (event) => {
    const target = event.target;
    if (target.matches('input')) {
        target.select();
    }
});

function renderMatrix() {
    const table = document.createElement('table');
    table.className = 'matrix-table';

    const headerRow = document.createElement('tr');
    headerRow.innerHTML = '<th class="corner-cell"></th>' + state.colLabels.map((label, colIndex) => {
        return `<th><input type="text" class="label-input" data-label-type="col" data-col="${colIndex}" value="${label}" placeholder="Column label"></th>`;
    }).join('');
    table.appendChild(headerRow);

    state.matrix.forEach((rowData, rowIndex) => {
        const row = document.createElement('tr');
        const rowLabelCell = document.createElement('th');
        rowLabelCell.innerHTML = `<input type="text" class="label-input" data-label-type="row" data-row="${rowIndex}" value="${state.rowLabels[rowIndex]}" placeholder="Row label">`;
        row.appendChild(rowLabelCell);

        rowData.forEach((cellValue, colIndex) => {
            const cell = document.createElement('td');
            cell.innerHTML = `<input type="number" class="cell-input" data-row="${rowIndex}" data-col="${colIndex}" value="${cellValue}" placeholder="0">`;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });

    tableWrapper.innerHTML = '';
    tableWrapper.appendChild(table);
}

function calculateMax() {
    let max = -Infinity;
    let hasNumbers = false;
    state.matrix.forEach(row => {
        row.forEach(cell => {
            const num = parseFloat(cell);
            if (!isNaN(num)) {
                max = Math.max(max, num);
                hasNumbers = true;
            }
        });
    });
    return hasNumbers ? max : 'No numbers';
}

function calculateMin() {
    let min = Infinity;
    let hasNumbers = false;
    state.matrix.forEach(row => {
        row.forEach(cell => {
            const num = parseFloat(cell);
            if (!isNaN(num)) {
                min = Math.min(min, num);
                hasNumbers = true;
            }
        });
    });
    return hasNumbers ? min : 'No numbers';
}

// Converts the current matrix values to a numeric format, treating non-numeric entries as null

function getNumericMatrix() {
    return state.matrix.map(row => row.map(cell => {
        const num = parseFloat(cell);
        return isNaN(num) ? null : num;
    }));
}

// Calculates the Cost Matrix based on the provided mode.
// For max mode, use baseValue - value to convert profit to cost.
// For min mode, keep original values as the cost matrix.

function calculateCostMatrix(type, baseValue) {
    const numeric = getNumericMatrix();
    return numeric.map(row => row.map(value => {
        if (value === null) return '';
        if (type === 'max') {
            return baseValue - value;
        }
        return value;
    }));
}

function calculateRowReduction(costMatrix) {
    return costMatrix.map(row => {
        // Get all numeric values in the row
        const numericValues = row
            .map(cell => cell === '' ? null : parseFloat(cell))
            .filter(val => val !== null && !isNaN(val));
        
        if (numericValues.length === 0) {
            return row; // No numeric values, return as is
        }
        
        // Find the minimum value in the row
        const rowMin = Math.min(...numericValues);
        
        // Subtract the minimum from each cell in the row
        return row.map(cell => {
            if (cell === '') return '';
            const num = parseFloat(cell);
            return isNaN(num) ? cell : num - rowMin;
        });
    });
}

function calculateColumnReduction(rowReduction) {
    return rowReduction.map((row, rowIndex) => {
        return row.map((cell, colIndex) => {
            const columnValues = rowReduction
                .map(r => r[colIndex])
                .map(c => c === '' ? null : parseFloat(c))
                .filter(val => val !== null && !isNaN(val));

            if (columnValues.length === 0) return cell;

            const colMin = Math.min(...columnValues);  // always min

            if (cell === '') return '';
            const num = parseFloat(cell);
            return isNaN(num) ? cell : num - colMin;
        });
    });
}

function findIndependentZeros(matrix) {
    const zeroPositions = matrix.flatMap((row, rowIndex) => {
        return row.map((value, colIndex) => {
            const num = parseFloat(value);
            return num === 0 ? { row: rowIndex, col: colIndex } : null;
        }).filter(Boolean);
    });

    if (zeroPositions.length === 0) {
        return [];
    }

    const rowCount = matrix.length;
    const colCount = Math.max(...matrix.map(row => row.length), 0);
    const adjacency = Array.from({ length: rowCount }, () => []);

    zeroPositions.forEach(({ row, col }) => {
        adjacency[row].push(col);
    });

    const matchedColumn = Array(colCount).fill(-1);

    function tryAssign(row, seen) {
        for (const col of adjacency[row]) {
            if (seen[col]) continue;
            seen[col] = true;

            if (matchedColumn[col] === -1 || tryAssign(matchedColumn[col], seen)) {
                matchedColumn[col] = row;
                return true;
            }
        }
        return false;
    }

    for (let row = 0; row < rowCount; row += 1) {
        tryAssign(row, Array(colCount).fill(false));
    }

    return matchedColumn.reduce((assigned, row, col) => {
        if (row !== -1) assigned.push({ row, col });
        return assigned;
    }, []);
}

function independentZero(columnReducedMatrix, type) {
    const assigned = findIndependentZeros(columnReducedMatrix);

    if (assigned.length === 0) {
        independentZeroTableWrapper.innerHTML =
            '<p>No independent zeros found. The matrix may need further reduction.</p>';
        return;
    }

    const results = assigned.map(({ row, col }) => {
        const rawVal = parseFloat(state.matrix[row]?.[col]);
        return {
            x: state.rowLabels[row] ?? `Row ${row + 1}`,
            y: state.colLabels[col] ?? `Col ${col + 1}`,
            profit: isNaN(rawVal) ? 0 : rawVal
        };
    });

    const totalProfit = results.reduce((sum, result) => sum + result.profit, 0);
    renderAssignmentTable(results, totalProfit, type);
}

function renderAssignmentTable(results, totalProfit, type) {
    const wrapper = document.getElementById('independentZeroTableWrapper');

    const rows = results.map(r => `
        <tr>
            <td>${r.x}</td>
            <td>${r.y}</td>
            <td>${r.profit}</td>
        </tr>
    `).join('');

    const label = type === 'max' ? 'Maximum' : 'Minimum';

    wrapper.innerHTML = `
        <h3>Assignment (${label})</h3>
        <table class="matrix-table">
            <tr>
                <th>Coordinate X</th>
                <th>Coordinate Y</th>
                <th>Profit</th>
            </tr>
            ${rows}
            <tr>
                <td colspan="2"><strong>Total ${label} Profit</strong></td>
                <td><strong>${totalProfit}</strong></td>
            </tr>
        </table>
    `;
}

function renderCostMatrix(costMatrix, type, wrapper = costTableWrapper) {
    const table = document.createElement('table');
    table.className = 'matrix-table';

    const headerRow = document.createElement('tr');
    headerRow.innerHTML = '<th class="corner-cell"></th>' + state.colLabels.map(label => `<th>${label}</th>`).join('');
    table.appendChild(headerRow);

    costMatrix.forEach((rowData, rowIndex) => {
        const row = document.createElement('tr');
        const rowLabelCell = document.createElement('th');
        rowLabelCell.textContent = state.rowLabels[rowIndex];
        row.appendChild(rowLabelCell);

        rowData.forEach(cellValue => {
            const cell = document.createElement('td');
            cell.textContent = cellValue === '' ? '' : cellValue;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });

    wrapper.innerHTML = `<h3>(${type})</h3>`;
    wrapper.appendChild(table);
}

// Displays Max/Min of the Variable Matrix

let lastCostMode = null;

function updateMaxDisplay() {
    maxValueSpan.textContent = calculateMax();
    maxDisplay.style.display = 'block';
    minDisplay.style.display = 'none';
    lastCostMode = 'max';
    applyCostMatrix('max');
}

function updateMinDisplay() {
    minValueSpan.textContent = calculateMin();
    minDisplay.style.display = 'block';
    maxDisplay.style.display = 'none';
    lastCostMode = 'min';
    applyCostMatrix('min');
}

function refreshCostView() {
    if (lastCostMode) {
        applyCostMatrix(lastCostMode);
    }
}

// Row Adding/Removing and Column Adding/Removing Functions

function addRow() {
    state.rowLabels.push(`Row ${state.rowLabels.length + 1}`);
    state.matrix.push(Array(state.colLabels.length).fill(''));
    renderMatrix();
    refreshCostView();
}

function removeRow() {
    if (state.matrix.length <= 1) {
        return;
    }

    state.rowLabels.pop();
    state.matrix.pop();
    renderMatrix();
    refreshCostView();
}

function addColumn() {
    state.colLabels.push(`Col ${state.colLabels.length + 1}`);
    state.matrix.forEach(row => row.push(''));
    renderMatrix();
    refreshCostView();
}

function removeColumn() {
    if (state.colLabels.length <= 1) {
        return;
    }

    state.colLabels.pop();
    state.matrix.forEach(row => row.pop());
    renderMatrix();
    refreshCostView();
}

// Input Handling Function (where you can tab out of the input and it will update the state accordingly)

function updateStateFromInput(event) {
    const input = event.target;
    if (!input.dataset.labelType && input.dataset.row === undefined) {
        return;
    }

    if (input.dataset.labelType === 'row') {
        const rowIndex = Number(input.dataset.row);
        state.rowLabels[rowIndex] = input.value;
    } else if (input.dataset.labelType === 'col') {
        const colIndex = Number(input.dataset.col);
        state.colLabels[colIndex] = input.value;
    } else if (input.dataset.row !== undefined && input.dataset.col !== undefined) {
        const rowIndex = Number(input.dataset.row);
        const colIndex = Number(input.dataset.col);
        state.matrix[rowIndex][colIndex] = input.value;
    }
}

// Cost Matrix Application Function

function applyCostMatrix(type) {
    const baseValue = calculateMax();
    if (type === 'max' && typeof baseValue !== 'number') {
        costTableWrapper.innerHTML = `<p>No numeric values available to compute the ${type} cost matrix.</p>`;
        rowReductionTableWrapper.innerHTML = '';
        return;
    }

    if (type === 'min') {
        const numeric = getNumericMatrix();
        const hasNumbers = numeric.some(row => row.some(value => value !== null));
        if (!hasNumbers) {
            costTableWrapper.innerHTML = `<p>No numeric values available to compute the ${type} cost matrix.</p>`;
            rowReductionTableWrapper.innerHTML = '';
            return;
        }
    }

    const costMatrix = calculateCostMatrix(type, baseValue);
    renderCostMatrix(costMatrix, type === 'max' ? 'Maximize' : 'Minimize', costTableWrapper);
    
    const reducedMatrix = calculateRowReduction(costMatrix);
    renderCostMatrix(reducedMatrix, type === 'max' ? 'Maximize (Row Reduced)' : 'Minimize (Row Reduced)', rowReductionTableWrapper);

    const columnReducedMatrix = calculateColumnReduction(reducedMatrix);
    renderCostMatrix(columnReducedMatrix, type === 'max' ? 'Maximize (Column Reduced)' : 'Minimize (Column Reduced)', columnReductionTableWrapper);

    independentZero(columnReducedMatrix, type);
}

addRowBtn.addEventListener('click', addRow);
removeRowBtn.addEventListener('click', removeRow);
addColBtn.addEventListener('click', addColumn);
removeColBtn.addEventListener('click', removeColumn);
addMaxBtn.addEventListener('click', updateMaxDisplay);
addMinBtn.addEventListener('click', updateMinDisplay);
tableWrapper.addEventListener('input', updateStateFromInput);
renderMatrix();

// Ensure anchored sections are not hidden under the header by setting
// a CSS variable with the header height. This keeps `scroll-padding-top`
// in sync across resize/orientation changes.
function updateHeaderOffset() {
    const header = document.querySelector('header');
    if (!header) return;
    const h = header.offsetHeight;
    document.documentElement.style.setProperty('--header-height', h + 'px');
}

window.addEventListener('load', updateHeaderOffset);
window.addEventListener('resize', updateHeaderOffset);
window.addEventListener('orientationchange', updateHeaderOffset);