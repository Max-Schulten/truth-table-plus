import { App, Plugin, MarkdownView, Notice, PluginSettingTab, Setting, Editor } from 'obsidian';
import { InputModal } from './InputModal';
import Utils from 'utils';
import Parser from 'parser';

// Schema for the settings
interface PluginSettings {
	latex: boolean,
	binary: boolean
}

// Setting default values for above
const DEFAULT_SETTINGS: PluginSettings = {
	latex: true,
	binary: false
}


export default class TruthTablePlugin extends Plugin {
	settings: PluginSettings;


	async onload() {
		// Loading previously saved settings
		await this.loadSettings();
		console.log('Loading Truth Table+');

		// Adding a command to generate a truth table
		this.addCommand({
			id: 'generate-truth-table',
			name: 'Generate truth table',
			// Creating a new modal to get expression, runs createTruthTable on submit
			editorCallback: (editor: Editor, view: MarkdownView) => new InputModal(this.app, (exp) => this.createTruthTable(view, exp)).open(),
		});

		// Adds the settings tab
		this.addSettingTab(new SettingTab(this.app, this));

	}

	onunload() {
		console.log('Unloading Truth Table+');
	}

	// Pulls user settings from memory
	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	// Puts user settings to memory
	async saveSettings() {
		await this.saveData(this.settings);
	}

	// Will always be called when the modal is submitted
	createTruthTable(activeView: MarkdownView, e: string) {
		// Proceeding only if there is an active view 
		if (activeView) {
			const editor = activeView.editor
			// Generates the actual plain text
			const truthTable = this.generateTruthTable(e);
			editor.replaceSelection(truthTable);
		} else {
			console.error('No active markdown view found')
		}
	}


	// Is only ever called by the above
	generateTruthTable(expression: string): string {

		let tokens: string[];
		let parser: Parser;
		let tree: any;

        try {
            tokens = Parser.tokenize(expression);
			parser = new Parser(tokens);
			tree = parser.parse();
        } catch (error) {
            if (error instanceof SyntaxError) {
				console.error('Syntax error: ' + error);
               	new Notice('Your logic expression was invalid. Please try again.', 5000);
            } else {
				console.error('An error occured: ' + error);
				new Notice('An error occured: ' + error, 5000);
			}
			return '';
        }

		// Unique variable names (may be multi-character), in order of first appearance
		const vars = [...new Set(parser.variables)];

		// Gets the var values with bitwise operations 
		const combinations = Utils.allCombinations(vars.length)

		let table: string;

		// Builds one markdown table row. Works with zero variables (e.g. 'true && false'),
		// where the table is just the expression column.
		const tableRow = (cells: (string | number)[]) => `| ${cells.join(' | ')} |\n`

		// Replaces the JS style logic vars (i.e. &&, ||) with LaTeX symbols for typesetting
		if (this.settings.latex == true) {
			// Built from tokens so multi-character variable names stay intact
			let latexExpression = ``

			for (const token of tokens) {
				if (token == '&&') {
					latexExpression += ' \\wedge '
				} else if (token == '!&&') {
					latexExpression += ' \\uparrow '
				} else if (token == 'true') {
					latexExpression += ' \\top '
				} else if (token == 'false') {
					latexExpression += ' \\bot '
				} else if (token == '||') {
					latexExpression += ' \\lor '
				} else if (token == '^') {
					latexExpression += ' \\oplus '
				} else if (token == '=>') {
					latexExpression += ' \\rightarrow '
				} else if (token == '<=>') {
					latexExpression += ' \\leftrightarrow '
				} else if (token == '!') {
					latexExpression += ' \\neg '
				} else {
					latexExpression += token
				}
			}

			latexExpression = `$` + latexExpression + `$`
			// Creates the header
			table = tableRow([...vars, latexExpression])
		} else {
			// If we aren't using LaTeX need to escape the pipes since they are also used to make a table
			let modifiedExp = ''
			for (const x of expression) {
				if (x == '|') {
					modifiedExp += '\\|'
				} else {
					modifiedExp += x
				}
			}
			table = tableRow([...vars, modifiedExp])
		}

		// Adding divider to establish body
		table += tableRow([...vars, ''].map(() => '-'))

		// Gets each rows truth values
		for (let i = 0; i < combinations.length; i++) {
			const vals = []
			for (let j = 0; j < vars.length; j++) {
				vals.push(combinations[i][j])
			}
			try {
				// Evaluates the truth by row
				const truth = Parser.evaluateTruth(tree, vals, vars);

				// Converts booleans to binary
				if (this.settings.binary) {
					const numVals = []
					for (const x of vals) {
						numVals.push(Number(x))
					}
					table += tableRow([...numVals, Number(truth)])
				}
				// Makes truth values pretty in capital case
				else {
					const stringVals = []
					for (const x of vals) {
						stringVals.push(String(x).charAt(0).toUpperCase() + String(x).slice(1))
					}
					table += tableRow([...stringVals, String(truth).charAt(0).toUpperCase() + String(truth).slice(1)])
				}
			} catch (error) {
				new Notice('Something went wrong. \n Error: ' + error)
				return ''
			}
		}
		return table;
	}
}

class SettingTab extends PluginSettingTab {
	plugin: TruthTablePlugin;

	constructor(app: App, plugin: TruthTablePlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('Use math blocks and symbols for entries and header.')
			.setDesc('When off will use default JS logic symbols (i.e. &&, ||, !).')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.latex === true)
				.onChange(async (value) => {
					this.plugin.settings.latex = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Output true/false values as binary.')
			.setDesc('When on 1 = true, 0 = false.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.binary === true)
				.onChange(async (value) => {
					this.plugin.settings.binary = value;
					await this.plugin.saveSettings();
				}));
	}
}