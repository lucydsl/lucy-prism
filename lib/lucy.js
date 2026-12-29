function addLucy(Prism) {
  Prism.languages.lucy = Prism.languages.extend('clike', {
    'class-name': [
      Prism.languages.clike['class-name'],
      // The type in `event name(Type)` and `input name(Type)`.
      {
        pattern: /(\b(?:event|input)\s+[a-zA-Z_]\w*\s*\(\s*)[a-zA-Z_]\w*(?=\s*\))/,
        lookbehind: true
      }
    ],

    'keyword': [
      {
        pattern: /\b(?:state|context|var|final|initial|machine)\b/,
        lookbehind: true
      },
      {
        pattern: /\b(?:use)\b/,
        lookbehind: true
      },
      // `view {` in a machine and `view(name) {` in a state, but not an
      // event called view (`view => idle`). The block is its own token by
      // then, so the view keyword can end the text before it.
      {
        pattern: /\bview(?=\s*(?:[({]|$))/
      },
      // `event name`, but not an event called event (`event => idle`).
      {
        pattern: /\bevent(?=\s+[a-zA-Z_])/
      },
      // `input name`, likewise.
      {
        pattern: /\binput(?=\s+[a-zA-Z_])/
      },
      // Values, in a spawn's block and as the data of a send: event.data,
      // and self and parent after the = or the comma (and parent in
      // send(parent, ...)). An event or a state called self or parent is
      // neither. item is the element in the block of a spawn in an each,
      // alone or as a path, item.text.
      {
        pattern: /\bevent(?=\.data\b)/
      },
      {
        pattern: /([=(]\s*)(?:self|parent|item)\b/,
        lookbehind: true
      },
      {
        pattern: /\bitem(?=\.[a-zA-Z_])/
      },
      // The last argument of a send, not a name in a use list.
      {
        pattern: /(,\s*)(?:self|parent)(?=\s*\))/,
        lookbehind: true
      },
      // null, a literal, wherever a value goes.
      {
        pattern: /\bnull\b/
      },
      {
        pattern: /\b(?:action|guard)\s+(?!\()\b/,
        lookbehind: true
      }
    ]
  });

  Prism.languages.insertBefore('lucy', 'keyword', {
    'function': [
      {
        pattern: /\b(?:action|assign|append|remove|clear|trim|stop|is|each|invoke|delay|guard|send|spawn|on)(?=\()\b/
      }
    ],
    // 200, 2s, 1m, and literals: -1, 2.5.
    'number': [
      {
        pattern: /-?\b[0-9]+(?:\.[0-9]+)?(?:ms|s|m)?\b/
      }
    ],
    'symbol': [
      {
        pattern: /(@(entry|exit))/
      },
      {
        pattern: /(^|[^:]):[a-zA-Z_]\w*(?:[?!]|\b)/,
			  lookbehind: true
      }
    ],
    'variable': /[@$]+[a-zA-Z_]\w*(?:[?!]|\b)/,
  });

  // A view's block is markup, highlighted as HTML, with Lucy's values in
  // it: {key}, {user.name}, {!running}, {is(js)}, {'text'} and {part(name)}, in the
  // text, as attribute values and in a quoted attribute's text (class="a
  // {b}"), and attributes of Lucy's own, on:, set: and ref:. It comes
  // before strings, so the markup's quoted attributes are its own. A
  // value's literal can have braces in it, {'{'}.
  if(Prism.languages.markup) {
    var valueSource = /\{(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[^{}'"])*\}/.source;
    var value = {
      pattern: RegExp(valueSource),
      inside: {
        'string': /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/,
        'number': /-?\b[0-9]+(?:\.[0-9]+)?\b/,
        'boolean': /\b(?:true|false)\b/,
        'keyword': /\bnull\b/,
        'function': /\b(?:part|is)(?=\s*\()/,
        'operator': /!/,
        'punctuation': /[{}().]/,
        'variable': /[a-zA-Z_]\w*/
      }
    };
    var markup = Prism.languages.extend('markup', {});
    // A tag's attribute can be a Lucy value with quotes or spaces in it,
    // title={'Say "hi"'}, which markup's unquoted value doesn't allow.
    markup.tag.pattern = RegExp(markup.tag.pattern.source.replace(
      '(?:"[^"]*"|', '(?:' + valueSource + '|"[^"]*"|'), markup.tag.pattern.flags);
    // An attribute bound to a key, or naming an event: value={name},
    // on:input={rename}. After the quoted values, so an = and a value in
    // one's text, href="/?tab={tab}", stay in it; an unquoted value is the
    // markup's only when it doesn't start with a brace.
    markup.tag.inside['attr-value'].pattern = /=\s*(?:"[^"]*"|'[^']*'|[^\s'">={][^\s'">=]*)/;
    // An attribute name that starts with on:, set: or ref: is Lucy's
    // (on:click, set:html, ref:editor), and its prefix is a keyword. Other
    // prefixes, xlink:href, are the markup's namespaces.
    Prism.languages.insertBefore('inside', 'namespace', {
      'lucy-prefix': {
        pattern: /^(?:on|set|ref):(?=[^\s>\/=])/,
        alias: 'keyword'
      }
    }, markup.tag.inside['attr-name']);
    Prism.languages.insertBefore('inside', 'punctuation', {
      'lucy-value': {
        pattern: RegExp('=\\s*' + valueSource),
        inside: {
          'attr-equals': {
            pattern: /^=/,
            alias: 'punctuation'
          },
          'string': value.inside.string,
          'number': value.inside.number,
          'boolean': value.inside['boolean'],
          'keyword': value.inside.keyword,
          'function': value.inside['function'],
          'operator': value.inside.operator,
          'punctuation': value.inside.punctuation,
          'variable': value.inside.variable
        }
      }
    }, markup.tag);
    // Values in a quoted attribute's text: class="cell cell--{status}".
    Prism.languages.insertBefore('inside', 'punctuation', {
      'lucy-value': value
    }, markup.tag.inside['attr-value']);
    // A key's text, or where a part goes.
    var holder = { markup: markup };
    Prism.languages.insertBefore('markup', 'entity', {
      'lucy-value': value
    }, holder);
    markup = holder.markup;

    Prism.languages.insertBefore('lucy', 'string', {
      'view': {
        pattern: RegExp(/(\bview(?:\s*\(\s*[a-zA-Z_]\w*\s*\))?\s*)\{/.source + '(?:[^{}]|' + valueSource + ')*\\}'),
        lookbehind: true,
        greedy: true,
        inside: {
          'markup': {
            pattern: /(^\{)[\s\S]+(?=\}$)/,
            lookbehind: true,
            alias: 'language-markup',
            inside: markup
          },
          'punctuation': /[{}]/
        }
      }
    });
  }

  Prism.languages.lucy['class-name'][0].pattern = /(\b(?:state)\s+)[\w.\\]+/;
}

module.exports = addLucy;