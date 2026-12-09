// Read the existing preference before styles paint, including on support pages.
try {
  if (localStorage.getItem('tracker-theme') === 'dark') {
    document.documentElement.dataset.theme = 'dark';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#151516');
  }
} catch {
  // The default theme also works in browsers that restrict storage.
}
