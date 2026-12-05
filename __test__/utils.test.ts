import Utils from '../utils';

describe('Utils', () => {
    describe('isLetter', () => {
        it.each(['a', 'm', 'x', 'Z', 'M', 'X', 'é', 'ñ', 'Ж'])('returns true for letter %p', (s) => {
            expect(Utils.isLetter(s)).toBe(true);
        });

        it.each(['1', '9', '!', '@', '#', '$', '%', '&', '', ' ', '\0', '😊'])('returns false for non-letter %p', (s) => {
            expect(Utils.isLetter(s)).toBe(false);
        });
    });

    describe('isAlphabetical', () => {
        it.each(['a', 'Z', 'abc', 'rain', 'CamelCase', 'é', 'Жук', 'ñandú'])('returns true for word %p', (s) => {
            expect(Utils.isAlphabetical(s)).toBe(true);
        });

        it.each(['', 'a1', 'a_b', 'a b', '&&', '(', '😊', 'a😊'])('returns false for %p', (s) => {
            expect(Utils.isAlphabetical(s)).toBe(false);
        });
    });

    describe('evaluateTruth', () => {
        it.each<[string, string[], boolean[], boolean]>([
            ['a', ['a'], [true], true],
            ['a', ['a'], [false], false],
            ['!a', ['a'], [true], false],
            ['!a', ['a'], [false], true],
            ['a && b', ['a', 'b'], [true, true], true],
            ['a && b', ['a', 'b'], [true, false], false],
            ['a || b', ['a', 'b'], [true, false], true],
            ['a || b', ['a', 'b'], [false, false], false],
            ['a && !b', ['a', 'b'], [true, false], true],
            ['a || !b', ['a', 'b'], [false, true], false],
            ['(a && b) || c', ['a', 'b', 'c'], [true, false, true], true],
            ['(a && b) || c', ['a', 'b', 'c'], [true, false, false], false],
            ['a && (b || c)', ['a', 'b', 'c'], [true, false, true], true],
            ['a && (b || c)', ['a', 'b', 'c'], [true, false, false], false],
            ['!(a && b) || c', ['a', 'b', 'c'], [true, true, false], false],
            ['!(a || b) && c', ['a', 'b', 'c'], [false, false, true], true],
            ['a && (b || (c && d))', ['a', 'b', 'c', 'd'], [true, false, true, true], true],
            ['a && (b || (c && d))', ['a', 'b', 'c', 'd'], [true, false, true, false], false],
            ['a || (b && (!c || d))', ['a', 'b', 'c', 'd'], [false, true, false, true], true],
            ['a || (b && (!c || d))', ['a', 'b', 'c', 'd'], [false, true, true, false], false],
        ])('%s with %p = %p is %p', (expression, vars, vals, expected) => {
            expect(Utils.evaluateTruth(vals, expression, vars)).toBe(expected);
        });
    });

    describe('extractVars', () => {
        it.each<[string, string[]]>([
            ['', []],
            ['a', ['a']],
            ['a && b', ['a', 'b']],
            ['!a && !b || c', ['a', 'b', 'c']],
            ['(a && (b || (c && d))) || e', ['a', 'b', 'c', 'd', 'e']],
            ['&& ||', []],
            // Repeated variables are not de-duplicated
            ['a && a || b', ['a', 'a', 'b']],
            // Case is preserved
            ['A && b || C', ['A', 'b', 'C']],
            // Non-ASCII letters count as variables
            ['é && Ж', ['é', 'Ж']],
            // Non-letters are skipped
            ['a1 && b@ || c_d', ['a', 'b', 'c', 'd']],
            // Splits words into single characters
            ['abc', ['a', 'b', 'c']],
        ])('extracts from %p', (expression, expected) => {
            expect(Utils.extractVars(expression)).toEqual(expected);
        });
    });

    describe('allCombinations', () => {
        it('returns a single empty row for 0 variables', () => {
            expect(Utils.allCombinations(0)).toEqual([[]]);
        });

        it('returns rows in binary counting order', () => {
            expect(Utils.allCombinations(2)).toEqual([
                [false, false],
                [false, true],
                [true, false],
                [true, true],
            ]);
        });

        it.each([1, 3, 4, 5])('returns 2^n unique rows of length n for n = %p', (n) => {
            const rows = Utils.allCombinations(n);
            expect(rows).toHaveLength(2 ** n);
            rows.forEach((row) => expect(row).toHaveLength(n));
            expect(new Set(rows.map((r) => r.join())).size).toBe(2 ** n);
        });
    });
});
