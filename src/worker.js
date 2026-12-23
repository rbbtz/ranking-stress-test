/* Works out which estimate matters most away from the page. It repeats the 4,000 races once for every number in the list. */
importScripts('rank.js');
self.addEventListener('message', ({ data: { id, ask } }) => {
  postMessage({ id, found: Rank.worthChecking(...ask) });
});
