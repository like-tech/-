class KenKenGame {
    constructor() {
        this.size = 6;
        this.board = Array(this.size * this.size).fill(0);
        this.cages = [];
        this.solution = [];
        this.selectedCell = null;
        this.startTime = null;
        this.timerInterval = null;
        this.initGame();
    }

    initGame() {
        this.generateValidSolution();
        this.generateValidCages();
        this.board = Array(this.size * this.size).fill(0);
        this.renderBoard();
        this.setupEventListeners();
        this.startTimer();
    }

    generateValidSolution() {
        // 生成有效的6x6拉丁方解决方案
        const isValid = (board, index, num) => {
            const row = Math.floor(index / this.size);
            const col = index % this.size;
            
            // 检查行
            for (let i = 0; i < this.size; i++) {
                if (board[row * this.size + i] === num) return false;
            }
            
            // 检查列
            for (let i = 0; i < this.size; i++) {
                if (board[i * this.size + col] === num) return false;
            }
            
            return true;
        };

        const backtrack = (board, index) => {
            if (index === this.size * this.size) return [...board];
            
            const row = Math.floor(index / this.size);
            const col = index % this.size;
            
            const nums = [1, 2, 3, 4, 5, 6];
            // 随机打乱数字顺序增加随机性
            for (let i = nums.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [nums[i], nums[j]] = [nums[j], nums[i]];
            }
            
            for (const num of nums) {
                if (isValid(board, index, num)) {
                    board[index] = num;
                    const result = backtrack(board, index + 1);
                    if (result) return result;
                    board[index] = 0;
                }
            }
            return null;
        };

        this.solution = backtrack(Array(this.size * this.size).fill(0), 0);
    }

    generateValidCages() {
        this.cages = [];
        const visited = new Set();
        const allCells = Array.from({length: this.size * this.size}, (_, i) => i);
        
        while (allCells.length > 0) {
            const startCell = allCells.shift();
            if (visited.has(startCell)) continue;
            
            const cage = { cells: [startCell] };
            visited.add(startCell);
            
            // 随机决定笼子大小(2-4个单元格)
            const cageSize = Math.min(2 + Math.floor(Math.random() * 3), allCells.length + 1);
            
            // 添加相邻单元格
            while (cage.cells.length < cageSize && allCells.length > 0) {
                const lastCell = cage.cells[cage.cells.length - 1];
                const neighbors = this.getNeighbors(lastCell).filter(c => !visited.has(c) && allCells.includes(c));
                
                if (neighbors.length === 0) break;
                
                const nextCell = neighbors[Math.floor(Math.random() * neighbors.length)];
                cage.cells.push(nextCell);
                visited.add(nextCell);
                allCells.splice(allCells.indexOf(nextCell), 1);
            }
            
            // 确保减法除法只有2格
            if (cage.cells.length === 2 && Math.random() > 0.5) {
                cage.operator = this.getValidOperator(cage.cells, ['-', '÷']);
            } else {
                cage.operator = this.getValidOperator(cage.cells, ['+', '×']);
            }
            
            cage.target = this.calculateTarget(cage.cells, cage.operator);
            
            this.cages.push(cage);
        }
    }

    getValidOperator(cells, operators = ['+', '-', '×', '÷']) {
        const validOperators = operators.filter(op => {
            try {
                const target = this.calculateTarget(cells, op);
                return Number.isInteger(target) && target > 0;
            } catch {
                return false;
            }
        });
        return validOperators[Math.floor(Math.random() * validOperators.length)] || '+';
    }

    calculateTarget(cells, operator) {
        const values = cells.map(i => this.solution[i]);
        switch (operator) {
            case '+': return values.reduce((a, b) => a + b);
            case '-': 
                const [a, b] = values.sort((x, y) => y - x);
                return a - b;
            case '×': return values.reduce((a, b) => a * b);
            case '÷': 
                const [dividend, divisor] = values.sort((x, y) => y - x);
                if (divisor === 0 || dividend % divisor !== 0) {
                    throw new Error("Invalid division");
                }
                return dividend / divisor;
        }
    }

    renderBoard() {
        const container = document.getElementById('game-container');
        container.innerHTML = '';
        
        for (let i = 0; i < this.size * this.size; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.index = i;
            cell.textContent = this.board[i] || '';
            
            const cage = this.findCageForCell(i);
            if (cage && cage.cells[0] === i) {
                const label = document.createElement('div');
                label.className = 'cage-label';
                label.textContent = `${cage.target}${cage.operator}`;
                cell.appendChild(label);
            }
            
            this.applyCageBorders(cell, i);
            cell.addEventListener('click', () => this.handleCellClick(i));
            container.appendChild(cell);
        }
    }

    applyCageBorders(cell, index) {
        const cage = this.findCageForCell(index);
        if (!cage) return;
        
        const positions = cage.cells.map(c => ({row: Math.floor(c / this.size), col: c % this.size}));
        const currentPos = {row: Math.floor(index / this.size), col: index % this.size};
        
        if (!positions.some(p => p.row === currentPos.row - 1 && p.col === currentPos.col)) {
            cell.classList.add('cage-border-top');
        }
        if (!positions.some(p => p.row === currentPos.row && p.col === currentPos.col + 1)) {
            cell.classList.add('cage-border-right');
        }
        if (!positions.some(p => p.row === currentPos.row + 1 && p.col === currentPos.col)) {
            cell.classList.add('cage-border-bottom');
        }
        if (!positions.some(p => p.row === currentPos.row && p.col === currentPos.col - 1)) {
            cell.classList.add('cage-border-left');
        }
    }

    handleCellClick(index) {
        this.selectedCell = index;
        this.showNumberSelector(index);
    }

    showNumberSelector(index) {
        const selector = document.getElementById('number-selector');
        selector.innerHTML = '';
        
        const cell = document.querySelector(`[data-index="${index}"]`);
        const cellRect = cell.getBoundingClientRect();
        
        selector.style.left = `${cellRect.left}px`;
        selector.style.top = `${cellRect.bottom + 5}px`;
        
        for (let num = 1; num <= 6; num++) {
            const btn = document.createElement('div');
            btn.className = 'number-btn';
            btn.textContent = num;
            btn.addEventListener('click', () => this.selectNumber(num));
            selector.appendChild(btn);
        }
        
        selector.classList.remove('hidden');
    }

    selectNumber(num) {
        if (this.selectedCell !== null) {
            this.board[this.selectedCell] = num;
            this.renderBoard();
            document.getElementById('number-selector').classList.add('hidden');
            this.checkWinCondition();
        }
    }

    checkWinCondition() {
        // 检查行和列是否有重复
        for (let i = 0; i < this.size; i++) {
            const row = this.board.slice(i * this.size, (i + 1) * this.size);
            const col = [];
            for (let j = 0; j < this.size; j++) {
                col.push(this.board[i + j * this.size]);
            }
            
            if (new Set(row.filter(n => n !== 0)).size !== row.filter(n => n !== 0).length || 
                new Set(col.filter(n => n !== 0)).size !== col.filter(n => n !== 0).length) {
                return false;
            }
        }
        
        // 检查笼子规则
        for (const cage of this.cages) {
            const values = cage.cells.map(i => this.board[i]);
            if (values.includes(0)) continue;
            
            let result;
            switch (cage.operator) {
                case '+': result = values.reduce((a, b) => a + b); break;
                case '-': 
                    const [a, b] = values.sort((x, y) => y - x);
                    result = a - b;
                    break;
                case '×': result = values.reduce((a, b) => a * b); break;
                case '÷': 
                    const [dividend, divisor] = values.sort((x, y) => y - x);
                    result = dividend / divisor;
                    break;
            }
            
            if (Math.abs(result - cage.target) > 0.001) {
                return false;
            }
        }
        
        // 检查是否全部填满
        if (this.board.includes(0)) return false;
        
        clearInterval(this.timerInterval);
        setTimeout(() => alert('恭喜你赢了！'), 100);
        return true;
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.startTime = new Date();
        this.timerInterval = setInterval(() => {
            const elapsed = Math.floor((new Date() - this.startTime) / 1000);
            const minutes = Math.floor(elapsed / 60).toString().padStart(2, '0');
            const seconds = (elapsed % 60).toString().padStart(2, '0');
            document.getElementById('timer').textContent = `${minutes}:${seconds}`;
        }, 1000);
    }

    getNeighbors(index) {
        const neighbors = [];
        const row = Math.floor(index / this.size);
        const col = index % this.size;
        
        if (row > 0) neighbors.push(index - this.size);
        if (row < this.size - 1) neighbors.push(index + this.size);
        if (col > 0) neighbors.push(index - 1);
        if (col < this.size - 1) neighbors.push(index + 1);
        
        return neighbors;
    }

    findCageForCell(index) {
        return this.cages.find(cage => cage.cells.includes(index));
    }

    setupEventListeners() {
        document.getElementById('new-game').addEventListener('click', () => {
            this.initGame();
        });
        
        document.getElementById('check').addEventListener('click', () => {
            const isComplete = this.checkWinCondition();
            if (!isComplete) alert("答案不正确或未完成");
        });
        
        document.getElementById('hint').addEventListener('click', () => {
            if (this.selectedCell !== null) {
                this.board[this.selectedCell] = this.solution[this.selectedCell];
                this.renderBoard();
            }
        });
        
        document.addEventListener('click', (e) => {
            const selector = document.getElementById('number-selector');
            if (!e.target.closest('#number-selector') && !e.target.closest('.cell')) {
                selector.classList.add('hidden');
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new KenKenGame();
});
