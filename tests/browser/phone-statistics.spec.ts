import { expect, test } from '@playwright/test'

// Render the real component through Vite, without accounts or database writes.
test('muestra el origen y recalcula los clientes en escritorio y móvil', async ({ page }) => {
  page.on('pageerror', (error) => console.error('Preview:', error.message))
  await page.route('**/__phone-origin-test', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<html><body><div id="preview" class="page"></div>
      <script type="module">
        import RefreshRuntime from '/@react-refresh';
        RefreshRuntime.injectIntoGlobalHook(window);
        window.$RefreshReg$ = () => {};
        window.$RefreshSig$ = () => (type) => type;
        window.__vite_plugin_react_preamble_installed__ = true;
        const reactModule = await import('/node_modules/.vite/deps/react.js');
        const React = reactModule.default ?? reactModule;
        const domModule = await import('/node_modules/.vite/deps/react-dom_client.js');
        const { createRoot } = domModule.default ?? domModule;
        const { CustomerOriginStats } = await import('/src/components/CustomerOriginStats.tsx');
        await import('/src/index.css');
        const root = createRoot(document.getElementById('preview'));
        window.renderCustomers = (customers) => root.render(React.createElement(CustomerOriginStats, { customers }));
        window.renderCustomers([
          { phone: '+19292345678', deleted_at: null },
          { phone: '+525512345678', deleted_at: null },
          { phone: '+14162345678', deleted_at: null },
          { phone: '', deleted_at: null }
        ]);
      </script></body></html>`,
    }),
  )
  await page.goto('/__phone-origin-test')
  await expect(page.getByRole('heading', { name: 'Origen de los clientes' })).toBeVisible()
  await expect(page.locator('.origin-ranking').first()).toContainText('México')
  await expect(page.locator('.origin-ranking').first()).toContainText('Canadá')
  await expect(page.getByRole('heading', { name: 'Top países', exact: true })).toBeVisible()
  await expect(page.locator('.origin-ranking')).toHaveCount(1)
  await expect(page.locator('.origin-ranking')).toContainText('Estados Unidos')
  await expect(page.getByRole('button', { name: /Ver más/ })).toHaveCount(0)
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.screenshot({ path: '/tmp/opencode/customer-origin-mobile.png', fullPage: true })
  await page.evaluate(() => {
    const render = (
      window as unknown as {
        renderCustomers: (customers: { phone: string; deleted_at: string | null }[]) => void
      }
    ).renderCustomers
    render([{ phone: '+56961234567', deleted_at: null }])
  })
  await expect(page.locator('.origin-ranking')).toHaveCount(1)
  await expect(page.locator('.origin-ranking')).toContainText('Chile')
  await expect(page.getByRole('heading', { name: /estados de EE/ })).toHaveCount(0)
  await page.evaluate(() => {
    const render = (
      window as unknown as {
        renderCustomers: (customers: { phone: string; deleted_at: string | null }[]) => void
      }
    ).renderCustomers
    render(
      [
        '+19292345678',
        '+525512345678',
        '+14162345678',
        '+56961234567',
        '+442079460018',
        '+33142345678',
        '+4930123456',
        '+34612345678',
        '+5511987654321',
        '+59899123456',
        '+393123456789',
        '+61412345678',
      ].map((phone) => ({ phone, deleted_at: null })),
    )
  })
  await expect(page.locator('.origin-ranking li')).toHaveCount(10)
  const more = page.getByRole('button', { name: 'Ver más (2 países)' })
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await more.click()
  await expect(page.locator('.origin-ranking li')).toHaveCount(12)
  await expect(page.locator('.origin-ranking')).toContainText('Uruguay')
  const less = page.getByRole('button', { name: 'Ver menos' })
  await expect(less).toHaveAttribute('aria-expanded', 'true')
  await less.click()
  await expect(page.locator('.origin-ranking li')).toHaveCount(10)
})
