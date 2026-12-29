// Checks liblucy 0.15: set:html={key} and ref:name in a view. An attribute
// name that starts with on:, set: or ref: is Lucy's, and its prefix is a
// keyword; any other prefix (xlink:href) is still the markup's namespace.
const assert = require('assert');
const Prism = require('prismjs');
const { lucy } = require('../lib/main.js');

lucy(Prism);

const source = `machine cell {
  initial state shown {
    reset => action(focusEditor) => shown
  }

  view {
    <pre class="code" set:html={code}></pre>
    <div class="output" set:html={output.html}></div>
    <textarea ref:editor value={text}></textarea>
    <svg ref:diagram><use xlink:href="#icon"></use></svg>
    <button ref:go on:click={reset} xml:lang="en">reset</button>
  }
}
`;

const tokens = Prism.tokenize(source, Prism.languages.lucy);

function text(content) {
  if(typeof content === 'string') {
    return content;
  }
  if(Array.isArray(content)) {
    return content.map(text).join('');
  }
  return text(content.content);
}
// Every token of a type, as text, anywhere in the stream.
function find(stream, type, found = []) {
  for(const token of stream) {
    if(typeof token === 'string') {
      continue;
    }
    if(token.type === type) {
      found.push(text(token.content));
    }
    if(Array.isArray(token.content)) {
      find(token.content, type, found);
    }
  }
  return found;
}

const views = tokens.filter(t => typeof t !== 'string' && t.type === 'view');
assert.strictEqual(views.length, 1);

// Every attribute name, whole, with or without a value: ref:editor has none.
assert.deepStrictEqual(find(views, 'attr-name'), [
  'class', 'set:html', 'class', 'set:html', 'ref:editor', 'value',
  'ref:diagram', 'xlink:href', 'ref:go', 'on:click', 'xml:lang'
]);
// Lucy's prefixes are keywords; the others are namespaces.
assert.deepStrictEqual(find(views, 'lucy-prefix'), ['set:', 'set:', 'ref:', 'ref:', 'ref:', 'on:']);
assert.deepStrictEqual(find(views, 'namespace'), ['xlink:', 'xml:']);
// set:html's value is a Lucy value, a key or a path.
assert.deepStrictEqual(find(views, 'lucy-value'), ['={code}', '={output.html}', '={text}', '={reset}']);
assert.deepStrictEqual(find(views, 'variable'), ['code', 'output', 'html', 'text', 'reset']);
// The tags are still whole, ending where they should.
assert.deepStrictEqual(find(views, 'tag').filter(t => /^<\/\w+>$/.test(t)),
  ['</pre>', '</div>', '</textarea>', '</use>', '</svg>', '</button>']);

console.log('ok: set:html and ref:');
