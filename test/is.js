// Checks liblucy 0.18: is(state) and is(key, state), in a guard and as a
// view's value, are functions, as stop( is; a state or event called is
// stays a name.
const assert = require('assert');
const Prism = require('prismjs');
const { lucy } = require('../lib/main.js');

lucy(Prism);

const source = `machine page {
  initial state idle {
    run => guard(is(tabs, js)) => guard(!is(live.compiling)) => running
    is => is
  }

  state is {}

  view {
    <button aria-selected={is(idle)}>{is(idle)}</button>
    <pre hidden={!is(files, lucy)}></pre>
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

const outside = tokens.filter(t => typeof t === 'string' || t.type !== 'view');
// In the states: guard twice and is twice, each before a (; the state and
// event called is are not functions.
assert.deepStrictEqual(find(outside, 'function'), ['guard', 'is', 'guard', 'is']);

const views = tokens.filter(t => typeof t !== 'string' && t.type === 'view');
assert.strictEqual(views.length, 1);
// In the view: as an attribute's value, as text, and negated.
assert.deepStrictEqual(find(views, 'function'), ['is', 'is', 'is']);
assert.deepStrictEqual(find(views, 'operator'), ['!']);
assert.deepStrictEqual(find(views, 'variable'), ['idle', 'idle', 'files', 'lucy']);

console.log('ok - is(state)');
