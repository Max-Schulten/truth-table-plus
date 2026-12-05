export default class Utils {

    // You get it.
    public static isLetter(s: string): boolean {
        return s.toLowerCase() != s.toUpperCase()
    }   

    // True if s is non-empty and every character passes isLetter (so it matches what the tokenizer accepts)
    public static isAlphabetical(s: string): boolean {
        return s.length > 0 && Array.from(s).every((c) => Utils.isLetter(c));
    }
    
	public static evaluateTruth(vals: boolean[], expression: string, vars: string[]): boolean {
		let parsed = expression;
		for (let i = 0; i < vars.length; i++) {
			parsed = parsed.replace(new RegExp(`\\b${vars[i]}\\b`, 'g'), String(vals[i]));
		}
		return eval(parsed);
	}

    public static extractVars(e: string): string[] {
		const vars:string[] = []
        // Added to remove the need for users to add their own var list
		for (let i = 0; i < e.length; i++){
			const char = e.charAt(i)
			if(Utils.isLetter(char)){
				vars.push(char);
			}
		}
		return vars;
	}

    public static allCombinations(num: number): boolean[][] {
		const combinations = [];
        // Uses bitwise operations to increment 2^(num) bit number for the t/f values
		for (let i = 0; i < (1 << num); i++) {
			const combination = [];
			for (let j = num - 1; j >= 0; j--) {
				combination.push((i & (1 << j)) !== 0);
			}
			combinations.push(combination);
		}
		return combinations;
	}
}
