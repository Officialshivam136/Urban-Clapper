/** Steps to put the app on the home screen by hand, for browsers that do not offer it themselves. */
export function installGuide(userAgent: string, touchPoints: number): { title: string; steps: string[] } {
  const apple = /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)
  // A link opened inside WhatsApp, Instagram and the like cannot install anything.
  if (/; wv\)|FBAN|FBAV|FB_IAB|Instagram|Line\//.test(userAgent)) {
    return {
      title: 'Open in your browser first',
      steps: ['Tap the menu (⋮ or ⋯) at the top of this screen.', `Choose "Open in ${apple ? 'Safari' : 'Chrome'}".`, 'Then tap Install there.'],
    }
  }
  const title = 'Add to your home screen'
  if (apple) {
    return { title, steps: ['Tap the Share button (a square with an arrow).', 'Scroll down and tap "Add to Home Screen".', 'Tap "Add".'] }
  }
  if (/Android/.test(userAgent)) {
    return { title, steps: ['Tap the browser menu (⋮) at the top right.', 'Tap "Install app" or "Add to Home screen".', 'Tap "Install".'] }
  }
  return { title, steps: ['Click the install icon at the right end of the address bar.', 'Or open the browser menu and choose "Install URBAN CLAPPER".'] }
}
