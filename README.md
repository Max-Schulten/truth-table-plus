# Truth Table+ for Obsidian.md
---
Allows users to create autofilled truth tables for quick note taking in logic-related fields.

# Instructions 
---
You can access Truth Table+ from the command pallete under 'Truth Table+: Generate truth table'. This will open a modal which will prompt you for a logical expression. Each operator can be written as a symbol or a word: `!` / `not`, `&&` / `and`, `!&&` / `nand`, `^` / `xor`, `||` / `or`, `=>` / `implies`, `<=>` / `iff`. You can mix them, e.g. `(rain implies wet) && not wet`. Precedence from tightest to loosest is `!`, `&&` and `!&&` (same level, grouped left to right), `^`, `||`, `=>`, `<=>`; implication groups to the right, so `a => b => c` means `a => (b => c)`. Use parentheses to override. You can also use the constants `true` and `false`, e.g. `a || false`. The operator words and constants are reserved, so they can't be used as variable names. When inputted, Truth Table+ will generate a truth table with the appropriate values in your current editor tab. 

![Example Gif](example.gif)

# More Info
--- 
For any bugs please open a GitHub issue. Alternatively, for questions, shoot me an email at [maximilianschulten1\@gmail.com](mailto:maximilianschulten1@gmail.com).
