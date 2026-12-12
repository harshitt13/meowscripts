const MAX_ITERATIONS = 10000;
const MAX_EXECUTION_TIME_MS = 5000;
const MAX_CATNAP_SECONDS = 3;
const MAX_STRING_LENGTH = 16 * 1024;
const MAX_CONCATENATED_LENGTH = 1024 * 1024;
const MAX_OUTPUT_BYTES = 64 * 1024;

class ExecutionLimitError extends Error {}

class MeowScriptInterpreter {
  async execute(code) {
    this.variables = Object.create(null);
    this.output = [];
    this.outputBytes = 0;
    this.concatenatedLength = 0;
    this.iterationCount = 0;
    this.deadline = performance.now() + MAX_EXECUTION_TIME_MS;

    const lines = code.split('\n').map(line => line.trim()).filter(Boolean);
    let program;
    try {
      program = this.parseBlock(lines, 0).statements;
    } catch (error) {
      return 'Error: ' + error.message;
    }

    await this.runBlock(program);
    return this.output.join('\n');
  }

  checkLimits() {
    this.iterationCount++;
    if (this.iterationCount > MAX_ITERATIONS) {
      throw new ExecutionLimitError('Execution limit exceeded (too many iterations). Possible infinite loop.');
    }
    this.checkDeadline();
  }

  checkDeadline() {
    if (performance.now() >= this.deadline) {
      throw new ExecutionLimitError('Execution timeout (5 seconds). Your program took too long.');
    }
  }

  appendOutput(text) {
    this.outputBytes += Buffer.byteLength(text) + (this.output.length ? 1 : 0);
    if (this.outputBytes > MAX_OUTPUT_BYTES) {
      throw new ExecutionLimitError('Output exceeds the 64 KiB limit.');
    }
    this.output.push(text);
  }

  concatenate(left, right) {
    const length = left.length + right.length;
    this.concatenatedLength += length;
    if (length > MAX_STRING_LENGTH || this.concatenatedLength > MAX_CONCATENATED_LENGTH) {
      throw new ExecutionLimitError('String length or concatenation budget exceeded.');
    }
    return left + right;
  }

  parseBlock(lines, start, openingLine) {
    const statements = [];
    let index = start;

    while (index < lines.length) {
      const line = lines[index++];
      if (line.startsWith('~ purr purr')) continue;
      if (line === '}' || /^}\s*scratch\s*{$/.test(line)) {
        if (openingLine) return { statements, index, closingLine: line };
        throw new SyntaxError('Unexpected block terminator: ' + line);
      }

      const condition = line.match(/^(if|while)\s*\((.*)\)\s*({)?$/);
      const tryHeader = line.match(/^try\s*({)?$/);
      if (!condition && !tryHeader) {
        statements.push({ type: 'command', line });
        continue;
      }

      const hasOpeningBrace = condition ? condition[3] : tryHeader[1];
      if (!hasOpeningBrace && lines[index++] !== '{') {
        throw new SyntaxError('Missing opening brace for: ' + line);
      }

      const body = this.parseBlock(lines, index, line);
      index = body.index;
      if (condition) {
        if (body.closingLine !== '}') {
          throw new SyntaxError('Unexpected scratch block after: ' + line);
        }
        statements.push({ type: condition[1], condition: condition[2], body: body.statements });
        continue;
      }

      if (body.closingLine === '}') {
        const scratchHeader = lines[index++];
        if (scratchHeader === 'scratch') {
          if (lines[index++] !== '{') throw new SyntaxError('Missing opening brace for scratch');
        } else if (!/^scratch\s*{$/.test(scratchHeader ?? '')) {
          throw new SyntaxError('Missing scratch block after try');
        }
      }

      const handler = this.parseBlock(lines, index, 'scratch');
      if (handler.closingLine !== '}') {
        throw new SyntaxError('Unexpected scratch block after scratch');
      }
      index = handler.index;
      statements.push({ type: 'try', body: body.statements, handler: handler.statements });
    }

    if (openingLine) throw new SyntaxError('Missing closing brace for: ' + openingLine);
    return { statements };
  }

  async runBlock(statements, strict = false) {
    for (const statement of statements) {
      this.checkLimits();
      try {
        await this.runStatement(statement, strict);
      } catch (error) {
        if (strict || error instanceof ExecutionLimitError) throw error;
        this.appendOutput('Error: ' + error.message);
      }
    }
  }

  async runStatement(statement, strict) {
    switch (statement.type) {
      case 'if':
        if (this.safeEvaluate(statement.condition)) await this.runBlock(statement.body, strict);
        break;
      case 'while':
        while (this.safeEvaluate(statement.condition)) {
          this.checkLimits();
          await this.runBlock(statement.body, strict);
        }
        break;
      case 'try':
        try {
          await this.runBlock(statement.body, true);
        } catch (error) {
          if (error instanceof ExecutionLimitError) throw error;
          await this.runBlock(statement.handler, strict);
        }
        break;
      case 'command':
        await this.runCommand(statement.line);
        break;
    }
  }

  async runCommand(line) {
    const print = line.match(/^meow\((.*)\)$/);
    if (print) {
      this.appendOutput(String(this.safeEvaluate(print[1])));
      return;
    }

    if (line.startsWith('purr()')) {
      this.appendOutput('😸 Purring...');
      return;
    }

    const nap = line.match(/^catnap\((\d+)\)$/);
    if (nap) {
      const seconds = Math.min(Number(nap[1]), MAX_CATNAP_SECONDS);
      if (seconds * 1000 >= this.deadline - performance.now()) {
        throw new ExecutionLimitError('This catnap would exceed the 5 second execution limit.');
      }
      await new Promise(resolve => setTimeout(resolve, seconds * 1000));
      this.checkDeadline();
      this.appendOutput(`😴 Napped for ${seconds} second(s)...`);
      return;
    }

    const assignment = line.match(/^([a-zA-Z_]\w*)\s*=(?!=)\s*(.*)$/);
    if (assignment) {
      this.variables[assignment[1]] = this.safeEvaluate(assignment[2]);
      return;
    }

    if (line.startsWith('meow(')) throw new SyntaxError('Invalid meow syntax: ' + line);
    if (line.startsWith('catnap(')) throw new SyntaxError('Invalid catnap syntax: ' + line);
    throw new SyntaxError('Unknown command: ' + line);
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
            left = this.concatenate(String(left), String(right));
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
        if (Object.hasOwn(this.variables, token.value)) {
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
module.exports.ExecutionLimitError = ExecutionLimitError;
