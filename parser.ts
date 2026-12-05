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
    private static NOT_TOKEN = '!';
    private static LEFT_PAREN_TOKEN = '(';
    private static RIGHT_PAREN_TOKEN = ')';


    private static VALID_TOKENS = [
        Parser.AND_TOKEN,
        Parser.OR_TOKEN,
        Parser.NOT_TOKEN,
        Parser.LEFT_PAREN_TOKEN, 
        Parser.RIGHT_PAREN_TOKEN
    ];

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

        throw new Error("Unknown operator: " + node.operator);
    }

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
                tokens.push(token);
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
        let node = this.or();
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

    private or() {
        let node: any = this.and();
        while (this.peek() == Parser.OR_TOKEN) {
            this.next();
            node = new BinaryOperatorNode(Parser.OR_TOKEN, node, this.and());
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
            let node = this.or();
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