import { test, expect } from '@playwright/test';
import { ensureBuilderVisible } from '../utils';

test.describe('单元格深度交互验证 @fields', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await ensureBuilderVisible(page);
  });

  test('常量和 SQL 表达式使用不同的默认值语义', async ({ page }) => {
    await page.locator('#table-name').fill('default_values');
    const row = page.getByTestId('data-table').locator('tbody tr').first();

    for (const [column, value] of [
      [2, 'label'],
      [4, 'varchar(50)'],
    ] as const) {
      const cell = row.locator(`td:nth-child(${column})`);
      await cell.dblclick();
      await cell.locator('input').fill(value);
      await page.keyboard.press('Enter');
    }

    const sql = page.locator('[role="tabpanel"]:visible pre');
    await expect(sql).toContainText(/label\s+VARCHAR\(50\)/);
    const kind = row.locator('td:nth-child(6)').getByRole('combobox');
    await kind.click();
    await page.getByRole('option', { name: '常量', exact: true }).click();
    const valueCell = row.locator('td:nth-child(7)');
    await valueCell.dblclick();
    await valueCell.locator('input').fill('now()');
    await page.keyboard.press('Enter');
    await expect(sql).toContainText("DEFAULT 'now()'");
    await kind.click();
    await page.getByRole('option', { name: 'SQL 表达式', exact: true }).click();
    await expect(sql).toContainText('DEFAULT now()');
    await expect(sql).not.toContainText("DEFAULT 'now()'");
    await kind.click();
    await page.getByRole('option', { name: '常量', exact: true }).click();
    await valueCell.dblclick();
    await valueCell.locator('input').fill('');
    await page.keyboard.press('Enter');
    await expect(sql).toContainText("DEFAULT ''");
  });
});

test.describe('移动端字段配置交互 @fields', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('触屏使用只读字段清单与底部抽屉编辑，选中行时不自动聚焦输入框且拉宽后自动关闭抽屉', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /^从空白开始/ }).tap();

    const mobileList = page.getByTestId('mobile-field-list');
    await expect(mobileList).toBeVisible();
    await expect(page.getByTestId('data-table')).toBeHidden();
    await expect(page.getByTestId('generated-results')).toBeHidden();
    await expect(page.getByRole('button', { name: '上下分屏', exact: true })).toBeHidden();
    await expect(page.getByRole('button', { name: '左右分屏', exact: true })).toBeHidden();
    expect(await mobileList.locator('input, textarea, select').count()).toBe(0);

    await page.getByTestId('mobile-field-row-0').tap();
    const sheet = page.getByTestId('mobile-field-editor-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet).toBeFocused();

    const activeTag = await page.evaluate(() => document.activeElement?.tagName ?? '');
    expect(['INPUT', 'TEXTAREA', 'SELECT']).not.toContain(activeTag);

    await sheet.getByLabel('字段名').fill('mobile_title');
    await sheet
      .getByLabel('字段中文名')
      .fill(Array.from({ length: 120 }, (_, i) => `字段说明${i + 1}`).join(' '));
    await sheet.getByRole('button', { name: 'VARCHAR(64)', exact: true }).tap();
    await sheet.getByRole('switch', { name: '是否为空' }).tap();
    await sheet.getByRole('button', { name: '完成', exact: true }).tap();
    await expect(sheet).toBeHidden();

    await expect(page.getByTestId('mobile-field-row-0')).toContainText('mobile_title');
    await expect(page.getByTestId('mobile-field-row-0')).toContainText('VARCHAR(64)');

    // 添加多行后验证移动端仅由整页 window 滚动，设计面板不创建内嵌纵向滚动容器
    await page.getByRole('button', { name: '添加行', exact: true }).tap();
    await page.getByRole('button', { name: '添加行', exact: true }).tap();

    const designScrollState = await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      const yBottom = window.scrollY;
      const design = document.querySelector('[data-testid="design-panel"]');
      const overflowY = design ? getComputedStyle(design).overflowY : null;
      const scrollable = design ? design.scrollHeight > design.clientHeight + 1 : false;
      window.scrollTo(0, 0);

      return { yBottom, yTop: window.scrollY, overflowY, scrollable };
    });
    expect(designScrollState.yBottom).toBeGreaterThan(200);
    expect(designScrollState.yTop).toBe(0);
    expect(designScrollState.overflowY).toBe('visible');
    expect(designScrollState.scrollable).toBe(false);

    await page.getByRole('button', { name: '只看结果', exact: true }).tap();
    await expect(page.getByTestId('design-panel')).toBeHidden();
    await expect(page.locator('[role="tabpanel"]:visible pre > code')).toContainText(
      /mobile_title\s+VARCHAR\(64\)/,
    );

    const outputScrollState = await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      const yBottom = window.scrollY;
      const pre = document.querySelector('[role="tabpanel"]:not([hidden]) pre:has(> code)');
      const codeBox = pre?.closest('[data-testid="ddl-output"]');
      const results = codeBox?.closest('[data-testid="generated-results"]');

      const isScrollable = (el: Element | null | undefined) =>
        el ? el.scrollHeight > el.clientHeight + 1 : false;
      window.scrollTo(0, 0);

      return {
        yBottom,
        yTop: window.scrollY,
        resultsOverflowY: results ? getComputedStyle(results).overflowY : null,
        codeBoxOverflowY: codeBox ? getComputedStyle(codeBox).overflowY : null,
        preOverflowY: pre ? getComputedStyle(pre).overflowY : null,
        resultsScrollable: isScrollable(results),
        codeBoxScrollable: isScrollable(codeBox),
        preScrollable: isScrollable(pre),
      };
    });
    expect(outputScrollState.yBottom).toBeGreaterThan(200);
    expect(outputScrollState.yTop).toBe(0);
    expect(outputScrollState.resultsOverflowY).toBe('visible');
    expect(outputScrollState.codeBoxOverflowY).toBe('visible');
    expect(outputScrollState.preOverflowY).toBe('visible');
    expect(outputScrollState.resultsScrollable).toBe(false);
    expect(outputScrollState.codeBoxScrollable).toBe(false);
    expect(outputScrollState.preScrollable).toBe(false);

    // 通过命令面板在移动端切换布局不应覆盖桌面默认分屏偏好
    await page.getByRole('button', { name: '搜索表和功能', exact: true }).tap();
    await page.getByRole('option', { name: '切换布局', exact: true }).tap();
    await expect(page.getByTestId('mobile-field-list')).toBeVisible();

    await page.getByTestId('mobile-field-row-0').tap();
    await expect(sheet).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(sheet).toBeHidden();
    await expect(page.getByTestId('data-table')).toBeVisible();
    await expect(page.getByTestId('generated-results')).toBeVisible();
  });
});
