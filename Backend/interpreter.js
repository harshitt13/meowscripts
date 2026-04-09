const MAX_ITERATIONS = 10000;
const MAX_EXECUTION_TIME_MS = 5000;
const MAX_CATNAP_SECONDS = 3;

class MeowScriptInterpreter {
  constructor() {
    this.variables = {};
    this.output = [];
    this.iterationCount = 0;
    this.startTime = null;
  }

  async execute(code) {
    this.variables = {};
    this.output = [];
    this.iterationCount = 0;
    this.startTime = Date.now();

    const lines = code.split('\n').map(line => line.trim()).filter(line => line);
    let i = 0;

    while (i < lines.length) {
      this.checkLimits();
      i = await this.runLine(lines, i);
    }

    return this.output.join('\n');
  }

  checkLimits() {
    this.iterationCount++;
    if (this.iterationCount > MAX_ITERATIONS) {
      throw new Error('Execution limit exceeded (too many iterations). Possible infinite loop.');
    }
    if (Date.now() - this.startTime > MAX_EXECUTION_TIME_MS) {
      throw new Error('Execution timeout (5 seconds). Your program took too long.');
    }
  }

  async runLine(lines, index) {
    const line = lines[index];

    if (!line || line.startsWith('~ purr purr') || line === '}') {
      return index + 1;
    }

    try {
      if (line.startsWith('meow(')) {
        const match = line.match(/^meow\((.*)\)\s*$/);
        if (match) {
          const result = this.safeEvaluate(match[1]);
          this.output.push(String(result));
        } else {
          throw new Error(`Invalid meow syntax: ${line}`);
        }
      }
      else if (line.startsWith('purr()')) {
        this.output.push('😸 Purring...');
      }
      else if (line.startsWith('catnap(')) {
        const timeMatch = line.match(/^catnap\((\d+)\)\s*$/);
        if (timeMatch) {
          const seconds = Math.min(parseInt(timeMatch[1]), MAX_CATNAP_SECONDS);
          await new Promise(resolve => setTimeout(resolve, seconds * 1000));
          this.output.push(`😴 Napped for ${seconds} second(s)...`);
        } else {
          throw new Error(`Invalid catnap syntax: ${line}`);
        }
      }
      else if (line.startsWith('if')) {
        return await this.handleIfBlock(lines, index);
      }
      else if (line.startsWith('while')) {
        return await this.handleWhileLoop(lines, index);
      }
      else if (line.startsWith('try')) {
        return await this.handleTryCatch(lines, index);
      }
      else if (line.includes('=') && !line.includes('==') && !line.includes('!=') && !line.includes('>=') && !line.includes('<=')) {
        const eqIndex = line.indexOf('=');
        const key = line.substring(0, eqIndex).trim();
        const value = line.substring(eqIndex + 1).trim();

        if (!/^[a-zA-Z_]\w*$/.test(key)) {
          throw new Error(`Invalid variable name: ${key}`);
        }

        this.variables[key] = this.safeEvaluate(value);
      }
      else {
        throw new Error(`Unknown command: ${line}`);
      }
    } catch (error) {
      this.output.push(`Error: ${error.message}`);
    }

    return index + 1;
  }

  findBlockEnd(lines, index) {
    let depth = 0;
    for (let i = index; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.includes('{')) depth++;
      if (line.includes('}')) {
        depth--;
        if (depth === 0) return i;
      }
    }
    return lines.length - 1;
  }

  extractBlock(lines, startIndex) {
    const endIndex = this.findBlockEnd(lines, startIndex);
    const block = [];
    for (let i = startIndex + 1; i < endIndex; i++) {
      const line = lines[i].trim();
      if (line && line !== '{' && line !== '}') {
        block.push(line);
      }
    }
    return { block, endIndex };
  }

  async handleIfBlock(lines, index) {
    const conditionMatch = lines[index].match(/^if\s*\((.*)\)\s*\{?\s*$/);
    if (!conditionMatch) {
      this.output.push(`Error: Invalid if syntax: ${lines[index]}`);
      return index + 1;
    }

    const { block, endIndex } = this.extractBlock(lines, index);
    const conditionResult = this.safeEvaluate(conditionMatch[1]);

    if (conditionResult) {
      for (const cmd of block) {
        this.checkLimits();
        await this.runLine([cmd], 0);
      }
    }

    return endIndex + 1;
  }

  async handleWhileLoop(lines, index) {
    const conditionMatch = lines[index].match(/^while\s*\((.*)\)\s*\{?\s*$/);
    if (!conditionMatch) {
      this.output.push(`Error: Invalid while syntax: ${lines[index]}`);
      return index + 1;
    }

    const { block, endIndex } = this.extractBlock(lines, index);

    while (this.safeEvaluate(conditionMatch[1])) {
      this.checkLimits();
      for (const cmd of block) {
        this.checkLimits();
        await this.runLine([cmd], 0);
      }
    }

    return endIndex + 1;
  }

  async handleTryCatch(lines, index) {
    const tryBlock = [];
    const catchBlock = [];
    let phase = 'try';
    let depth = 0;
    let finalEnd = index;

    for (let i = index; i < lines.length; i++) {
      const line = lines[i].trim();
      finalEnd = i;

      for (const ch of line) {
        if (ch === '{') depth++;
        if (ch === '}') depth--;
      }

      if (line.includes('scratch')) {
        phase = 'scratch';
        continue;
      }

      if (line.startsWith('try') || line === '{' || line === '}') {
        if (depth <= 0 && i > index) break;
        continue;
      }

      if (phase === 'try') {
        tryBlock.push(line);
      } else {
        catchBlock.push(line);
      }

      if (depth <= 0 && i > index) break;
    }

    try {
      for (const cmd of tryBlock) {
        this.checkLimits();
        await this.runLineStrict([cmd], 0);
      }
    } catch (e) {
      for (const cmd of catchBlock) {
        this.checkLimits();
        await this.runLine([cmd], 0);
      }
    }

    return finalEnd + 1;
  }

  async runLineStrict(lines, index) {
    const line = lines[index];

    if (!line || line.startsWith('~ purr purr') || line === '}') {
      return index + 1;
    }

    if (line.startsWith('meow(')) {
      const match = line.match(/^meow\((.*)\)\s*$/);
      if (match) {
        const result = this.safeEvaluate(match[1]);
        this.output.push(String(result));
      } else {
        throw new Error(`Invalid meow syntax: ${line}`);
      }
    } else if (line.startsWith('purr()')) {
      this.output.push('😸 Purring...');
    } else if (line.includes('=') && !line.includes('==') && !line.includes('!=') && !line.includes('>=') && !line.includes('<=')) {
      const eqIndex = line.indexOf('=');
      const key = line.substring(0, eqIndex).trim();
      const value = line.substring(eqIndex + 1).trim();

      if (!/^[a-zA-Z_]\w*$/.test(key)) {
        throw new Error(`Invalid variable name: ${key}`);
      }

      this.variables[key] = this.safeEvaluate(value);
    } else {
      throw new Error(`Unknown command: ${line}`);
    }

    return index + 1;
  }

  tokenize(expr) {
    const tokens = [];
    let i = 0;

    while (i < expr.length) {
      if (/\s/.test(expr[i])) {
        i++;
        continue;
      }

      if (expr[i] === '"') {
        let str = '';
        i++;
        while (i < expr.length && expr[i] !== '"') {
          if (expr[i] === '\\' && i + 1 < expr.length) {
            i++;
            if (expr[i] === 'n') str += '\n';
            else if (expr[i] === 't') str += '\t';
            else str += expr[i];
          } else {
            str += expr[i];
          }
          i++;
        }
        i++;
        tokens.push({ type: 'string', value: str });
        continue;
      }

      if (expr[i] === "'") {
        let str = '';
        i++;
        while (i < expr.length && expr[i] !== "'") {
          if (expr[i] === '\\' && i + 1 < expr.length) {
            i++;
            if (expr[i] === 'n') str += '\n';
            else if (expr[i] === 't') str += '\t';
            else str += expr[i];
          } else {
            str += expr[i];
          }
          i++;
        }
        i++;
        tokens.push({ type: 'string', value: str });
        continue;
      }

      if (/\d/.test(expr[i]) || (expr[i] === '-' && i + 1 < expr.length && /\d/.test(expr[i + 1]) && (tokens.length === 0 || ['op', 'lparen'].includes(tokens[tokens.length - 1].type)))) {
        let num = '';
        if (expr[i] === '-') {
          num = '-';
          i++;
        }
        while (i < expr.length && (/\d/.test(expr[i]) || expr[i] === '.')) {
          num += expr[i];
          i++;
        }
        tokens.push({ type: 'number', value: parseFloat(num) });
        continue;
      }

      if (i + 1 < expr.length) {
        const twoChar = expr[i] + expr[i + 1];
        if (['==', '!=', '>=', '<=', '&&', '||'].includes(twoChar)) {
          tokens.push({ type: 'op', value: twoChar });
          i += 2;
          continue;
        }
      }

      if (['+', '-', '*', '/', '%', '>', '<', '!'].includes(expr[i])) {
        tokens.push({ type: 'op', value: expr[i] });
        i++;
        continue;
      }

      if (expr[i] === '(') {
        tokens.push({ type: 'lparen' });
        i++;
        continue;
      }
      if (expr[i] === ')') {
        tokens.push({ type: 'rparen' });
        i++;
        continue;
      }

      if (/[a-zA-Z_]/.test(expr[i])) {
        let name = '';
        while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
          name += expr[i];
          i++;
        }

        if (name === 'true') {
          tokens.push({ type: 'boolean', value: true });
        } else if (name === 'false') {
          tokens.push({ type: 'boolean', value: false });
        } else {
          tokens.push({ type: 'identifier', value: name });
        }
        continue;
      }

      i++;
    }

    return tokens;
  }

  safeEvaluate(expr) {
    const tokens = this.tokenize(expr.trim());
    if (tokens.length === 0) return '';

    let pos = 0;

    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];

    const parseOr = () => {
      let left = parseAnd();
      while (peek() && peek().type === 'op' && peek().value === '||') {
        consume();
        const right = parseAnd();
        left = left || right;
      }
      return left;
    };

    const parseAnd = () => {
      let left = parseEquality();
      while (peek() && peek().type === 'op' && peek().value === '&&') {
        consume();
        const right = parseEquality();
        left = left && right;
      }
      return left;
    };

    const parseEquality = () => {
      let left = parseComparison();
      while (peek() && peek().type === 'op' && (peek().value === '==' || peek().value === '!=')) {
        const op = consume().value;
        const right = parseComparison();
        if (op === '==') left = left == right;
        else left = left != right;
      }
      return left;
    };

    const parseComparison = () => {
      let left = parseAddSub();
      while (peek() && peek().type === 'op' && ['>', '<', '>=', '<='].includes(peek().value)) {
        const op = consume().value;
        const right = parseAddSub();
        if (op === '>') left = left > right;
        else if (op === '<') left = left < right;
        else if (op === '>=') left = left >= right;
        else left = left <= right;
      }
      return left;
    };

    const parseAddSub = () => {
      let left = parseMulDiv();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        if (op === '+') {
          if (typeof left === 'string' || typeof right === 'string') {
            left = String(left) + String(right);
          } else {
            left = left + right;
          }
        } else {
          left = left - right;
        }
      }
      return left;
    };

    const parseMulDiv = () => {
      let left = parseUnary();
      while (peek() && peek().type === 'op' && ['*', '/', '%'].includes(peek().value)) {
        const op = consume().value;
        const right = parseUnary();
        if (op === '*') left = left * right;
        else if (op === '/') {
          if (right === 0) throw new Error('Division by zero');
          left = left / right;
        }
        else left = left % right;
      }
      return left;
    };

    const parseUnary = () => {
      if (peek() && peek().type === 'op' && peek().value === '!') {
        consume();
        return !parseUnary();
      }
      if (peek() && peek().type === 'op' && peek().value === '-') {
        consume();
        return -parseUnary();
      }
      return parseAtom();
    };

    const parseAtom = () => {
      const token = peek();

      if (!token) throw new Error('Unexpected end of expression');

      if (token.type === 'number') {
        consume();
        return token.value;
      }

      if (token.type === 'string') {
        consume();
        return token.value;
      }

      if (token.type === 'boolean') {
        consume();
        return token.value;
      }

      if (token.type === 'identifier') {
        consume();
        if (this.variables.hasOwnProperty(token.value)) {
          return this.variables[token.value];
        }
        throw new Error(`${token.value} is not defined`);
      }

      if (token.type === 'lparen') {
        consume();
        const result = parseOr();
        if (peek() && peek().type === 'rparen') {
          consume();
        }
        return result;
      }

      throw new Error(`Unexpected token: ${JSON.stringify(token)}`);
    };

    return parseOr();
  }
}

module.exports = MeowScriptInterpreter;
