// Checks liblucy 0.14: values in a quoted attribute's text (mixed
// attributes), and stop(key) as an action while a state called stop stays
// a name.
const assert = require('assert');
const Prism = require('prismjs');
const { lucy } = require('../lib/main.js');

lucy(Prism);

const source = `machine card {
  action halt = stop(external)

  initial state shown {
    exit => stop(link) => stop
  }

  state stop {}

  view {
    <div class="card card--{status} {focus}" data-note='say "hi" {user.name}' title="{'{'}x{'}'}">
      <a href="/u/{user.id}?tab={tab}&amp;page=2" on:click={go}>{user.name}</a>
    </div>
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
// Every token of a type, as text, anywhere in the stream, with the types
// of the tokens it is in.
function find(stream, type, found = [], path = []) {
  for(const token of stream) {
    if(typeof token === 'string') {
      continue;
    }
    if(token.type === type) {
      found.push({ text: text(token.content), path });
    }
    if(Array.isArray(token.content)) {
      find(token.content, type, found, [...path, token.type]);
    }
  }
  return found;
}

// stop is the built-in where it is called, not the state called stop.
assert.deepStrictEqual(find(tokens, 'function').map(f => f.text).filter(f => f === 'stop'), ['stop', 'stop']);

// The whole view is one block.
const views = tokens.filter(t => typeof t !== 'string' && t.type === 'view');
assert.strictEqual(views.length, 1);

// The values in quoted attributes are Lucy values inside the attribute's
// value, and the rest of the attribute is still the markup's.
const values = find(views, 'lucy-value');
const inAttr = values.filter(v => v.path.includes('attr-value')).map(v => v.text);
assert.deepStrictEqual(inAttr, [
  '{status}', '{focus}', '{user.name}', "{'{'}", "{'}'}", '{user.id}', '{tab}'
]);
// The bound attribute and the text values are as before.
assert.deepStrictEqual(values.filter(v => !v.path.includes('attr-value')).map(v => v.text),
  ['={go}', '{user.name}']);
// Inside, keys and paths are variables and the literals are strings.
const variables = find(views, 'variable').filter(v => v.path.includes('attr-value')).map(v => v.text);
assert.deepStrictEqual(variables, ['status', 'focus', 'user', 'name', 'user', 'id', 'tab']);
const strings = find(views, 'string').filter(v => v.path.includes('attr-value')).map(v => v.text);
assert.deepStrictEqual(strings, ["'{'", "'}'"]);
// Every tag is a tag.
assert.deepStrictEqual(find(views, 'tag').filter(t => t.path.length === 2).length, 4);

console.log('ok: mixed attributes and stop');
