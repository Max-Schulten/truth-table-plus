import { App, Modal, Notice, Setting } from 'obsidian';
import Parser from 'parser';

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
        // Both forms are always accepted, so show each symbol alongside its word
        for (const [word, symbol] of Object.entries(Parser.NATURAL_OPERATORS)) {
          const item = list.createEl('li');
          item.createEl('code', { text: symbol });
          item.appendText(' or ');
          item.createEl('code', { text: word });
        }
        const constants = frag.createEl('p');
        constants.appendText('Constants: ');
        Object.keys(Parser.CONSTANTS).forEach((word, i) => {
          if (i > 0) constants.appendText(', ');
          constants.createEl('code', { text: word });
        });
        frag.appendText('Symbols and words can be mixed. Use parentheses to group. Variable names can be whole words, except the operator words and constants above.');
      }))
      .addText((text) =>
        text
          .setPlaceholder('e.g. (rain => wet) and !wet')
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
