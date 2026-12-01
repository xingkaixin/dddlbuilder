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
    expect(await mobileList.locator('input, textarea, select').count()).toBe(0);

    await page.getByTestId('mobile-field-row-0').tap();
    const sheet = page.getByTestId('mobile-field-editor-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet).toBeFocused();

    const activeTag = await page.evaluate(() => document.activeElement?.tagName ?? '');
    expect(['INPUT', 'TEXTAREA', 'SELECT']).not.toContain(activeTag);

    await sheet.getByLabel('字段名').fill('mobile_title');
    await sheet.getByRole('button', { name: 'VARCHAR(64)', exact: true }).tap();
    await sheet.getByRole('switch', { name: '是否为空' }).tap();
    await sheet.getByRole('button', { name: '完成', exact: true }).tap();
    await expect(sheet).toBeHidden();

    await expect(page.getByTestId('mobile-field-row-0')).toContainText('mobile_title');
    await expect(page.getByTestId('mobile-field-row-0')).toContainText('VARCHAR(64)');

    await page.getByRole('button', { name: '只看结果', exact: true }).tap();
    await expect(page.locator('[role="tabpanel"]:visible pre')).toContainText(
      /mobile_title\s+VARCHAR\(64\)/,
    );

    // 切回设计并打开抽屉，拉宽容器到桌面尺寸时抽屉应自动关闭且不遮挡桌面表格
    await page.getByRole('button', { name: '只看设计', exact: true }).tap();
    await page.getByTestId('mobile-field-row-0').tap();
    await expect(sheet).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(sheet).toBeHidden();
    await expect(page.getByTestId('data-table')).toBeVisible();
  });
});
