import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createCodeBlock, type CodeBlockInstance } from './engine';

/**
 * <mk-code-block class="mk-code-block" title="Instalar" language="bash" line-numbers>
 *   <pre><code>npm install @yewdiel21/motion-kit gsap</code></pre>
 * </mk-code-block>
 * Header, copy button and status are made when absent. Emits `mk:copy` ({ok, code}).
 */
export class MkCodeBlockElement extends MkElement<CodeBlockInstance> {
  static options: Record<string, OptionType> = {
    code: 'string',
    language: 'string',
    title: 'string',
    lineNumbers: 'boolean',
    copyLabel: 'string',
    copiedLabel: 'string',
    errorLabel: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createCodeBlock(this, options);
  }

  setCode(code: string) {
    this.instance?.setCode(code);
  }

  copy() {
    return this.instance?.copy() ?? Promise.resolve(false);
  }
}

export const defineCodeBlock = () => defineElement('mk-code-block', MkCodeBlockElement);
