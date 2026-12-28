const NOBODY = 'logout';

export function withoutDevLogin(location: Pick<Location, 'href'>): string | null {
  const url = new URL(location.href);
  if (!url.searchParams.has('as')) {
    return null;
  }
  url.searchParams.delete('as');
  return url.toString();
}

export function logOut(location: Location = window.location): void {
  const offline = withoutDevLogin(location);
  if (offline) {
    location.assign(offline);
    return;
  }
  const forget = new XMLHttpRequest();
  forget.open('GET', `/?logout=${Date.now()}`, true, NOBODY, String(Date.now()));
  forget.addEventListener('loadend', () => location.reload());
  forget.send();
}
