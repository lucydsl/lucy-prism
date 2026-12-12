// Checks how a view's block is highlighted: the view keyword like state,
// the block as HTML, and Lucy's values ({key}, {part(name)}) in it.
const assert = require('assert');
const Prism = require('prismjs');
const { lucy } = require('../lib/main.js');

lucy(Prism);

const source = `machine greeter {
  initial state idle {
    view => idle
    input => assign(name, inputValue)
  }

  state saving {
    view(status) {
      <p class="status">Saving {name}</p>
    }
  }

  view {
    <span class="greeting">Name: {name}</span>
    <input type="text" value={name} on:input={input}>
    {part(status)}
  }
}
`;

const tokens = Prism.tokenize(source, Prism.languages.lucy);

// Every token of a type, as text, anywhere in the stream.
function find(stream, type, found = []) {
  for(const token of stream) {
    if(typeof token === 'string') {
      continue;
    }
    if(token.type === type) {
      found.push(Prism.util.type(token.content) === 'String' ? token.content : text(token.content));
    }
    if(Array.isArray(token.content)) {
      find(token.content, type, found);
    }
  }
  return found;
}
function text(content) {
  if(typeof content === 'string') {
    return content;
  }
  if(Array.isArray(content)) {
    return content.map(text).join('');
  }
  return text(content.content);
}

// view is a keyword before ( and {, but an event called view isn't.
assert.deepStrictEqual(find(tokens, 'keyword').filter(k => k === 'view'), ['view', 'view']);

// Both blocks are markup.
const views = tokens.filter(t => typeof t !== 'string' && t.type === 'view');
assert.strictEqual(views.length, 2);
assert.deepStrictEqual(find(views, 'tag').filter(t => /^<?\w/.test(t)).length > 0, true);
assert.deepStrictEqual(find(views, 'attr-value'), ['="status"', '="greeting"', '="text"']);

// The values: in text, as attributes, and where a part goes.
assert.deepStrictEqual(find(views, 'lucy-value'), ['{name}', '{name}', '={name}', '={input}', '{part(status)}']);
assert.deepStrictEqual(find(views, 'function'), ['part']);

// Nothing in a view is Lucy's own string or keyword.
assert.deepStrictEqual(find(views, 'string'), []);
assert.deepStrictEqual(find(views, 'keyword'), []);

console.log('ok - view');
