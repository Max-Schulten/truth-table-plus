# Truth Table+ for Obsidian.md
---
Allows users to create autofilled truth tables for quick note taking in logic-related fields.

# Instructions 
---
You can access Truth Table+ from the command pallete under 'Truth Table+: Generate truth table'. This will open a modal which will prompt you for a logical expression. Use `&&` (and), `||` (or), `!` (not), `^` (xor), `=>` (implies) and `<=>` (iff). Precedence from tightest to loosest is `!`, `&&`, `^`, `||`, `=>`, `<=>`; implication groups to the right, so `a => b => c` means `a => (b => c)`. Use parentheses to override. When inputted, Truth Table+ will generate a truth table with the appropriate values in your current editor tab. 

![Example Gif](example.gif)

# More Info
--- 
For any bugs please open a GitHub issue. Alternatively, for questions, shoot me an email at [maximilianschulten1\@gmail.com](mailto:maximilianschulten1@gmail.com).
