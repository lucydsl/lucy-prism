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
      // neither.
      {
        pattern: /\bevent(?=\.data\b)/
      },
      {
        pattern: /([=(]\s*)(?:self|parent)\b/,
        lookbehind: true
      },
      // The last argument of a send, not a name in a use list.
      {
        pattern: /(,\s*)(?:self|parent)(?=\s*\))/,
        lookbehind: true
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
        pattern: /\b(?:action|assign|append|remove|invoke|delay|guard|send|spawn|on)(?=\()\b/
      }
    ],
    'number': [
      {
        pattern: /\b([0-9]+(ms|s|m)*)\b/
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
  // it: {key} and {part(name)}, in the text and as attribute values. It
  // comes before strings, so the markup's quoted attributes are its own.
  if(Prism.languages.markup) {
    var value = {
      pattern: /\{[^{}]*\}/,
      inside: {
        'function': /\bpart(?=\s*\()/,
        'punctuation': /[{}()]/,
        'variable': /[a-zA-Z_]\w*/
      }
    };
    var markup = Prism.languages.extend('markup', {});
    // An attribute bound to a key, or naming an event: value={name},
    // on:input={rename}.
    Prism.languages.insertBefore('inside', 'attr-value', {
      'lucy-value': {
        pattern: /=\s*\{[^{}]*\}/,
        inside: {
          'attr-equals': {
            pattern: /^=/,
            alias: 'punctuation'
          },
          'function': value.inside['function'],
          'punctuation': value.inside.punctuation,
          'variable': value.inside.variable
        }
      }
    }, markup.tag);
    // A key's text, or where a part goes.
    var holder = { markup: markup };
    Prism.languages.insertBefore('markup', 'entity', {
      'lucy-value': value
    }, holder);
    markup = holder.markup;

    Prism.languages.insertBefore('lucy', 'string', {
      'view': {
        pattern: /(\bview(?:\s*\(\s*[a-zA-Z_]\w*\s*\))?\s*)\{(?:[^{}]|\{[^{}]*\})*\}/,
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