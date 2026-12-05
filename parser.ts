import Utils from 'utils';

export default class Parser {
    private idx: number = 0;
    public variables: string[] = [];
    
    constructor(private tokens: string[]) {
        this.idx = 0;
        this.variables = [];
    }
    
    private static AND_TOKEN = '&&';
    private static OR_TOKEN = '||';
    private static XOR_TOKEN = '^';
    private static IMPLIES_TOKEN = '=>';
    private static IFF_TOKEN = '<=>';
    private static NOT_TOKEN = '!';
    private static LEFT_PAREN_TOKEN = '(';
    private static RIGHT_PAREN_TOKEN = ')';


    private static VALID_TOKENS = [
        Parser.AND_TOKEN,
        Parser.OR_TOKEN,
        Parser.XOR_TOKEN,
        Parser.IMPLIES_TOKEN,
        Parser.IFF_TOKEN,
        Parser.NOT_TOKEN,
        Parser.LEFT_PAREN_TOKEN, 
        Parser.RIGHT_PAREN_TOKEN
    ];

    // Word forms of the operators, each mapped to the symbol token it stands for.
    // Always reserved, so they can't be variable names. Words and symbols can be mixed freely.
    // Ordered tightest-binding first (the modal hint uses this order).
    public static NATURAL_OPERATORS: { [word: string]: string } = {
        not: Parser.NOT_TOKEN,
        and: Parser.AND_TOKEN,
        xor: Parser.XOR_TOKEN,
        or: Parser.OR_TOKEN,
        implies: Parser.IMPLIES_TOKEN,
        iff: Parser.IFF_TOKEN,
    };

    public static evaluateTruth(node: any, vals: boolean[], variables: string[]): boolean {

        const varMap: { [key: string]: boolean } = {};
        for (let i = 0; i < variables.length; i++) {
            varMap[variables[i]] = vals[i];
        }

        if (node instanceof VariableNode) {
            return varMap[node.name];
        } 

        if (node instanceof NotNode) {
            return !this.evaluateTruth(node.child, vals, variables);
        }

        let a = this.evaluateTruth(node.left, vals, variables);
        let b = this.evaluateTruth(node.right, vals, variables);

        if (node.operator == Parser.AND_TOKEN) {
            return a && b;
        }
        if (node.operator == Parser.OR_TOKEN) {
            return a || b;
        }
        if (node.operator == Parser.XOR_TOKEN) {
            return a !== b;
        }
        if (node.operator == Parser.IMPLIES_TOKEN) {
            return !a || b;
        }
        if (node.operator == Parser.IFF_TOKEN) {
            return a === b;
        }

        throw new Error("Unknown operator: " + node.operator);
    }

    // Operator words (see NATURAL_OPERATORS) are converted to their symbol tokens here,
    // so the parser only ever sees one form.
    public static tokenize(exp: string): string[] {
        let tokens: string[] = [];
        let pos: number = 0;
        let text = exp;
        while (pos < text.length) {
            if (/\s/.test(text.charAt(pos))) { // Whitespace separates tokens but is not one
                pos++;
            } else if (Utils.isLetter(text.charAt(pos))) { // Not an operator
                let start: number = pos;
                while(pos < text.length && Utils.isLetter(text.charAt(pos))) {
                    pos++;
                }
                let token = text.slice(start, pos);
                // A whole word that is an operator word becomes that operator; anything else is a variable
                const operator = Parser.NATURAL_OPERATORS[token.toLowerCase()];
                tokens.push(operator ?? token);
            } else {
                let known_token: boolean = false;
                for(const token of this.VALID_TOKENS) {
                    let slice = text.slice(pos, pos+token.length);
                    if (slice == token) {
                        tokens.push(token);
                        pos += token.length;
                        known_token = true;
                        break;
                    }
                }
                if (!known_token) throw new SyntaxError("Unknown token: " + text.charAt(pos));
            }
        }
        return tokens;
    }

    public parse(): any{
        let node = this.iff();
        if (this.peek() != null) {
            throw new SyntaxError("Unexpected token: " + this.peek());
        }
        return node;
    }

    private peek(): string | null {
        if (this.idx < this.tokens.length) {
            return this.tokens[this.idx];
        }
        return null;
    }

    private next(): string | null {
        let token = this.peek();
        this.idx += 1;
        return token;
    }

    private expect(token: string) {
        let seen = this.next();
        if (seen != token) {
            throw new SyntaxError("An error occured while parsing the expression: expected '" + token +"' got '" + seen);
        }
    }

    // Precedence, loosest to tightest: <=>, =>, ||, ^, &&, !

    // Iff is left-associative (it's associative anyway, so grouping doesn't change the result)
    private iff(): any {
        let node: any = this.implies();
        while (this.peek() == Parser.IFF_TOKEN) {
            this.next();
            node = new BinaryOperatorNode(Parser.IFF_TOKEN, node, this.implies());
        }
        return node;
    }

    // Implication is right-associative: a => b => c is a => (b => c)
    private implies(): any {
        let node: any = this.or();
        if (this.peek() == Parser.IMPLIES_TOKEN) {
            this.next();
            node = new BinaryOperatorNode(Parser.IMPLIES_TOKEN, node, this.implies());
        }
        return node;
    }

    private or(): any {
        let node: any = this.xor();
        while (this.peek() == Parser.OR_TOKEN) {
            this.next();
            node = new BinaryOperatorNode(Parser.OR_TOKEN, node, this.xor());
        }
        return node;
    }

    private xor(): any {
        let node: any = this.and();
        while (this.peek() == Parser.XOR_TOKEN) {
            this.next();
            node = new BinaryOperatorNode(Parser.XOR_TOKEN, node, this.and());
        }
        return node;
    }

    private and(): any {
        let node: any = this.not();
        while (this.peek() == Parser.AND_TOKEN) {
            this.next();
            node = new BinaryOperatorNode(Parser.AND_TOKEN, node, this.not());
        }
        return node;
    }

    private not(): any {
        if (this.peek() == Parser.NOT_TOKEN) {
            this.next();
            return new NotNode(this.not());
        }
        return this.atom()
    }

    private atom(): any {
        let token = this.next();
        if (token == Parser.LEFT_PAREN_TOKEN) {
            let node = this.iff();
            this.expect(Parser.RIGHT_PAREN_TOKEN);
            return node;
        }

        if (token == null || !Utils.isAlphabetical(token)) {
            throw new SyntaxError("Expected variable got '" + token + "'");
        }

        this.variables.push(token);
        return new VariableNode(token);
    }
}

class VariableNode {
    constructor(public name: string) {}

    toString(): string {
        return this.name;
    }
}

class NotNode {
    constructor(public child: any) {}

    toString(): string{
        return "!" + String(this.child);
    }
}

class BinaryOperatorNode {
    constructor(public operator: string, public left: any, public right: any) {}

    toString(): string{
        return "(" + String(this.left) + this.operator + String(this.right) + ")";
    }
}