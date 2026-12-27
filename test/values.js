// Checks liblucy 0.12's values and list operations: literals wherever a
// value goes, paths, !, input defaults, clear, trim, each and item, in
// transitions and in a view.
const assert = require('assert');
const Prism = require('prismjs');
const { lucy } = require('../lib/main.js');

lucy(Prism);

const source = `use './host.js' { linesOf }

machine line {
  input text
  input kind(string) = 'plain'
  input count = 0
  input shown = true

  initial state shown {}
}

machine screen {
  action wipe = clear(lines)

  initial state ready {
    print => guard(!locked) => append(lines, each(event.data, spawn(line) {
      text = item.text
      kind = item
    })) => trim(lines, 100)
    load => clear(lines) => assign(ratio, 0.5) => assign(offset, -2) => assign(user, null)
    tell => send(parent, told, 'it\\'s "quoted"')
  }

  view {
    <h1 title={'Say "hi"'} data-size={3} hidden={false}>{label}{' '}{null}</h1>
    <p hidden={!running}>{user.name}</p>
  }
}
`;

const tokens = Prism.tokenize(source, Prism.languages.lucy);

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
function text(content) {
  if(typeof content === 'string') {
    return content;
  }
  if(Array.isArray(content)) {
    return content.map(text).join('');
  }
  return text(content.content);
}

const views = tokens.filter(t => typeof t !== 'string' && t.type === 'view');
const outside = tokens.filter(t => typeof t === 'string' || t.type !== 'view');

// The list operations are calls, like append and remove.
assert.deepStrictEqual(find(outside, 'function'),
  ['clear', 'guard', 'append', 'each', 'spawn', 'trim', 'clear', 'assign', 'assign', 'assign', 'send']);

// Literals: strings (an input's default, a send's data), numbers, booleans and null.
assert.deepStrictEqual(find(outside, 'string'), ["'./host.js'", "'plain'", `'it\\'s "quoted"'`]);
assert.deepStrictEqual(find(outside, 'number'), ['0', '100', '0.5', '-2']);
assert.deepStrictEqual(find(outside, 'boolean'), ['true']);
assert.ok(find(outside, 'keyword').includes('null'));

// item, alone or as a path, and event in event.data.
assert.deepStrictEqual(find(outside, 'keyword').filter(k => k === 'item' || k === 'event'), ['event', 'item', 'item']);

// ! is an operator.
assert.ok(find(outside, 'operator').includes('!'));

// In the view: literals, a negated key and a path are Lucy values, and the
// tag with a quoted literal is still a tag.
assert.deepStrictEqual(find(views, 'lucy-value'),
  [`={'Say "hi"'}`, '={3}', '={false}', '{label}', "{' '}", '{null}', '={!running}', '{user.name}']);
assert.deepStrictEqual(find(views, 'string'), [`'Say "hi"'`, "' '"]);
assert.deepStrictEqual(find(views, 'number'), ['3']);
assert.deepStrictEqual(find(views, 'boolean'), ['false']);
assert.deepStrictEqual(find(views, 'operator'), ['!']);
assert.ok(find(views, 'tag').includes(`<h1 title={'Say "hi"'} data-size={3} hidden={false}>`));

console.log('ok - values');
