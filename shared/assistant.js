// Adds Puff, the AI tutor, to the corner of every page. It runs in its own frame and only learns which lesson is open.
{
  const root = new URL('../', document.currentScript.src).href;
  // Copies of this course do not get the assistant. To test one on your computer: localStorage.assistant = 'http://localhost:3100'
  let app = 'https://voice-agent-orchestrator.vercel.app';
  if (location.host !== 'satyasandeep007.github.io') try { app = localStorage.getItem('assistant'); } catch { app = null; /* storage may be blocked */ }

  const start = () => {
    const frame = document.createElement('iframe');
    const resize = open => {
      frame.style.width = open ? 'min(440px, 100vw)' : '100px';
      frame.style.height = open ? 'min(740px, 100dvh)' : '100px';
    };
    // The address inside the course, such as code/lru-cache/#think
    const tell = () => frame.contentWindow.postMessage({
      type: 'page',
      page: location.href.slice(root.length).replace('index.html', ''),
      title: window.LESSON?.title || '',
    }, app);

    frame.id = 'assistant';
    frame.title = 'Puff, the course tutor';
    frame.allow = 'microphone; autoplay';
    frame.src = app + '/embed/system-design';
    // Hidden until it answers, so nobody sees a broken box when it cannot be reached
    frame.style.cssText = 'position:fixed;right:0;bottom:0;border:0;background:none;color-scheme:light;z-index:15;visibility:hidden';
    resize(false);

    addEventListener('message', ({ origin, source, data }) => {
      if (origin !== app || source !== frame.contentWindow) return;
      if (data.type === 'ready') { frame.style.visibility = ''; tell(); }
      if (data.type === 'resize') resize(data.open);
      if (data.type === 'go' && document.getElementById('tab-' + data.tab)) location.hash = data.tab;
    });
    addEventListener('hashchange', tell);

    // Room to scroll past the button, and out of the way of the whiteboard's own buttons on a phone
    const css = document.createElement('style');
    css.textContent = 'body { padding-bottom: 88px } @media (max-width: 720px) { body:has(.wb.drawing) #assistant { display: none } }';
    document.head.append(css);
    document.body.append(frame);
  };
  if (app) document.readyState === 'complete' ? start() : addEventListener('load', start);
}
