// Simple Chat Plugin — Dashboard Chat Tab
// IIFE bundle: no build step required, uses window.__HERMES_PLUGIN_SDK__

(function () {
  var SDK = window.__HERMES_PLUGIN_SDK__;
  var React = SDK.React;
  var { useState, useRef, useEffect } = SDK.hooks;

  // Simple markdown → HTML (inline only, no external deps)
  function renderMarkdown(text) {
    if (!text) return '';

    // Escape HTML first (basic)
    var escaped = text.replace(/&/g, '&amp;')
                       .replace(/</g, '&lt;')
                       .replace(/>/g, '&gt;');

    // Code blocks (```lang\n...\n```)
    escaped = escaped.replace(/```(\w*)\n([\s\S]*?)```/g, function (_, lang, code) {
      return '<pre><code>' + code.trim() + '</code></pre>';
    });

    // Inline code (`code`)
    escaped = escaped.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Bold (**text**)
    escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Italic (*text*)
    escaped = escaped.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // Links [text](url)
    escaped = escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    // Newlines → <br> (except before/after block elements)
    escaped = escaped.replace(/\n/g, '<br>');

    return escaped;
  }

  function ChatPage() {
    var [messages, setMessages] = useState([
      {
        role: 'assistant',
        content: "Hi! I'm Hermes. Type a message or use slash commands like <code>/new</code>, <code>/model</code>, <code>/status</code>, <code>/retry</code>, and more. Everything works right here!"
      }
    ]);
    var [input, setInput] = useState('');
    var [loading, setLoading] = useState(false);
    var [error, setError] = useState(null);
    var textareaRef = useRef(null);
    var messagesEndRef = useRef(null);

    // Auto-resize textarea
    useEffect(function () {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
      }
    }, [input]);

    // Auto-scroll to bottom
    useEffect(function () {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);

    async function sendMessage(e) {
      if (e) e.preventDefault();
      if (!input.trim() || loading) return;

      var userMsg = input.trim();
      setInput('');
      setError(null);
      setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
      setLoading(true);

      try {
        var result = await fetch('/api/plugins/simple-chat/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ message: userMsg })
        });

        if (!result.ok) {
          var errText = await result.text();
          throw new Error(errText || 'Request failed');
        }

        var data = await result.json();
        setMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
      } catch (err) {
        var errMsg = 'Error: ' + (err.message || 'Failed to get response');
        // Try to extract 422 detail
        if (err.message.includes('422') || err.message.includes('detail')) {
          errMsg = 'Error: Invalid request format';
        }
        setError(errMsg);
        setMessages(prev => [...prev, { role: 'assistant', content: errMsg }]);
      } finally {
        setLoading(false);
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    }

    // Hint shortcuts
    var hints = [
      '<code>/new</code> new chat',
      '<code>/model</code> switch model',
      '<code>/retry</code> retry last',
      '<code>/status</code> session info'
    ];

    return React.createElement('div', { className: 'simple-chat-container' },
      React.createElement('div', { className: 'simple-chat-hints' },
        'Slash commands: ',
        hints.map(function (h, i) {
          return [h, i < hints.length - 1 ? ' • ' : ''];
        }).reduce(function (a, b) { return a + b; })
      ),
      React.createElement('div', { className: 'simple-chat-messages' },
        messages.map(function (msg, i) {
          return React.createElement('div', {
            key: i,
            className: 'simple-chat-message ' + msg.role
          },
            React.createElement('div', {
              className: 'simple-chat-bubble',
              dangerouslySetInnerHTML: {
                __html: renderMarkdown(msg.content)
              }
            })
          );
        }),
        loading && React.createElement('div', { className: 'simple-chat-message assistant' },
          React.createElement('div', { className: 'simple-chat-bubble' },
            React.createElement('div', { className: 'simple-chat-typing' },
              React.createElement('span', { className: 'simple-chat-dot' }),
              React.createElement('span', { className: 'simple-chat-dot' }),
              React.createElement('span', { className: 'simple-chat-dot' })
            )
          )
        ),
        React.createElement('div', { ref: messagesEndRef })
      ),
      React.createElement('form', {
        className: 'simple-chat-composer',
        onSubmit: sendMessage
      },
        React.createElement('textarea', {
          ref: textareaRef,
          className: 'simple-chat-input',
          placeholder: 'Type a message… (use /new, /model, /help, etc.)',
          value: input,
          onChange: function (e) { setInput(e.target.value); },
          onKeyDown: handleKeyDown,
          rows: 1,
          autoFocus: true
        }),
        React.createElement('button', {
          type: 'submit',
          className: 'simple-chat-send',
          disabled: loading || !input.trim()
        }, loading ? '…' : 'Send')
      )
    );
  }

  // Register the plugin with Hermes dashboard
  window.__HERMES_PLUGINS__.register('simple-chat', ChatPage);
})();
