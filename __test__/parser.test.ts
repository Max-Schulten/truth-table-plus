import Parser from '../parser';
import Utils from '../utils';

// Parses an expression and returns the tree plus the parser (for its variables)
function parse(expression: string) {
    const parser = new Parser(Parser.tokenize(expression));
    const tree = parser.parse();
    return { parser, tree };
}

// Builds the output column of a truth table the same way main.ts does
function truthColumn(expression: string): { vars: string[]; column: boolean[] } {
    const { parser, tree } = parse(expression);
    const vars = [...new Set(parser.variables)];
    const column = Utils.allCombinations(vars.length).map((vals) => Parser.evaluateTruth(tree, vals, vars));
    return { vars, column };
}

describe('Parser', () => {
    describe('tokenize', () => {
        it.each<[string, string[]]>([
            ['a', ['a']],
            ['a&&b', ['a', '&&', 'b']],
            ['a || b', ['a', '||', 'b']],
            ['!a', ['!', 'a']],
            ['!!a', ['!', '!', 'a']],
            ['(a && b) || !c', ['(', 'a', '&&', 'b', ')', '||', '!', 'c']],
            ['!(a)', ['!', '(', 'a', ')']],
            ['((a))', ['(', '(', 'a', ')', ')']],
            ['', []],
            ['a ^ b', ['a', '^', 'b']],
            ['a=>b', ['a', '=>', 'b']],
            ['!a => (b ^ c)', ['!', 'a', '=>', '(', 'b', '^', 'c', ')']],
            ['a<=>b', ['a', '<=>', 'b']],
            ['a <=> b => c', ['a', '<=>', 'b', '=>', 'c']],
        ])('tokenizes %p', (expression, expected) => {
            expect(Parser.tokenize(expression)).toEqual(expected);
        });

        it('keeps multi-character variable names together', () => {
            expect(Parser.tokenize('rain && !(wet || sun)')).toEqual(['rain', '&&', '!', '(', 'wet', '||', 'sun', ')']);
        });

        it('ignores whitespace between tokens', () => {
            expect(Parser.tokenize('  a\t&&\n b ')).toEqual(['a', '&&', 'b']);
            expect(Parser.tokenize('!(a)&&b')).toEqual(Parser.tokenize(' ! ( a ) && b '));
        });

        it('treats whitespace as a separator between names', () => {
            expect(Parser.tokenize('fo o')).toEqual(['fo', 'o']);
        });

        it('tokenizes non-ASCII letters as variable names', () => {
            expect(Parser.tokenize('é && Жук')).toEqual(['é', '&&', 'Жук']);
        });

        it.each(['a & b', 'a | b', 'a && 1', 'a && *', 'a && b @ c', 'a_b', 'a = b', 'a =< b', 'a > b', 'a < b', 'a <= b', 'a <> b'])(
            'throws SyntaxError on unknown token in %p',
            (expression) => {
                expect(() => Parser.tokenize(expression)).toThrow(SyntaxError);
            },
        );
    });

    describe('parse', () => {
        it.each<[string, string]>([
            ['a', 'a'],
            ['!a', '!a'],
            ['!!a', '!!a'],
            ['a && b', '(a&&b)'],
            ['a || b', '(a||b)'],
            // && binds tighter than ||
            ['a || b && c', '(a||(b&&c))'],
            ['a && b || c', '((a&&b)||c)'],
            // ! binds tighter than &&
            ['!a && b', '(!a&&b)'],
            ['!(a && b)', '!(a&&b)'],
            // Parentheses override precedence
            ['(a || b) && c', '((a||b)&&c)'],
            ['((a))', 'a'],
            // && and || are both left-associative
            ['a || b || c', '((a||b)||c)'],
            ['a && b && c', '((a&&b)&&c)'],
            ['a && b && c && d', '(((a&&b)&&c)&&d)'],
            ['!a && b && !c', '((!a&&b)&&!c)'],
            // ^ sits between && and ||, and is left-associative
            ['a ^ b', '(a^b)'],
            ['a ^ b ^ c', '((a^b)^c)'],
            ['a && b ^ c', '((a&&b)^c)'],
            ['a ^ b && c', '(a^(b&&c))'],
            ['a || b ^ c', '(a||(b^c))'],
            ['a ^ b || c', '((a^b)||c)'],
            ['!a ^ b', '(!a^b)'],
            // => binds loosest and is right-associative
            ['a => b', '(a=>b)'],
            ['a => b => c', '(a=>(b=>c))'],
            ['a || b => c', '((a||b)=>c)'],
            ['a => b || c', '(a=>(b||c))'],
            ['a ^ b => c && d', '((a^b)=>(c&&d))'],
            ['(a => b) => c', '((a=>b)=>c)'],
            ['!(a => b)', '!(a=>b)'],
            // <=> binds loosest of all and is left-associative
            ['a <=> b', '(a<=>b)'],
            ['a <=> b <=> c', '((a<=>b)<=>c)'],
            ['a => b <=> c', '((a=>b)<=>c)'],
            ['a <=> b => c', '(a<=>(b=>c))'],
            ['a || b <=> !c && d', '((a||b)<=>(!c&&d))'],
            ['a <=> (b <=> c)', '(a<=>(b<=>c))'],
        ])('parses %p as %p', (expression, expected) => {
            expect(String(parse(expression).tree)).toBe(expected);
        });

        it('records every variable occurrence in order', () => {
            expect(parse('b && a || b').parser.variables).toEqual(['b', 'a', 'b']);
        });

        it('accepts non-ASCII letter variable names', () => {
            expect(parse('é && Жук').parser.variables).toEqual(['é', 'Жук']);
        });

        it('records multi-character variable names', () => {
            expect(parse('rain && !(wet || sun)').parser.variables).toEqual(['rain', 'wet', 'sun']);
        });

        it.each([
            '',
            'a &&',
            '&& a',
            'a || || b',
            '!',
            'a !',
            '(a && b',
            'a && b)',
            ')a && b(',
            '()',
            'a (b)',
            // Whitespace inside a name gives two adjacent variables
            'fo o',
            'a b && c',
            'a =>',
            '=> a',
            'a ^',
            'a ^^ b',
            'a => => b',
            'a <=>',
            '<=> a',
            'a <=> <=> b',
        ])('throws SyntaxError on invalid expression %p', (expression) => {
            expect(() => parse(expression)).toThrow(SyntaxError);
        });
    });

    describe('evaluateTruth', () => {
        it.each<[string, boolean[]]>([
            ['a', [false, true]],
            ['!a', [true, false]],
            ['!!a', [false, true]],
            ['a && b', [false, false, false, true]],
            ['a || b', [false, true, true, true]],
            ['!(a && b)', [true, true, true, false]],
            ['!a || !b', [true, true, true, false]],
            ['a || b && c', [false, false, false, true, true, true, true, true]],
            ['(a || b) && c', [false, false, false, true, false, true, false, true]],
            ['a ^ b', [false, true, true, false]],
            ['a ^ b ^ c', [false, true, true, false, true, false, false, true]],
            ['a => b', [true, true, false, true]],
            // Variables are ordered by first appearance, so b is the first column here
            ['!b => !a', [true, false, true, true]],
            ['a => b => c', [true, true, true, true, true, true, false, true]],
            ['(a => b) => c', [false, true, false, true, true, true, false, true]],
            ['(a => b) && (b => a)', [true, false, false, true]],
            ['a ^ b => a || b', [true, true, true, true]],
            ['a <=> b', [true, false, false, true]],
            ['a <=> b <=> c', [false, true, true, false, true, false, false, true]],
            // Iff is associative, so grouping doesn't matter
            ['a <=> (b <=> c)', [false, true, true, false, true, false, false, true]],
            ['(a <=> b) <=> !(a ^ b)', [true, true, true, true]],
            ['(a <=> b) <=> ((a => b) && (b => a))', [true, true, true, true]],
        ])('gives the correct truth column for %p', (expression, expected) => {
            expect(truthColumn(expression).column).toEqual(expected);
        });

        it('handles repeated variables as one column', () => {
            const { vars, column } = truthColumn('a && !a || b');
            expect(vars).toEqual(['a', 'b']);
            expect(column).toEqual([false, true, false, true]);
        });

        it('handles multi-character variable names', () => {
            const { vars, column } = truthColumn('rain && !(wet || rain) || sun');
            expect(vars).toEqual(['rain', 'wet', 'sun']);
            // rain && !rain is always false, so the result is just sun
            expect(column).toEqual([false, true, false, true, false, true, false, true]);
        });

        it('maps values to variables by name, not position in the tree', () => {
            const { tree } = parse('b && !a');
            expect(Parser.evaluateTruth(tree, [false, true], ['a', 'b'])).toBe(true);
            expect(Parser.evaluateTruth(tree, [true, true], ['a', 'b'])).toBe(false);
        });
    });
    describe('operator words', () => {
        it.each<[string, string[]]>([
            ['a and b', ['a', '&&', 'b']],
            ['a or b', ['a', '||', 'b']],
            ['not a', ['!', 'a']],
            ['a xor b', ['a', '^', 'b']],
            ['a implies b', ['a', '=>', 'b']],
            ['a iff b', ['a', '<=>', 'b']],
            ['(rain implies wet) and not wet', ['(', 'rain', '=>', 'wet', ')', '&&', '!', 'wet']],
            ['not(a)', ['!', '(', 'a', ')']],
            // Operator words are case-insensitive
            ['a AND b Or NOT c', ['a', '&&', 'b', '||', '!', 'c']],
        ])('tokenizes %p', (expression, expected) => {
            expect(Parser.tokenize(expression)).toEqual(expected);
        });

        it.each<[string, string[]]>([
            ['a and !b', ['a', '&&', '!', 'b']],
            ['not a && b', ['!', 'a', '&&', 'b']],
            ['a || b xor c', ['a', '||', 'b', '^', 'c']],
            ['(a => b) iff (!b implies !a)', ['(', 'a', '=>', 'b', ')', '<=>', '(', '!', 'b', '=>', '!', 'a', ')']],
            ['!not a', ['!', '!', 'a']],
        ])('tokenizes mixed words and symbols in %p', (expression, expected) => {
            expect(Parser.tokenize(expression)).toEqual(expected);
        });

        it('only matches whole words, so names containing operator words are variables', () => {
            expect(Parser.tokenize('band and ornot')).toEqual(['band', '&&', 'ornot']);
            expect(Parser.tokenize('aandb')).toEqual(['aandb']);
        });

        it('reserves operator words, so they cannot be variables', () => {
            expect(() => parse('and && or')).toThrow(SyntaxError);
            expect(() => parse('not')).toThrow(SyntaxError);
        });

        it.each<[string, string]>([
            ['not a and b or c', '((!a&&b)||c)'],
            ['a or b xor c and d', '(a||(b^(c&&d)))'],
            ['a implies b implies c', '(a=>(b=>c))'],
            ['a implies b iff not a or b', '((a=>b)<=>(!a||b))'],
            // Mixed forms follow the same precedence
            ['!a and b || c', '((!a&&b)||c)'],
            ['a || b and c', '(a||(b&&c))'],
            ['a => b iff c', '((a=>b)<=>c)'],
        ])('parses %p with the same precedence as symbols: %p', (expression, expected) => {
            expect(String(parse(expression).tree)).toBe(expected);
        });

        it.each(['a and', 'and a', 'a and or b', 'a and && b', 'a not b', 'a iff <=> b', 'not !'])(
            'throws SyntaxError on invalid expression %p',
            (expression) => {
                expect(() => parse(expression)).toThrow(SyntaxError);
            },
        );

        it('gives the same truth table for words, symbols and a mix', () => {
            const symbols = truthColumn('(rain => wet) && !wet ^ sun <=> rain');
            expect(truthColumn('(rain implies wet) and not wet xor sun iff rain')).toEqual(symbols);
            expect(truthColumn('(rain implies wet) && not wet ^ sun iff rain')).toEqual(symbols);
        });
    });
    describe('nand', () => {
        it.each<[string, string[]]>([
            ['a !&& b', ['a', '!&&', 'b']],
            ['a nand b', ['a', '!&&', 'b']],
            ['a NAND b', ['a', '!&&', 'b']],
            // ! on its own is still not
            ['!a && b', ['!', 'a', '&&', 'b']],
            ['a !&& !b', ['a', '!&&', '!', 'b']],
        ])('tokenizes %p', (expression, expected) => {
            expect(Parser.tokenize(expression)).toEqual(expected);
        });

        it.each<[string, string]>([
            ['a nand b', '(a!&&b)'],
            // Same level as &&, grouped left to right (nand isn't associative, so this matters)
            ['a nand b nand c', '((a!&&b)!&&c)'],
            ['a && b nand c', '((a&&b)!&&c)'],
            ['a nand b && c', '((a!&&b)&&c)'],
            ['!a nand b', '(!a!&&b)'],
            ['a nand b ^ c', '((a!&&b)^c)'],
            ['a || b !&& c', '(a||(b!&&c))'],
            ['a nand (b nand c)', '(a!&&(b!&&c))'],
        ])('parses %p as %p', (expression, expected) => {
            expect(String(parse(expression).tree)).toBe(expected);
        });

        it.each<[string, boolean[]]>([
            ['a nand b', [true, true, true, false]],
            ['a !&& b', [true, true, true, false]],
            ['a nand a', [true, false]],
            ['(a nand b) nand (a nand b)', [false, false, false, true]],
            ['a nand b nand c', [true, false, true, false, true, false, true, true]],
            ['a nand (b nand c)', [true, true, true, true, false, false, false, true]],
            ['(a nand b) <=> !(a && b)', [true, true, true, true]],
        ])('gives the correct truth column for %p', (expression, expected) => {
            expect(truthColumn(expression).column).toEqual(expected);
        });

        it.each(['a nand', 'nand a', 'a !&&', 'a nand nand b', 'a !& b', 'nand'])(
            'throws SyntaxError on invalid expression %p',
            (expression) => {
                expect(() => parse(expression)).toThrow(SyntaxError);
            },
        );
    });

    describe('constants', () => {
        it.each<[string, string[]]>([
            ['true', ['true']],
            ['false', ['false']],
            // Constants are case-insensitive and normalized to lowercase
            ['TRUE || False', ['true', '||', 'false']],
            ['a && true', ['a', '&&', 'true']],
        ])('tokenizes %p', (expression, expected) => {
            expect(Parser.tokenize(expression)).toEqual(expected);
        });

        it('only matches whole words', () => {
            expect(parse('trueish && falsey').parser.variables).toEqual(['trueish', 'falsey']);
        });

        it('does not count constants as variables', () => {
            expect(parse('a && true || b && false').parser.variables).toEqual(['a', 'b']);
        });

        it.each<[string, string]>([
            ['true', 'true'],
            ['!false', '!false'],
            ['a && true', '(a&&true)'],
            ['true || false && a', '(true||(false&&a))'],
        ])('parses %p as %p', (expression, expected) => {
            expect(String(parse(expression).tree)).toBe(expected);
        });

        it.each<[string, boolean[]]>([
            ['a && true', [false, true]],
            ['a && false', [false, false]],
            ['a || true', [true, true]],
            ['a || false', [false, true]],
            ['a => false', [true, false]],
            ['true => a', [false, true]],
            ['a ^ true', [true, false]],
        ])('gives the correct truth column for %p', (expression, expected) => {
            expect(truthColumn(expression).column).toEqual(expected);
        });

        it.each<[string, boolean]>([
            ['true', true],
            ['false', false],
            ['!true', false],
            ['true && false', false],
            ['true nand true', false],
            ['false => false', true],
            ['(true || false) iff !false', true],
        ])('evaluates constant-only expression %p to %p with a single row', (expression, expected) => {
            const { vars, column } = truthColumn(expression);
            expect(vars).toEqual([]);
            expect(column).toEqual([expected]);
        });

        it.each(['true false', 'a true', 'true (a)', 'true !', '!'])(
            'throws SyntaxError on invalid expression %p',
            (expression) => {
                expect(() => parse(expression)).toThrow(SyntaxError);
            },
        );
    });

    describe('reserved word lookup', () => {
        it('does not treat built-in object property names as reserved words', () => {
            const { vars, column } = truthColumn('constructor && toString || hasOwnProperty');
            expect(vars).toEqual(['constructor', 'toString', 'hasOwnProperty']);
            expect(column).toEqual([false, true, false, true, false, true, true, true]);
        });
    });
});
