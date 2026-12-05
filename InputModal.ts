import { App, Modal, Notice, Setting } from 'obsidian';

// Shown in the modal as a hint, tightest-binding first
const OPERATORS: [string, string][] = [
  ['!', 'not'],
  ['&&', 'and'],
  ['^', 'xor'],
  ['||', 'or'],
  ['=>', 'implies'],
  ['<=>', 'iff'],
];

export class InputModal extends Modal {
  result = '';
  onSubmit: (result: string) => void;

  constructor(app: App, onSubmit: (result: string) => void) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl('h2', { text: 'Enter a logical expression' });

    new Setting(contentEl)
      .setName('Expression')
      .setDesc(createFragment((frag) => {
        frag.appendText('Available operators, from tightest to loosest binding:');
        const list = frag.createEl('ul');
        for (const [op, name] of OPERATORS) {
          const item = list.createEl('li');
          item.createEl('code', { text: op });
          item.appendText(' ' + name);
        }
        frag.appendText('Use parentheses to group. Variable names can be whole words.');
      }))
      .addText((text) =>
        text
          .setPlaceholder('e.g. (rain => wet) && !wet')
          .onChange((value) => {
            this.result = value;
          })
      );

    new Setting(contentEl)
      .addButton((btn) =>
        btn
          .setButtonText('Submit')
          .setCta()
          .onClick(() => {
            // Normalizing case now so I don't gotta do it later; the tokenizer handles whitespace
            const expression = this.result.toLowerCase().trim();
            // Keep the modal open on empty input so the user can try again
            if (expression.length == 0) {
              new Notice('Please enter an expression.');
              return;
            }
            this.close();
            this.onSubmit(expression);
          })
      );
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}
